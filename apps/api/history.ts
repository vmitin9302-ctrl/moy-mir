import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'

export async function history(c: PoolClient, user: Identity, data?: unknown) {
  if (['parent', 'admin', 'director'].includes(user.role)) return { status: 403 }
  if (
    !data ||
    typeof data !== 'object' ||
    !('id' in data) ||
    typeof data.id !== 'number' ||
    !Number.isInteger(data.id) ||
    data.id < 1 ||
    data.id > 2147483647
  )
    return { status: 400 }
  const child = 'child' in data ? data.child : undefined
  if (child !== undefined && (typeof child !== 'number' || !user.children.includes(child)))
    return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const visible = await c.query(
    'SELECT 1 FROM scheduled_lessons WHERE school=$1 AND child=ANY($2::integer[]) AND id=$3',
    [user.school, child === undefined ? user.children : [child], data.id],
  )
  if (!visible.rowCount) return { status: 404 }
  const { rows } = await c.query(
    `SELECT h.version,h.previous,h.result,a.role,h.actor=$2 AS mine,
    floor(extract(epoch from h.changed)*1000)::double precision AS changed
    FROM classbook_history h JOIN accounts a ON a.id=h.actor WHERE lesson=$1 ORDER BY version DESC`,
    [data.id, user.id],
  )
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
    user.id,
    'classbook.history.' + data.id,
  ])
  return { status: 200, value: rows }
}
