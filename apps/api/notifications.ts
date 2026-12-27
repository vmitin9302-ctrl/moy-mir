import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sendNotification, type PushSubscription } from 'web-push'
import type { Pool, PoolClient } from 'pg'
import { transaction, localDir } from '../../packages/database/connect.ts'
import { installationSchool } from '../../packages/database/installation.ts'
import { alerts } from './messages.ts'
import type { Identity } from './diary.ts'

const fields = ['diary', 'schedule', 'results', 'routes', 'calendar', 'messages'] as const
type Config = { subject: string; publicKey: string; privateKey: string }
function config(): Config | undefined {
  const path = join(localDir(), 'push.json')
  if (!existsSync(path)) return
  return JSON.parse(readFileSync(path, 'utf8'))
}

function allowedEndpoint(endpoint: unknown): endpoint is string {
  if (
    typeof endpoint !== 'string' ||
    endpoint.length > 1800 ||
    !/^https:\/\/[a-z0-9.-]+\/[A-Za-z0-9_:/=.%-]+$/.test(endpoint)
  )
    return false
  try {
    const url = new URL(endpoint)
    return (
      ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(
        url.hostname,
      ) || /^[a-z0-9.-]+\.notify\.windows\.com$/.test(url.hostname)
    )
  } catch {
    return false
  }
}
function validSubscription(sub: PushSubscription): boolean {
  return (
    !!sub &&
    allowedEndpoint(sub.endpoint) &&
    typeof sub.keys?.auth === 'string' &&
    typeof sub.keys?.p256dh === 'string' &&
    /^[A-Za-z0-9_-]{22}$/.test(sub.keys.auth) &&
    /^[A-Za-z0-9_-]{87}$/.test(sub.keys.p256dh) &&
    Buffer.from(sub.keys.p256dh, 'base64url')[0] === 4
  )
}

async function scope(c: PoolClient, id: number, session: string) {
  await c.query("SELECT set_config('mm.account',$1,true),set_config('mm.device_session',$2,true)", [
    String(id),
    session,
  ])
}

export async function notifications(c: PoolClient, user: Identity, session: string, body?: unknown) {
  if (user.role !== 'parent' || !user.children.length) return { status: 403 }
  await scope(c, user.id, session)
  const key = config()?.publicKey ?? null
  if (body !== undefined) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400 }
    const input = body as Record<string, unknown>
    if (input.kind === 'settings') {
      if (!user.children.includes(input.child as number)) return { status: 403 }
      if (
        fields.some((k) => typeof input[k] !== 'boolean') ||
        Object.keys(input).length !== fields.length + 2
      )
        return { status: 400 }
      await c.query(
        `INSERT INTO notification_settings(account,school,child,diary,schedule,results,routes,calendar,messages)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(account,school,child) DO UPDATE SET
 diary=excluded.diary,schedule=excluded.schedule,results=excluded.results,routes=excluded.routes,calendar=excluded.calendar,messages=excluded.messages`,
        [user.id, user.school, input.child, ...fields.map((f) => input[f])],
      )
    } else if (input.kind === 'subscribe') {
      const s = input.subscription as PushSubscription
      if (!validSubscription(s)) return { status: 400 }
      if (!key) return { status: 503 }
      // One browser subscription per school and login session.
      await c.query('DELETE FROM push_devices WHERE account=$1 AND session_digest=$2 AND endpoint<>$3', [
        user.id,
        session,
        s.endpoint,
      ])
      await c.query(
        `INSERT INTO push_devices(account,session_digest,endpoint,keys) VALUES($1,$2,$3,$4)
 ON CONFLICT(session_digest,account,endpoint) DO UPDATE SET keys=excluded.keys`,
        [user.id, session, s.endpoint, { auth: s.keys.auth, p256dh: s.keys.p256dh }],
      )
    } else if (input.kind === 'unsubscribe' && allowedEndpoint(input.endpoint)) {
      await c.query('DELETE FROM push_devices WHERE session_digest=$1 AND account=$2 AND endpoint=$3', [
        session,
        user.id,
        input.endpoint,
      ])
    } else return { status: 400 }
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
      user.id,
      'notifications.' + input.kind,
    ])
  }
  const settings = (
    await c.query(
      `SELECT child,diary,schedule,results,routes,calendar,messages FROM notification_settings
 WHERE account=$1 AND school=$2 AND child=ANY($3::int[])`,
      [user.id, user.school, user.children],
    )
  ).rows
  const devices = (
    await c.query('SELECT endpoint FROM push_devices WHERE account=$1 AND session_digest=$2', [
      user.id,
      session,
    ])
  ).rows
  return {
    status: 200,
    value: {
      publicKey: key,
      devices: devices.map((r) => r.endpoint),
      settings: user.children.map(
        (child) =>
          settings.find((s) => s.child === child) ?? {
            child,
            diary: true,
            schedule: true,
            results: true,
            routes: true,
            calendar: true,
            messages: true,
          },
      ),
    },
  }
}

