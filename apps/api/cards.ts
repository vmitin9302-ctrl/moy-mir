import type { PoolClient } from 'pg'
import { normalizeMedia } from './media.ts'
import type { Identity } from './diary.ts'
import { validSets, emptySelection } from '../../packages/contracts/communication.ts'
const positive = (value: unknown) =>
  Number.isInteger(value) && Number(value) > 0 && Number(value) < 2147483647
export async function cards(c: PoolClient, user: Identity, data?: unknown) {
  if (!['parent', 'teacher'].includes(user.role)) return { status: 403 }
  if (!data || typeof data !== 'object') return { status: 400 }
  const { kind, child, id, version, phrase, photo, pcm } = data as Record<string, unknown>
  if (!user.children.includes(child as number)) return { status: 403 }
  const scope = [user.id, user.school, child]
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const where = 'account=$1 AND school=$2 AND child=$3'
  async function selection() {
    return (
      (await c.query('SELECT groups,version FROM communication_sets WHERE ' + where, scope)).rows[0] ??
      emptySelection()
    )
  }
  if (kind === 'sets' || kind === 'saveSets') {
    if (Object.keys(data).some((k) => !['child', 'kind', 'groups', 'version'].includes(k)))
      return { status: 400 }
    if (kind === 'saveSets') {
      const { groups } = data as Record<string, unknown>
      if (!validSets(groups) || !(version === 0 || positive(version))) return { status: 400 }
      const values = [...scope, JSON.stringify(groups)]
      const result =
        version === 0
          ? await c.query(
              'INSERT INTO communication_sets(account,school,child,groups) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
              values,
            )
          : await c.query(
              'UPDATE communication_sets SET groups=$4,version=version+1 WHERE ' +
                where +
                ' AND version=$5',
              [...values, version],
            )
      if (!result.rowCount) return { status: 409 }
      await c.query("INSERT INTO audit(account,event) VALUES ($1,'cards.sets')", [user.id])
    }
    return { status: 200, value: await selection() }
  }
  if (kind !== 'list' && kind !== 'pack') {
    const create = kind === 'save' && id === undefined && version === undefined
    if (!create && (!positive(id) || !positive(version))) return { status: 400 }
    let result
    if (kind === 'delete') {
      result = await c.query('DELETE FROM personal_cards WHERE ' + where + ' AND id=$4 AND version=$5', [
        ...scope,
        id,
        version,
      ])
    } else if (kind === 'save') {
      if (typeof phrase !== 'string' || !phrase.trim() || phrase.length > 80 || phrase.includes('\0'))
        return { status: 400 }
      // Serialize the quota and phrase checks for simultaneous saves by this adult.
      await c.query('SELECT pg_advisory_xact_lock(18012,$1::int)', [user.id])
      if (
        (
          await c.query(
            'SELECT 1 FROM personal_cards WHERE ' + where + ' AND phrase=$4 AND id IS DISTINCT FROM $5',
            [...scope, phrase.trim(), id ?? null],
          )
        ).rowCount
      )
        return { status: 409 }
      if (
        create &&
        (await c.query('SELECT id FROM personal_cards WHERE ' + where, scope)).rows.length >= 12
      )
        return { status: 409 }
      let audio = null,
        image = null
      try {
        ;({ audio, image } = await normalizeMedia(photo, pcm))
      } catch {
        return { status: 400 }
      }
      const values = [...scope, phrase.trim(), image, audio]
      result = create
        ? await c.query(
            'INSERT INTO personal_cards(account,school,child,phrase,photo,pcm) VALUES($1,$2,$3,$4,$5,$6)',
            values,
          )
        : await c.query(
            'UPDATE personal_cards SET phrase=$4,photo=$5,pcm=$6,version=version+1 WHERE ' +
              where +
              ' AND id=$7 AND version=$8',
            [...values, id, version],
          )
    } else return { status: 400 }
    if (!result.rowCount) return { status: 409 }
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'cards.' + kind])
  }
  const rows = (
    await c.query(
      'SELECT id,version,phrase,photo,pcm FROM personal_cards WHERE ' + where + ' ORDER BY id DESC',
      scope,
    )
  ).rows
  const items = rows.map((row) => ({
    ...row,
    photo: row.photo?.toString('base64') ?? null,
    pcm: row.pcm?.toString('base64') ?? null,
  }))
  return { status: 200, value: kind === 'pack' ? { items, selection: await selection() } : items }
}
