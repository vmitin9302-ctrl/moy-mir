import { createHash, randomBytes } from 'node:crypto'
import type { Connect } from 'vite'
import type { Pool, PoolClient } from 'pg'
import { transaction } from '../../packages/database/connect.ts'
import { encode, matches, validPassword } from './password.ts'
import { admin } from './admin.ts'
import { challenge, complete, mandatory, getTicket, verify, type Account as Identity } from './mfa.ts'
import { calendar } from './calendar.ts'
import { history } from './history.ts'
import { exchange } from './exchange.ts'
import { support } from './support.ts'
import { cards } from './cards.ts'
import { builder, learning, revisions } from './builder.ts'
import { notifications } from './notifications.ts'
import { messages, unreadCount } from './messages.ts'
import { schedule } from './schedule.ts'
import { routes } from './routes.ts'
import { specialist } from './specialist.ts'
import { attachment } from './attachments.ts'
import { diary } from './diary.ts'
import type { Action } from '../../packages/contracts/index.ts'

const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const context = (id: string) => digest('context:' + id)
const ttl = 3600
const accountSql = `SELECT a.id,a.school,a.login,a.role,a.password_hash,a.totp_secret,a.totp_last,CASE WHEN a.invite_until>now() THEN a.invite_hash END invite_hash,s.name,
 scope.children,scope.pupils
 FROM accounts a JOIN schools s ON s.id=a.school
 CROSS JOIN LATERAL (
  SELECT coalesce(array_agg(p.child ORDER BY p.child),'{}') children,
    coalesce(json_agg(json_build_object('child',p.child,'name',p.name,'className',g.name) ORDER BY p.child),'[]') pupils
  FROM membership m JOIN pupils p ON p.school=m.school AND p.child=m.child
  JOIN classes g ON g.school=p.school AND g.id=p.class_id
  WHERE m.account=a.id AND m.active AND NOT p.archived AND NOT g.archived AND a.role NOT IN ('admin','director')
 ) scope WHERE a.active AND (a.role='admin' OR NOT s.archived) AND `
const profile = (u: Identity) => ({
  preferenceScope: digest('preferences:' + u.school + ':' + u.id).slice(0, 16),
  school: u.name,
  schoolId: u.school,
  pupils: u.pupils,
  role: u.role,
  children: u.children,
})
const linked =
  accountSql + "a.role='parent' AND a.id IN (SELECT member_id FROM family_links WHERE owner_id=$1)"
const view = async (c: PoolClient, u: Identity, id: string, until: number) => ({
  family:
    u.role === 'parent'
      ? (await c.query(linked + ' ORDER BY a.school', [u.id])).rows.map(profile)
      : undefined,
  mfa: !!u.totp_secret,
  profile: profile(u),
  login: u.login,
  context: context(id),
  until,
})
type Result = { status: number; value?: unknown; cookie?: string }
type Input = Action & {
  login?: unknown
  password?: unknown
  currentPassword?: unknown
  code?: unknown
  ticket?: string
  otp?: string
  enroll?: boolean
}
async function audit(c: PoolClient, event: string, user?: Identity) {
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user?.id ?? null, event])
}
async function issue(c: PoolClient, user: Identity, old: string, event: string): Promise<Result> {
  const id = randomBytes(32).toString('base64url')
  await c.query('DELETE FROM sessions WHERE digest=$1 OR expires<=now()', [digest(old)])
  const { rows } = await c.query(
    "INSERT INTO sessions(digest,account,expires,verified) VALUES($1,$2,now()+interval '1 hour',$3) RETURNING expires",
    [digest(id), user.id, !!user.totp_secret],
  )
  await audit(c, event, user)
  return { status: 200, cookie: id, value: await view(c, user, id, rows[0].expires.getTime()) }
}

