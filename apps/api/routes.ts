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
    const { kind, child, requestId, version } = action
    if (
      typeof child !== 'number' ||
      !Number.isInteger(child) ||
      !user.children.includes(child) ||
      'school' in action ||
      'author' in action ||
      'role' in action
    )
      return { status: 403 }
    if (kind !== 'goal' && kind !== 'revise' && kind !== 'review' && kind !== 'observation')
      return { status: 400 }
    if (parent !== (kind === 'observation')) return { status: 403 }
    if (
      (version !== undefined && !positiveId(version)) ||
      (requestId !== undefined &&
        (typeof requestId !== 'string' ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId)))
    )
      return { status: 400 }
    const only = (...keys: string[]) =>
      Object.keys(action).every((k) => ['kind', 'child', 'requestId', ...keys].includes(k))
    // The exercise workflow can also record a review. Both paths must see
    // exactly the same step list from validation through the progress insert.
    await c.query('SELECT pg_advisory_xact_lock(21301,$1::int)', [user.school])
    if (kind === 'goal' || kind === 'revise') {
      const { title, steps, start, end, goal } = action
      if (
        !only('title', 'steps', 'start', 'end', ...(kind === 'revise' ? ['goal', 'version'] : [])) ||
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
      const fields = [user.school, child, user.id, title.trim(), steps.map((s) => s.trim()), start, end]
      if (kind === 'revise') {
        if (!positiveId(goal) || !positiveId(version)) return { status: 400 }
        const previous = (
          await c.query(
            'SELECT version FROM route_goals WHERE school=$1 AND child=$2 AND author=$3 AND id=$4',
            [user.school, child, user.id, goal],
          )
        ).rows[0]
        if (!previous) return { status: 403 }
        if (previous.version !== version) return { status: 409 }
        const changed = await c.query(
          `UPDATE route_goals SET title=$4,steps=$5,starts=$6,ends=$7
           WHERE school=$1 AND child=$2 AND author=$3 AND id=$8 AND version=$9
           AND (title,steps,starts,ends) IS DISTINCT FROM ($4,$5,$6,$7)`,
          [...fields, goal, version],
        )
        if (!changed.rowCount) return { status: 409 }
      } else {
        const inserted = await c.query(
          `INSERT INTO route_goals(school,child,author,title,steps,starts,ends,request_id)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
          [...fields, requestId],
        )
        if (!inserted.rowCount) {
          const retry = await c.query(
            `SELECT FROM route_goals g LEFT JOIN route_versions v ON v.goal=g.id AND v.version=1
             WHERE g.school=$1 AND g.child=$2 AND g.author=$3 AND g.request_id=$8
               AND coalesce(v.title,g.title)=$4 AND coalesce(v.steps,g.steps)=$5
               AND coalesce(v.starts,g.starts)=$6 AND coalesce(v.ends,g.ends)=$7`,
            [...fields, requestId],
          )
          if (!retry.rowCount) return { status: 409 }
          return routes(c, user)
        }
      }
    } else {
      const { goal, body, completed, recommendation } = action
      if (!positiveId(goal) || !nonempty(body)) return { status: 400 }
      const target = (
        await c.query(
          'SELECT cardinality(steps) AS total,version FROM route_goals WHERE school=$1 AND child=$2 AND id=$3',
          [user.school, child, goal],
        )
      ).rows[0]
      if (!target) return { status: 403 }
      // Older clients predate revisions and can only refer to the original version.
      if ((version ?? 1) !== target.version) return { status: 409 }
      if (
        !only(
          'goal',
          'version',
          'body',
          ...(kind === 'review' ? ['completed', 'recommendation'] : []),
        ) ||
        (kind === 'review' &&
          (typeof completed !== 'number' ||
            !Number.isInteger(completed) ||
            completed < 0 ||
            completed > target.total ||
            !nonempty(recommendation)))
      )
        return { status: 400 }
      const params = [
        user.school,
        child,
        user.id,
        goal,
        kind,
        body.trim(),
        completed,
        typeof recommendation === 'string' ? recommendation.trim() : null,
        requestId,
      ]
      const inserted = await c.query(
        `INSERT INTO route_updates(school,child,author,goal,kind,body,completed,recommendation,request_id)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
        params,
      )
      if (!inserted.rowCount) {
        const retry = await c.query(
          `SELECT FROM route_updates WHERE school=$1 AND child=$2 AND author=$3 AND goal=$4
           AND kind=$5 AND body=$6 AND completed IS NOT DISTINCT FROM $7
           AND recommendation IS NOT DISTINCT FROM $8 AND request_id=$9 AND goal_version=$10`,
          [...params, target.version],
        )
        if (!retry.rowCount) return { status: 409 }
        return routes(c, user)
      }
    }
    event = 'routes.' + kind
  }
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, event])
  const { rows } = await c.query<RouteGoal>(
    `
    SELECT g.id,g.child,g.title,g.steps,a.role,g.version,g.author=$3 AS mine,
      to_char(g.starts,'YYYY-MM-DD') AS start, to_char(g.ends,'YYYY-MM-DD') AS "end",
      floor(extract(epoch FROM g.created)*1000)::double precision AS created,
      floor(extract(epoch FROM coalesce(g.changed_at,g.created))*1000)::double precision AS effective,
      ARRAY(
        SELECT json_build_object(
          'version',v.version,'title',v.title,'steps',v.steps,
          'start',to_char(v.starts,'YYYY-MM-DD'),'end',to_char(v.ends,'YYYY-MM-DD'),
          'effective',floor(extract(epoch FROM v.effective)*1000)::double precision
        ) FROM route_versions v WHERE v.goal=g.id ORDER BY v.version DESC
      ) AS versions,
      ARRAY(
        SELECT json_build_object(
          'id',u.id,'body',u.body,'kind',u.kind,'role',writer.role,
          'completed',u.completed,'recommendation',u.recommendation,
          'version',u.goal_version,'total',cardinality(coalesce(v.steps,g.steps)),
          'created',floor(extract(epoch FROM u.created)*1000)::double precision
        ) FROM route_updates u JOIN accounts writer ON writer.id=u.author
        LEFT JOIN route_versions v ON v.goal=u.goal AND v.version=u.goal_version
        WHERE u.goal=g.id ORDER BY u.id DESC
      ) AS updates
    FROM route_goals g JOIN accounts a ON a.id=g.author
    WHERE g.school=$1 AND g.child=ANY($2::integer[]) ORDER BY g.id DESC`,
    [user.school, user.children, user.id],
  )
  return { status: 200, value: rows }
}
