import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import { normalizeMedia } from './media.ts'
import { validDraft } from '../../packages/contracts/builder.ts'
import { validSettings } from '../../packages/contracts/learning.ts'
const positive = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v < 2147483647
export async function builder(c: PoolClient, user: Identity, catalog: boolean, data?: unknown) {
  const teacher = user.role === 'teacher'
  if (!(teacher && user.children.length) && !(catalog && user.role === 'director'))
    return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object') return { status: 400 }
    const { kind, draft, id, version } = data as Record<string, unknown>
    const create = !catalog && kind === 'save' && id === undefined && version === undefined
    if (!create && (!positive(id) || !positive(version))) return { status: 400 }
    let result
    if (catalog) {
      const target =
        teacher && kind === 'submit'
          ? 'pending'
          : !teacher && kind === 'approve'
            ? 'published'
            : !teacher && kind === 'return'
              ? 'returned'
              : null
      if (!target) return { status: 403 }
      const states = teacher
        ? ['draft', 'returned']
        : target === 'published'
          ? ['pending']
          : ['pending', 'published']
      result = await c.query(
        `UPDATE lesson_drafts SET state=$1,version=version+1
 WHERE school=$2 AND id=$3 AND version=$4 AND state=ANY($5::text[]) AND ($6::int IS NULL OR author=$6)`,
        [target, user.school, id, version, states, teacher ? user.id : null],
      )
    } else if (kind === 'restore') {
      const source = (data as Record<string, unknown>).source
      if (!positive(source)) return { status: 400 }
      result = await c.query(
        `UPDATE lesson_drafts d SET draft=r.draft,version=d.version+1,state='draft'
        FROM lesson_revisions r WHERE d.school=$1 AND d.author=$2 AND d.id=$3 AND d.version=$4
        AND r.lesson=d.id AND r.version=$5`,
        [user.school, user.id, id, version, source],
      )
    } else if (kind === 'delete') {
      result = await c.query(
        'DELETE FROM lesson_drafts WHERE school=$1 AND author=$2 AND id=$3 AND version=$4',
        [user.school, user.id, id, version],
      )
    } else if (kind === 'save' && validDraft(draft)) {
      try {
        for (const scene of draft.scenes) {
          const { image } = await normalizeMedia(scene.photo, scene.pcm)
          if (image) scene.photo = image.toString('base64')
        }
      } catch {
        return { status: 400 }
      }
      result = create
        ? await c.query('INSERT INTO lesson_drafts(school,author,draft) VALUES ($1,$2,$3)', [
            user.school,
            user.id,
            draft,
          ])
        : await c.query(
            "UPDATE lesson_drafts SET draft=$1,version=version+1,state='draft' WHERE school=$2 AND author=$3 AND id=$4 AND version=$5",
            [draft, user.school, user.id, id, version],
          )
    } else return { status: 400 }
    if (!result.rowCount) return { status: 409 }
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'builder.' + kind])
  }
  const result = await c.query(
    "SELECT id,version,draft,state,author=$2 AS mine FROM lesson_drafts WHERE school=$1 AND ($3 OR author=$2) AND ($4 OR state IN ('pending','published')) ORDER BY id DESC",
    [user.school, user.id, catalog, teacher],
  )
  return {
    status: 200,
    value: result.rows.map(({ id, version, draft, state, mine }) => ({
      ...draft,
      id,
      version,
      ...(catalog ? { mine, state } : {}),
    })),
  }
}

export async function revisions(c: PoolClient, user: Identity, data?: unknown) {
  if (user.role !== 'teacher' || !user.children.length) return { status: 403 }
  const id = (data as { id?: unknown })?.id
  if (!positive(id)) return { status: 400 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const result = await c.query(
    `SELECT r.version,r.saved,jsonb_set(r.draft,'{scenes}',
      (SELECT jsonb_agg(item-'pcm'-'photo' ORDER BY pos) FROM jsonb_array_elements(r.draft->'scenes') WITH ORDINALITY AS sc(item,pos))) AS draft FROM lesson_revisions r
 JOIN lesson_drafts d ON d.id=r.lesson WHERE d.author=$1 AND d.school=$2 AND d.id=$3 ORDER BY r.version DESC`,
    [user.id, user.school, id],
  )
  return { status: 200, value: result.rows }
}
export async function learning(c: PoolClient, user: Identity, data?: unknown) {
  if (!['teacher', 'parent'].includes(user.role)) return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object') return { status: 400 }
    const { settings, child, version } = data as Record<string, unknown>
    if (!user.children.includes(child as number)) return { status: 403 }
    if (!validSettings(settings) || !(version === 0 || positive(version))) return { status: 400 }
    const values = [user.id, user.school, child, settings]
    const result =
      version === 0
        ? await c.query(
            'INSERT INTO learner_preferences(account,school,child,settings) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
            values,
          )
        : await c.query(
            'UPDATE learner_preferences SET settings=$4,version=version+1 WHERE account=$1 AND school=$2 AND child=$3 AND version=$5',
            [...values, version],
          )
    if (!result.rowCount) return { status: 409 }
    await c.query("INSERT INTO audit(account,event) VALUES($1,'learning.settings')", [user.id])
  }
  const { rows } = await c.query(
    'SELECT child,version,settings FROM learner_preferences WHERE account=$1 AND school=$2 AND child=ANY($3::int[])',
    [user.id, user.school, user.children],
  )
  return { status: 200, value: rows }
}