async function route(
  c: PoolClient,
  path: string,
  id: string,
  csrf: string | undefined,
  school: string | undefined,
  data?: Input,
): Promise<Result> {
  if (path === 'mfa') {
    const idTicket = data?.ticket
    const t = getTicket(idTicket)
    if (!t || !idTicket) return { status: 401 }
    const u: Identity | undefined = (await c.query(accountSql + 'a.id=$1 FOR UPDATE OF a', [t.account]))
      .rows[0]
    if (!u || !(await complete(c, u, idTicket, data?.otp))) {
      await audit(c, 'mfa.failed', u)
      return { status: 401 }
    }
    return issue(c, u, id, t.activate ? 'activate.mfa' : 'login.mfa')
  }
  if (path === 'login' || path === 'activate') {
    if (!data || !validPassword(data.password)) return { status: path === 'login' ? 401 : 400 }
    const activate = path === 'activate'
    const input = activate ? data.code : data.login
    if (typeof input !== 'string' || !input.trim() || input.length > 128) return { status: 400 }
    const predicate = activate ? 'a.invite_hash=$1 AND a.invite_until>now()' : 'a.login=$1'
    const user: Identity | undefined = (
      await c.query(accountSql + predicate + ' FOR UPDATE OF a', [
        activate ? digest(input.trim()) : input.trim().toLowerCase(),
      ])
    ).rows[0]
    if (activate) {
      if (!user) {
        await audit(c, 'activate.failed')
        return { status: 400 }
      }
      if (mandatory(user) || user.totp_secret || data.enroll === true)
        return challenge(user, await encode(data.password))
      await c.query(
        'UPDATE accounts SET password_hash=$1,invite_hash=NULL,invite_until=NULL WHERE id=$2',
        [await encode(data.password), user.id],
      )
      await c.query('DELETE FROM sessions WHERE account=$1', [user.id])
    } else if (!(await matches(data.password, user?.password_hash ?? null)) || !user) {
      await audit(c, 'login.failed', user)
      return { status: 401 }
    }
    if (!activate && data.enroll === true && !user.totp_secret && !mandatory(user))
      return challenge(user)
    if (!activate && (mandatory(user) || user.totp_secret)) {
      if (!user.totp_secret) return { status: 401 }
      if (data.otp === undefined) return challenge(user)
      if (!(await verify(c, user, data.otp))) {
        await audit(c, 'mfa.failed', user)
        return { status: 401 }
      }
    }
    return issue(c, user, id, path)
  }
  if (!id) return { status: 401 }
  const lookup = await c.query(
    accountSql + 'a.id=(SELECT account FROM sessions WHERE digest=$1) FOR UPDATE OF a',
    [digest(id)],
  )
  const user: Identity | undefined = lookup.rows[0]
  if (!user) return { status: 401 }
  const { rows } = await c.query(
    'SELECT expires FROM sessions WHERE digest=$1 AND account=$2 AND expires>clock_timestamp() AND verified=$3',
    [digest(id), user.id, !!user.totp_secret],
  )
  if (mandatory(user) && !user.totp_secret) return { status: 401 }
  if (!rows.length) return { status: 401 }
  if (path === 'session')
    return { status: 200, value: await view(c, user, id, rows[0].expires.getTime()) }
  if (csrf !== context(id)) return { status: 403 }
  if (path === 'admin') {
    if (!mandatory(user)) return { status: 403 }
    return admin(c, user, data)
  }
  if (path === 'family') {
    if (user.role !== 'parent') return { status: 403 }
    const code = data?.code
    if (typeof code !== 'string' || code.length > 128 || !code.trim()) return { status: 400 }
    const member: Identity | undefined = (
      await c.query(
        accountSql +
          `a.invite_hash=$1 AND a.invite_until>clock_timestamp() AND a.role='parent'
       AND a.school<>$2 AND a.password_hash IS NULL AND a.totp_secret IS NULL
       AND NOT EXISTS (SELECT 1 FROM family_links WHERE owner_id=$3 AND school=a.school)
       FOR UPDATE OF a`,
        [digest(code.trim()), user.school, user.id],
      )
    ).rows[0]
    if (!member || !member.children.length) {
      await audit(c, 'family.failed', user)
      return { status: 400 }
    }
    await c.query('UPDATE accounts SET invite_hash=NULL,invite_until=NULL WHERE id=$1', [member.id])
    await c.query('DELETE FROM sessions WHERE account=$1', [member.id])
    await c.query('INSERT INTO family_links(owner_id,member_id,school) VALUES($1,$2,$3)', [
      user.id,
      member.id,
      member.school,
    ])
    await audit(c, 'family.link', user)
    await audit(c, 'family.member', member)
    return { status: 200, value: await view(c, user, id, rows[0].expires.getTime()) }
  }
  if (
    [
      'journal',
      'routes',
      'schedule',
      'calendar',
      'exchange',
      'cards',
      'support',
      'revisions',
      'builder',
      'catalog',
      'learning',
      'notifications',
      'unread',
      'messages',
      'specialist',
      'history',
      'attachment',
    ].includes(path)
  ) {
    let actor = user
    if (school !== undefined && school !== String(user.school)) {
      if (user.role !== 'parent' || !/^[1-9][0-9]{0,9}$/.test(school) || Number(school) > 2147483647)
        return { status: 403 }
      const member = (
        await c.query(linked + ' AND a.school=$2 FOR UPDATE OF a', [user.id, Number(school)])
      ).rows[0]
      // Recheck after acquiring the lock in case an invitation was reissued concurrently.
      if (
        !member ||
        !(
          await c.query('SELECT 1 FROM family_links WHERE owner_id=$1 AND member_id=$2', [
            user.id,
            member.id,
          ])
        ).rowCount
      )
        return { status: 403 }
      actor = member
    }
    if (path === 'revisions') return revisions(c, actor, data)
    if (path === 'exchange') return exchange(c, actor, data)
    if (path === 'support') return support(c, actor, data)
    if (path === 'cards') return cards(c, actor, data)
    if (path === 'builder' || path === 'catalog') return builder(c, actor, path === 'catalog', data)
    if (path === 'learning') return learning(c, actor, data)
    if (path === 'journal') return diary(c, actor, data)
    if (path === 'calendar') return calendar(c, actor, data)
    if (path === 'history') return history(c, actor, data)
    if (path === 'unread') return data === undefined ? unreadCount(c, actor) : { status: 400 }
    if (path === 'notifications') return notifications(c, actor, digest(id), data)
    if (path === 'messages') return messages(c, actor, data)
    if (path === 'schedule') return schedule(c, actor, data)
    if (path === 'routes') return routes(c, actor, data)
    if (path === 'specialist') return specialist(c, actor, data)
    return attachment(c, actor, data)
  }
  if (path === 'password') {
    if (
      !validPassword(data?.password) ||
      !validPassword(data?.currentPassword) ||
      data.password === data.currentPassword ||
      !(await matches(data.currentPassword, user.password_hash))
    ) {
      await audit(c, 'password.failed', user)
      return { status: 400 }
    }
    await c.query('UPDATE accounts SET password_hash=$1 WHERE id=$2', [
      await encode(data.password),
      user.id,
    ])
    await c.query('DELETE FROM sessions WHERE account=$1', [user.id])
    return issue(c, user, id, path)
  }
  if (path === 'logout' || path === 'logout-all') {
    if (path === 'logout') await c.query('DELETE FROM sessions WHERE digest=$1', [digest(id)])
    else await c.query('DELETE FROM sessions WHERE account=$1', [user.id])
    await audit(c, path, user)
    return { status: 200, cookie: '' }
  }
  return { status: 404 }
}

