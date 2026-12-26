import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import type { RouteGoal } from '../../packages/contracts/routes.ts'

function nonempty(value: unknown, max = 1000): value is string {
  return typeof value === 'string' && value.length <= max && !!value.trim() && !value.includes('\0')
}

function date(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function positiveId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647
}

export async function routes(c: PoolClient, user: Identity, data?: unknown) {
  const parent = user.role === 'parent'
  if (!parent && !['teacher', 'expert', 'speech', 'psychologist', 'tutor'].includes(user.role))
    return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  let event = 'routes.read'
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const action = data as Record<string, unknown>
    const { kind, child } = action
    if (
      typeof child !== 'number' ||
      !Number.isInteger(child) ||
      !user.children.includes(child) ||
      'school' in action ||
      'author' in action ||
      'role' in action
    )
      return { status: 403 }
    if (kind !== 'goal' && kind !== 'review' && kind !== 'observation') return { status: 400 }
    if (parent !== (kind === 'observation')) return { status: 403 }
    const only = (...keys: string[]) =>
      Object.keys(action).every((k) => k === 'kind' || k === 'child' || keys.includes(k))
    if (kind === 'goal') {
      const { title, steps, start, end } = action
      if (
        !only('title', 'steps', 'start', 'end') ||
        !nonempty(title, 200) ||
        !Array.isArray(steps) ||
        !steps.length ||
        steps.length > 20 ||
        !steps.every((s) => nonempty(s, 240)) ||
        !date(start) ||
        !date(end) ||
        end < start
      )
        return { status: 400 }
      await c.query(
        'INSERT INTO route_goals(school,child,author,title,steps,starts,ends) VALUES($1,$2,$3,$4,$5,$6,$7)',
        [user.school, child, user.id, title.trim(), steps.map((s) => s.trim()), start, end],
      )
    } else {
      const { goal, body, completed, recommendation } = action
      if (!positiveId(goal) || !nonempty(body)) return { status: 400 }
      const target = (
        await c.query(
          'SELECT cardinality(steps) AS total FROM route_goals WHERE school=$1 AND child=$2 AND id=$3',
          [user.school, child, goal],
        )
      ).rows[0]
      if (!target) return { status: 403 }
      if (kind === 'observation') {
        if (!only('goal', 'body')) return { status: 400 }
        await c.query(
          'INSERT INTO route_updates(school,child,author,goal,kind,body) VALUES($1,$2,$3,$4,$5,$6)',
          [user.school, child, user.id, goal, kind, body.trim()],
        )
      } else {
        if (
          !only('goal', 'body', 'completed', 'recommendation') ||
          typeof completed !== 'number' ||
          !Number.isInteger(completed) ||
          completed < 0 ||
          completed > target.total ||
          !nonempty(recommendation)
        )
          return { status: 400 }
        await c.query(
          'INSERT INTO route_updates(school,child,author,goal,kind,body,completed,recommendation) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
          [user.school, child, user.id, goal, kind, body.trim(), completed, recommendation.trim()],
        )
      }
    }
    event = 'routes.' + kind
  }
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, event])
  const { rows } = await c.query<RouteGoal>(
    `
    SELECT g.id,g.child,g.title,g.steps,a.role,
      to_char(g.starts,'YYYY-MM-DD') AS start, to_char(g.ends,'YYYY-MM-DD') AS "end",
      floor(extract(epoch FROM g.created)*1000)::double precision AS created,
      ARRAY(
        SELECT json_build_object(
          'id',u.id,'body',u.body,'kind',u.kind,'role',writer.role,
          'completed',u.completed,'recommendation',u.recommendation,
          'created',floor(extract(epoch FROM u.created)*1000)::double precision
        ) FROM route_updates u JOIN accounts writer ON writer.id=u.author
        WHERE u.goal=g.id ORDER BY u.id DESC
      ) AS updates
    FROM route_goals g JOIN accounts a ON a.id=g.author
    WHERE g.school=$1 AND g.child=ANY($2::integer[]) ORDER BY g.id DESC`,
    [user.school, user.children],
  )
  return { status: 200, value: rows }
}
