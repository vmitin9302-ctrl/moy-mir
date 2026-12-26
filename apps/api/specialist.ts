import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import {
  levels,
  programs,
  type Observation,
  type Discipline,
} from '../../packages/contracts/specialist.ts'

// The caller has authenticated the account and opened a transaction.
export async function specialist(
  c: PoolClient,
  user: Identity,
  data?: unknown,
): Promise<{ status: number; value?: Observation[] }> {
  if (!Object.hasOwn(programs, user.role)) return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const { child, skill, exercise, level, note } = data as Record<string, unknown>
    if (
      typeof child !== 'number' ||
      !user.children.includes(child) ||
      'school' in data ||
      'author' in data ||
      'role' in data ||
      'discipline' in data
    )
      return { status: 403 }
    const program = programs[user.role as Discipline]
    const topic = program.find((s) => s.id === skill)
    if (
      !topic?.exercises.some((item) => item.id === exercise) ||
      typeof level !== 'string' ||
      !Object.hasOwn(levels, level) ||
      typeof note !== 'string' ||
      !note.trim() ||
      note.length > 900 ||
      note.includes('\0')
    )
      return { status: 400 }
    await c.query(
      'INSERT INTO specialist_notes (school,child,author,discipline,skill,exercise,level,note) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [user.school, child, user.id, user.role, skill, exercise, level, note.trim()],
    )
    await c.query("INSERT INTO audit(account,event) VALUES ($1,'specialist.note')", [user.id])
  }
  const { rows } = await c.query<Observation>(
    `SELECT id,child,skill,exercise,level,note,
     floor(extract(epoch from created)*1000)::double precision AS created
     FROM specialist_notes WHERE author=$1 AND school=$2 AND child=ANY($3::integer[])
     ORDER BY id DESC`,
    [user.id, user.school, user.children],
  )
  return { status: 200, value: rows }
}
