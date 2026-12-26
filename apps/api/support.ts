import type { PoolClient } from 'pg'
import { createHash } from 'node:crypto'
import type { Identity } from './diary.ts'
import { exercises, programs } from '../../packages/contracts/specialist.ts'
import {
  difficulties,
  type Plan,
  type Review,
  type Goal,
  type SupportState,
} from '../../packages/contracts/support.ts'

const digest = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const revisions = new Map(
  [...exercises].map(([id, { role, skill, item }]) => [id, digest([role, skill.id, skill.title, item])]),
)
const edition = digest([...revisions])
const valid = (s: unknown, max: number): s is string =>
  typeof s === 'string' && s.length <= max && !!s.trim() && !s.includes('\0')
const integer = (i: unknown, min = 1): i is number =>
  typeof i === 'number' && Number.isInteger(i) && i >= min && i <= 2147483647
function date(s: unknown): s is string {
  if (typeof s !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s
}
const invalid = { status: 400 },
  denied = { status: 403 },
  conflict = { status: 409 }

export async function support(
  c: PoolClient,
  user: Identity,
  data?: unknown,
): Promise<{ status: number; value?: SupportState }> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return invalid
  const d = data as Record<string, unknown>
  const { kind, child, exercise, id, version, body } = d
  const director = user.role === 'director',
    practitioner = Object.hasOwn(programs, user.role)
  if (!director && !practitioner && user.role !== 'parent' && user.role !== 'teacher') return denied
  if ('school' in d || 'author' in d || 'role' in d || 'reviewer' in d) return denied
  if (director ? child !== undefined : !integer(child, 0) || !user.children.includes(child))
    return denied
  const only = (...keys: string[]) =>
    Object.keys(d).every((k) => ['kind', 'edition', 'child', ...keys].includes(k))
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const school = user.school
  if (kind !== 'list') {
    if (d.edition !== edition) return conflict
    // Serialize review, assignment and withdrawal inside one school. No lock is kept across requests.
    await c.query('SELECT pg_advisory_xact_lock(21301,$1::int)', [school])
  }
  async function reviews() {
    const { rows } = await c.query<Review & { revision: string }>(
      `SELECT DISTINCT ON(exercise) id,exercise,revision,approved,
     CASE WHEN $2::boolean THEN basis END AS basis,
     floor(extract(epoch from created)*1000)::double precision AS created
     FROM exercise_reviews WHERE school=$1 ORDER BY exercise,id DESC`,
      [school, director],
    )
    return rows
      .filter((r) => revisions.get(r.exercise) === r.revision)
      .map(({ revision, ...rest }) => rest)
  }
  async function plans() {
    if (director) return []
    return (
      await c.query<Plan>(
        `SELECT p.id,p.author=$1 AS mine,a.role AS discipline,p.exercise,p.review,p.goal,p.difficulty,p.state,
      p.version,p.feedback,p.result,floor(extract(epoch from p.created)*1000)::double precision AS created,
      floor(extract(epoch from p.updated)*1000)::double precision AS updated
      FROM exercise_plans p JOIN accounts a ON p.author=a.id
      WHERE p.school=$2 AND p.child=$3 ORDER BY p.id DESC`,
        [user.id, school, child],
      )
    ).rows
  }
  const scope = [school, child, user.id]
  if (kind === 'review') {
    if (!director) return denied
    if (
      !only('exercise', 'previous', 'approved', 'basis') ||
      !valid(exercise, 50) ||
      !revisions.has(exercise) ||
      !valid(d.basis, 240) ||
      !integer(d.previous, 0) ||
      typeof d.approved !== 'boolean'
    )
      return invalid
    const previous = (await reviews()).find((r) => r.exercise === exercise)
    if ((previous?.id ?? 0) !== d.previous || previous?.approved === d.approved) return conflict
    await c.query(
      'INSERT INTO exercise_reviews(school,reviewer,exercise,revision,approved,basis) VALUES($1,$2,$3,$4,$5,$6)',
      [school, user.id, exercise, revisions.get(exercise), d.approved, d.basis.trim()],
    )
  } else if (kind === 'assign') {
    if (!practitioner) return denied
    if (
      !only('exercise', 'review', 'difficulty', 'goal', 'start', 'end') ||
      !valid(exercise, 50) ||
      !integer(d.review) ||
      typeof d.difficulty !== 'string' ||
      !Object.hasOwn(difficulties, d.difficulty)
    )
      return invalid
    const selected = exercises.get(exercise)
    if (!selected || selected.role !== user.role) return denied
    if (!(await reviews()).some((r) => r.approved && r.exercise === exercise && r.id === d.review))
      return conflict
    const item = selected.item
    let goal = d.goal
    if (goal === null) {
      if (!date(d.start) || !date(d.end) || d.end < d.start) return invalid
      const steps = [
        'Познакомиться с материалом и выбрать удобный способ ответа',
        'Попробовать действие с выбранной поддержкой',
        'Обсудить результат и следующий шаг',
      ]
      goal = (
        await c.query(
          `INSERT INTO route_goals(school,child,author,title,steps,starts,ends)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          [...scope, item.name + ' · ' + item.goal, steps, d.start, d.end],
        )
      ).rows[0].id
    } else {
      if (!integer(goal) || 'start' in d || 'end' in d) return invalid
      if (
        !(
          await c.query('SELECT id FROM route_goals WHERE school=$1 AND child=$2 AND id=$3', [
            school,
            child,
            goal,
          ])
        ).rowCount
      )
        return denied
    }
    const added = await c.query(
      `INSERT INTO exercise_plans(school,child,author,exercise,review,goal,difficulty)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
      [...scope, exercise, d.review, goal, d.difficulty],
    )
    if (!added.rowCount) return conflict
  } else if (kind === 'cancel' || kind === 'report' || kind === 'complete') {
    if (
      !integer(id) ||
      !integer(version) ||
      !only(
        'id',
        'version',
        ...(kind === 'cancel' ? [] : kind === 'report' ? ['body'] : ['body', 'completed']),
      )
    )
      return invalid
    if (kind === 'report' ? user.role !== 'parent' : !practitioner) return denied
    const plan = (await plans()).find((p) => p.id === id)
    if (!plan || (kind !== 'report' && !plan.mine)) return denied
    if (plan.version !== version || !['assigned', 'reported'].includes(plan.state)) return conflict
    if (kind === 'cancel') {
      await c.query("UPDATE exercise_plans SET state='cancelled' WHERE id=$1", [id])
    } else {
      if (!valid(body, 900)) return invalid
      const active = (await reviews()).some((r) => r.id === plan.review && r.approved)
      const item = exercises.get(plan.exercise)?.item
      if (!item || !active) return conflict
      if (kind === 'report') {
        if (plan.state !== 'assigned') return conflict
        await c.query("UPDATE exercise_plans SET state='reported',feedback=$2 WHERE id=$1", [
          id,
          body.trim(),
        ])
        await c.query(
          `INSERT INTO route_updates(school,child,author,goal,kind,body) VALUES ($1,$2,$3,$4,'observation',$5)`,
          [...scope, plan.goal, item.name + ' · ' + body.trim()],
        )
      } else {
        const goal = (
          await c.query('SELECT cardinality(steps) AS n FROM route_goals WHERE id=$1', [plan.goal])
        ).rows[0]
        if (!goal || !integer(d.completed, 0) || d.completed > goal.n) return invalid
        await c.query("UPDATE exercise_plans SET state='completed',result=$2 WHERE id=$1", [
          id,
          body.trim(),
        ])
        await c.query(
          `INSERT INTO route_updates(school,child,author,goal,kind,body,completed,recommendation)
         VALUES($1,$2,$3,$4,'review',$5,$6,$7)`,
          [...scope, plan.goal, item.name + ' · ' + body.trim(), d.completed, item.family],
        )
      }
    }
  } else if (kind !== 'list' || !only()) return invalid
  if (kind !== 'list')
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'support.' + kind])
  const goals = director
    ? []
    : (
        await c.query<Goal>(
          `SELECT id,title,steps,to_char(starts,'YYYY-MM-DD') AS start,to_char(ends,'YYYY-MM-DD') AS "end"
     FROM route_goals WHERE school=$1 AND child=$2 ORDER BY id DESC`,
          [school, child],
        )
      ).rows
  return { status: 200, value: { edition, reviews: await reviews(), goals, plans: await plans() } }
}