export function schoolApi(pool: Pool): Connect.NextHandleFunction {
  const failures: number[] = []
  let working = 0
  return async (req, res, next) => {
    if (req.url?.split('?')[0] === '/') {
      res.writeHead(302, { Location: '/school' }).end()
      return
    }
    if (!req.url?.startsWith('/api/')) return next()
    const path = req.url.slice(5)
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    const send = (status: number, value: unknown = {}) => {
      res.writeHead(status).end(JSON.stringify(value))
    }
    const post = req.method === 'POST'
    if (
      !['GET', 'POST'].includes(req.method ?? '') ||
      (post && path === 'session') ||
      (!post &&
        ![
          'journal',
          'admin',
          'session',
          'routes',
          'schedule',
          'calendar',
          'builder',
          'catalog',
          'learning',
          'notifications',
          'unread',
          'messages',
          'specialist',
        ].includes(path))
    )
      return send(405)
    if (
      (post || req.headers.origin) &&
      req.headers.origin !== (process.env.MM_ORIGIN || 'http://' + req.headers.host)
    )
      return send(403)
    if (
      req.headers['sec-fetch-site'] &&
      !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])
    )
      return send(403)
    const id = req.headers.cookie?.match(/(?:^|; *)mm_school=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1] ?? ''
    let data: Input | undefined
    if (post) {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415)
      try {
        let raw = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          raw += chunk
          if (
            raw.length >
            (path === 'cards' || path === 'journal'
              ? 1_410_000
              : path === 'builder'
                ? 12_600_000
                : path === 'routes'
                  ? 24000
                  : 8000)
          )
            return send(413)
        }
        data = JSON.parse(raw)
        if (!data || typeof data !== 'object' || Array.isArray(data)) return send(400)
      } catch {
        return send(400)
      }
    }
    const auth = ['password', 'login', 'activate', 'mfa', 'family'].includes(path)
    if (auth) {
      while (failures.length && failures[0] < Date.now() - 60000) failures.shift()
      if (failures.length >= 10 || working >= 2) return send(429)
      working++
    }
    try {
      const result = await transaction(pool, (c) =>
        route(
          c,
          path,
          id,
          req.headers['x-context'] as string | undefined,
          req.headers['x-school'] as string | undefined,
          data,
        ),
      )
      if (auth && result.status >= 400) failures.push(Date.now())
      if (result.cookie !== undefined)
        res.setHeader(
          'Set-Cookie',
          'mm_school=' +
            result.cookie +
            '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=' +
            (result.cookie ? ttl : 0) +
            (process.env.MM_ORIGIN?.startsWith('https://') ? '; Secure' : ''),
        )
      send(result.status, result.value)
    } catch (e) {
      console.error('PostgreSQL', (e as { code?: string }).code ?? 'request failed')
      send(503)
    } finally {
      if (auth) working--
    }
  }
}
