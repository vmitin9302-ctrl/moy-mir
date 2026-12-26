import type { PoolClient } from 'pg'
import type { Action, Role, Kind } from '../../packages/contracts/index.ts'

const allowed: Record<Role, Kind[]> = {
  teacher: ['note', 'task', 'school'],
  parent: ['reply', 'result'],
  expert: ['tip'],
}
export type Identity = {
  id: number
  school: number
  role: Role
  children: number[]
  name: string
  login: string
  password_hash: string | null
}

export async function diary(c: PoolClient, user: Identity, action?: Omit<Action, 'role'>) {
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (action !== undefined) {
    if (
      !action ||
      typeof action !== 'object' ||
      !Number.isSafeInteger(action.child) ||
      !user.children.includes(action.child) ||
      'role' in action ||
      'school' in action ||
      !allowed[user.role].includes(action.kind)
    )
      return { status: 403 }
    const { child, kind, body, assignment } = action
    if (typeof body !== 'string' || !body.trim() || body.length > 1000 || body.includes('\0'))
      return { status: 400 }
    let duplicate = false
    if (kind === 'task' || kind === 'result') {
      await c.query('SELECT pg_advisory_xact_lock($1,$2)', [user.school, child])
      const last = (
        await c.query(
          "SELECT id,kind FROM entries WHERE school=$1 AND child=$2 AND kind IN ('task','result') ORDER BY id DESC LIMIT 1",
          [user.school, child],
        )
      ).rows[0]
      if (kind === 'task' && last?.kind === 'task') return { status: 409 }
      if (kind === 'result') {
        if (!Number.isSafeInteger(assignment) || assignment! < 1 || assignment! > 2147483647)
          return { status: 400 }
        duplicate = !!(
          await c.query('SELECT 1 FROM entries WHERE school=$1 AND child=$2 AND assignment=$3', [
            user.school,
            child,
            assignment,
          ])
        ).rowCount
        if (!duplicate && (last?.kind !== 'task' || last.id !== assignment)) return { status: 409 }
      }
    }
    if (!duplicate) {
      await c.query(
        'INSERT INTO entries(school,child,author,kind,body,assignment) VALUES($1,$2,$3,$4,$5,$6)',
        [user.school, child, user.id, kind, body.trim(), kind === 'result' ? assignment : null],
      )
      await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'journal.' + kind])
    }
  }
  const { rows } = await c.query(
    `SELECT e.id,e.child,e.kind,e.body,e.assignment,a.role,
  floor(extract(epoch from e.created)*1000)::double precision AS created
  FROM entries e JOIN accounts a ON a.id=e.author
  WHERE e.school=$1 AND e.child=ANY($2::integer[]) ORDER BY e.id DESC`,
    [user.school, user.children],
  )
  return { status: 200, value: rows }
}
