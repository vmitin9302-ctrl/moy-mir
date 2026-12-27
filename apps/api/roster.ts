import { randomInt } from 'node:crypto'
import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import { encode } from './password.ts'
import {
  canonicalFirstGrade,
  firstGrade,
  type Roster,
  type RosterCommand,
} from '../../packages/contracts/roster.ts'

const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
function token(length: number) {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('')
}

// Only families issued by this teacher, with all siblings still in scope.
// A subsequent transfer immediately removes the ability to reset the password.
const families = `SELECT a.id,a.login FROM accounts a
  WHERE a.issued_by=$1 AND a.school=$2 AND a.active AND a.role='parent'
    AND EXISTS(SELECT FROM membership m WHERE m.account=a.id AND m.active)
    AND NOT EXISTS(SELECT FROM membership m WHERE m.account=a.id AND m.active AND
      NOT EXISTS (SELECT FROM message_members t WHERE t.account=$1 AND t.school=m.school AND t.child=m.child))`

async function list(c: PoolClient, scope: number[]): Promise<Roster> {
  const classes = (
    await c.query(
      `SELECT id,name FROM classes g WHERE g.school=$2 AND NOT archived AND
    (g.started_by=$1 OR EXISTS(SELECT FROM message_members m JOIN pupils p USING(school,child)
     WHERE m.account=$1 AND p.class_id=g.id AND p.school=g.school)) ORDER BY name`,
      scope,
    )
  ).rows
  const pupils = (
    await c.query(
      `SELECT p.child,p.name,p.class_id AS "classId",f.id AS family,f.login
    FROM message_members t JOIN pupils p USING(school,child)
    LEFT JOIN LATERAL (SELECT a.id,a.login FROM (` +
        families +
        `) a JOIN membership m ON m.account=a.id
       WHERE m.active AND m.school=p.school AND m.child=p.child ORDER BY a.id LIMIT 1) f ON true
     WHERE t.account=$1 AND t.school=$2 ORDER BY p.class_id,p.child`,
      scope,
    )
  ).rows
  return {
    classes,
    pupils: pupils.map((p) => (p.family ? p : { child: p.child, name: p.name, classId: p.classId })),
  }
}

export async function roster(c: PoolClient, user: Identity, input?: unknown) {
  if (user.role !== 'teacher') return { status: 403 }
  const scope = [user.id, user.school]
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (input === undefined) return { status: 200, value: await list(c, scope) }
  const d = input as RosterCommand
  if (
    !d ||
    !['add', 'reissue'].includes(d.op) ||
    typeof d.requestId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.requestId) ||
    Object.keys(d).some(
      (k) =>
        !(
          d.op === 'add'
            ? ['op', 'requestId', 'name', 'className', 'family']
            : ['op', 'requestId', 'family']
        ).includes(k),
    ) ||
    ((d.family !== undefined || d.op === 'reissue') &&
      (!Number.isSafeInteger(d.family) || Number(d.family) < 1 || Number(d.family) > 2147483647))
  )
    return { status: 400 }
  if (
    d.op === 'add' &&
    (typeof d.name !== 'string' ||
      !d.name.trim() ||
      d.name.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(d.name) ||
      typeof d.className !== 'string' ||
      /[\u0000-\u001f\u007f]/.test(d.className) ||
      !firstGrade.test(canonicalFirstGrade(d.className)))
  )
    return { status: 400 }
  // Serialize child numbering with the director. Reject duplicates before creating a pupil.
  if (
    !(await c.query('SELECT FROM schools WHERE id=$1 AND NOT archived FOR UPDATE', [user.school]))
      .rowCount
  )
    return { status: 403 }
  if (
    (
      await c.query('SELECT FROM roster_receipts WHERE teacher=$1 AND request_id=$2', [
        user.id,
        d.requestId,
      ])
    ).rowCount
  )
    return { status: 409 }
  const newFamily = d.family === undefined
  let family = d.family
  let login = ''
  if (!newFamily) {
    const row = (await c.query(families + ' AND a.id=$3 FOR UPDATE OF a', [...scope, family])).rows[0]
    if (!row) return { status: 403 }
    login = row.login
  }
  if (d.op === 'add') {
    const name = canonicalFirstGrade(d.className)
    const matches = (
      await c.query('SELECT id,name,archived FROM classes WHERE school=$1', [user.school])
    ).rows.filter((g) => canonicalFirstGrade(g.name) === name)
    if (matches.length > 1) return { status: 409 }
    let group = matches[0]
    if (group) {
      if (group.archived || !(await list(c, scope)).classes.some((g) => g.id === group.id))
        return { status: 409 }
    } else {
      group = (
        await c.query('INSERT INTO classes(started_by,school,name) VALUES($1,$2,$3) RETURNING id', [
          ...scope,
          name,
        ])
      ).rows[0]
    }
    if (newFamily) {
      for (let tries = 0; tries < 5 && !family; tries++) {
        login = 'f' + token(8)
        family = (
          await c.query(
            `INSERT INTO accounts(issued_by,school,login,role)
          VALUES($1,$2,$3,'parent') ON CONFLICT(login) DO NOTHING RETURNING id`,
            [...scope, login],
          )
        ).rows[0]?.id
      }
      if (!family) throw Error('No available family login')
    }
    const pupil = (
      await c.query(
        `INSERT INTO pupils(school,child,name,class_id)
        SELECT $1,coalesce(max(child)+1,0),$2,$3 FROM pupils WHERE school=$1 RETURNING child`,
        [user.school, d.name.trim(), group.id],
      )
    ).rows[0]
    await c.query('INSERT INTO membership(account,school,child) VALUES($1,$2,$3),($4,$2,$3)', [
      ...scope,
      pupil.child,
      family,
    ])
  }
  const value = await list(c, scope)
  if (newFamily || d.op === 'reissue') {
    const password = [token(5), token(5), token(5)].join('-')
    const updated = await c.query(
      `UPDATE accounts SET password_hash=$1,temporary_until=clock_timestamp()+interval '7 days',
      invite_hash=NULL,invite_until=NULL WHERE id=$2 AND role='parent' AND issued_by=$3 AND school=$4 RETURNING temporary_until`,
      [await encode(password), family, ...scope],
    )
    if (updated.rowCount !== 1) throw Error('Family changed')
    await c.query('DELETE FROM sessions WHERE account=$1', [family])
    value.credentials = { login, password, expires: updated.rows[0].temporary_until.toISOString() }
  }
  await c.query('INSERT INTO roster_receipts(teacher,request_id) VALUES($1,$2)', [user.id, d.requestId])
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'roster.' + d.op])
  return { status: 200, value }
}