type Deliver = (device: PushSubscription) => Promise<unknown>
export async function deliverUpdates(pool: Pool, send: Deliver, signal?: AbortSignal) {
  if (signal?.aborted) return
  const jobs = await transaction(pool, async (c) => {
    await c.query("SET LOCAL mm.delivery='on'")
    return (
      await c.query(`SELECT d.id,d.account,d.session_digest FROM push_devices d
 JOIN sessions s ON s.digest=d.session_digest WHERE s.expires>now() AND d.retry_after<=now() ORDER BY d.id`)
    ).rows
  })
  for (const job of jobs) {
    if (signal?.aborted) break
    const pending = await transaction(pool, async (c) => {
      await scope(c, job.account, job.session_digest)
      // A device belongs only to the session owner in this installation.
      const d = (
        await c.query(
          `SELECT d.endpoint,d.keys,d.since_ms,a.school,
 ARRAY(SELECT child FROM message_members WHERE account=a.id AND school=a.school) children
 FROM push_devices d JOIN sessions s ON s.digest=d.session_digest
 JOIN accounts o ON o.id=s.account JOIN schools school ON school.id=o.school
 JOIN accounts a ON a.id=d.account
 WHERE d.id=$1 AND s.expires>clock_timestamp() AND d.retry_after<=now() AND o.active AND NOT school.archived
 AND o.role='parent' AND a.role='parent' AND a.active AND s.verified=(o.totp_secret IS NOT NULL)
 AND o.id=a.id AND ($2::int IS NULL OR a.school=$2)
 FOR UPDATE OF d SKIP LOCKED`,
          [job.id, installationSchool()],
        )
      ).rows[0]
      if (!d?.children.length || !validSubscription(d)) return
      const last = (
        await c.query(
          `SELECT max(created) stamp FROM (
 SELECT created FROM (${alerts}) notes WHERE NOT notes.read
 UNION ALL
 SELECT floor(extract(epoch FROM m.created)*1000)::double precision FROM private_messages m
 LEFT JOIN notification_settings p ON p.account=m.recipient AND p.school=m.school AND p.child=m.child
 WHERE m.recipient=$1 AND m.school=$2 AND m.child=ANY($3::int[]) AND NOT m.seen AND coalesce(p.messages,true)
 ) events`,
          [job.account, d.school, d.children],
        )
      ).rows[0].stamp
      if (!last || last <= Number(d.since_ms)) return
      await c.query("UPDATE push_devices SET retry_after=now()+interval '2 minutes' WHERE id=$1", [
        job.id,
      ])
      return { device: { endpoint: d.endpoint, keys: d.keys }, last }
    })
    if (!pending) continue
    let expired = false
    try {
      await send(pending.device)
    } catch (e) {
      if (![404, 410].includes((e as { statusCode?: number })?.statusCode ?? 0)) continue
      expired = true
    }
    await transaction(pool, async (c) => {
      await scope(c, job.account, job.session_digest)
      if (expired) await c.query('DELETE FROM push_devices WHERE id=$1', [job.id])
      else
        await c.query('UPDATE push_devices SET since_ms=$2,retry_after=now() WHERE id=$1', [
          job.id,
          pending.last,
        ])
    })
  }
}

// Stop acquiring jobs before the pool closes. A claimed notification gets to
// finish, including its acknowledgement, even when shutdown was requested.
export function scheduleDelivery(run: (signal: AbortSignal) => Promise<void>, interval = 20000) {
  const controller = new AbortController()
  let active: Promise<void> | undefined
  const timer = setInterval(() => {
    if (controller.signal.aborted || active) return
    active = run(controller.signal)
      .catch(() => {
        console.warn('Не удалось обработать очередь уведомлений.')
      })
      .finally(() => {
        active = undefined
      })
  }, interval).unref()
  return async () => {
    clearInterval(timer)
    controller.abort()
    await active
  }
}

export function startDelivery(pool: Pool) {
  const vapidDetails = config()
  if (!vapidDetails) return
  return scheduleDelivery((signal) =>
    deliverUpdates(
      pool,
      (device) => sendNotification(device, 'update', { TTL: 60, timeout: 8000, vapidDetails }),
      signal,
    ),
  )
}
