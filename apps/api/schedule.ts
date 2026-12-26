import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import {
  attendance,
  type ScheduledLesson,
  type ScheduleAction,
} from '../../packages/contracts/schedule.ts'

function positive(n: unknown) {
  return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 2147483647
}

function valid(a: ScheduleAction) {
  const keys = ['kind', 'child']
  if (a.kind !== 'create') {
    if (!positive(a.id) || !positive(a.version)) return false
    keys.push('id', 'version')
  }
  if (a.kind === 'create' || a.kind === 'edit') {
    keys.push('date', 'start', 'minutes', 'title', 'room')
    if (
      typeof a.title !== 'string' ||
      !a.title.trim() ||
      a.title.length > 120 ||
      typeof a.room !== 'string' ||
      a.room.length > 80 ||
      /[\x00-\x1f]/.test(a.title + a.room) ||
      typeof a.date !== 'string' ||
      !/^20\d\d-\d\d-\d\d$/.test(a.date) ||
      typeof a.start !== 'string' ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.start) ||
      !Number.isInteger(a.minutes) ||
      a.minutes < 5 ||
      a.minutes > 180
    )
      return false
    const day = new Date(a.date + 'T00:00:00Z')
    const [hour, min] = a.start.split(':').map(Number)
    if (
      !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0, 10) !== a.date ||
      hour * 60 + min + a.minutes > 1440
    )
      return false
  } else if (a.kind === 'attendance') {
    keys.push('mark')
    if (a.mark !== null && (typeof a.mark !== 'string' || !Object.hasOwn(attendance, a.mark)))
      return false
  } else if (a.kind !== 'cancel') return false
  return Object.keys(a).every((k) => keys.includes(k))
}

async function change(c: PoolClient, user: Identity, a: ScheduleAction) {
  if (user.role === 'parent' || !user.children.includes(a.child)) return 403
  if (!valid(a)) return 400
  // Serialize same-pupil writers before GiST checks. The session already locks the author's account.
  await c.query('SELECT pg_advisory_xact_lock($1,$2)', [-user.school, a.child])
  const scope = [user.school, a.child, user.id]
  if (a.kind !== 'create') {
    const row = (
      await c.query(
        `SELECT version, cancelled, mark, starts<=timezone($5,clock_timestamp()) AS started
    FROM scheduled_lessons WHERE school=$1 AND child=$2 AND author=$3 AND id=$4 FOR UPDATE`,
        [...scope, a.id, Intl.DateTimeFormat().resolvedOptions().timeZone],
      )
    ).rows[0]
    if (!row) return 403
    if (
      row.version !== a.version ||
      row.cancelled ||
      (a.kind === 'attendance' ? !row.started : row.mark !== null)
    )
      return 409
  }
  await c.query('SAVEPOINT schedule_change')
  let id: number
  try {
    if (a.kind === 'create' || a.kind === 'edit') {
      const fields = [a.title.trim(), a.room.trim(), a.date + ' ' + a.start, a.minutes]
      if (a.kind === 'create') {
        id = (
          await c.query(
            `INSERT INTO scheduled_lessons(school,child,author,title,room,starts,minutes)
 VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
            [...scope, ...fields],
          )
        ).rows[0].id
      } else {
        id = a.id
        await c.query(
          'UPDATE scheduled_lessons SET title=$1,room=$2,starts=$3,minutes=$4,version=version+1 WHERE id=$5',
          [...fields, id],
        )
      }
    } else {
      id = a.id
      if (a.kind === 'cancel')
        await c.query('UPDATE scheduled_lessons SET cancelled=true, version=version+1 WHERE id=$1', [id])
      else
        await c.query('UPDATE scheduled_lessons SET mark=$1,version=version+1 WHERE id=$2', [a.mark, id])
    }
  } catch (error) {
    if ((error as { code?: string }).code !== '23P01') throw error
    await c.query('ROLLBACK TO SAVEPOINT schedule_change')
    return 409
  }
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
    user.id,
    'schedule.' + a.kind + '.' + id,
  ])
  return 200
}

export async function schedule(c: PoolClient, user: Identity, data?: unknown) {
  if (user.role === 'admin' || user.role === 'director') return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const status = await change(c, user, data as ScheduleAction)
    if (status !== 200) return { status }
  }
  const { rows } = await c.query<ScheduledLesson>(
    `SELECT l.id,l.child,l.title,l.room,l.minutes,l.version,l.mark,l.cancelled,
 a.role,l.author=$3 AS mine,to_char(l.starts,'YYYY-MM-DD') AS date,to_char(l.starts,'HH24:MI') AS start
 FROM scheduled_lessons l JOIN accounts a ON a.id=l.author
 WHERE l.school=$1 AND l.child=ANY($2::integer[]) ORDER BY l.starts,l.id`,
    [user.school, user.children, user.id],
  )
  return { status: 200, value: rows }
}
