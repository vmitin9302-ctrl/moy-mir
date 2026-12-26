import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import type { CalendarAction, SchoolClosure } from '../../packages/contracts/calendar.ts'

function validDay(day: unknown) {
  return (
    typeof day === 'string' &&
    /^20\d\d-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  )
}
export async function closures(c: PoolClient, school: number) {
  return (
    await c.query<SchoolClosure>(
      `SELECT id,name,category AS type,
   to_char(first_day,'YYYY-MM-DD') AS "from",to_char(last_day,'YYYY-MM-DD') AS "to"
   FROM school_closures WHERE school=$1 ORDER BY first_day`,
      [school],
    )
  ).rows
}
export async function calendar(c: PoolClient, user: Identity, data?: unknown) {
  if (user.role === 'admin' || (data !== undefined && user.role !== 'director')) return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const a = data as CalendarAction
    if ('school' in a || 'role' in a) return { status: 403 }
    await c.query('SELECT pg_advisory_xact_lock(-$1::bigint)', [user.school])
    let id: number
    if (a.kind === 'add') {
      if (
        Object.keys(a).length !== 5 ||
        !validDay(a.from) ||
        !validDay(a.to) ||
        a.to < a.from ||
        (a.type !== 'vacation' && a.type !== 'holiday') ||
        typeof a.name !== 'string' ||
        !a.name.trim() ||
        a.name.length > 100 ||
        /[\x00-\x1f]/.test(a.name)
      )
        return { status: 400 }
      await c.query('SAVEPOINT closure_add')
      try {
        id = (
          await c.query(
            'INSERT INTO school_closures(school,name,category,first_day,last_day) VALUES($1,$2,$3,$4,$5) RETURNING id',
            [user.school, a.name.trim(), a.type, a.from, a.to],
          )
        ).rows[0].id
      } catch (e) {
        if ((e as { code?: string }).code !== '23P01') throw e
        await c.query('ROLLBACK TO SAVEPOINT closure_add')
        return { status: 409 }
      }
    } else if (
      a.kind === 'remove' &&
      Object.keys(a).length === 2 &&
      Number.isInteger(a.id) &&
      a.id > 0 &&
      a.id <= 2147483647
    ) {
      id = a.id
      const removed = await c.query('DELETE FROM school_closures WHERE id=$1 AND school=$2', [
        id,
        user.school,
      ])
      if (!removed.rowCount) return { status: 404 }
    } else return { status: 400 }
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
      user.id,
      'calendar.' + a.kind + '.' + id,
    ])
  }
  return { status: 200, value: await closures(c, user.school) }
}
