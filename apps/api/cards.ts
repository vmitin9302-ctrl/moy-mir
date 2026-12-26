import type { PoolClient } from 'pg'
import sharp from 'sharp'
import type { Identity } from './diary.ts'
const positive = (value: unknown) =>
  Number.isInteger(value) && Number(value) > 0 && Number(value) < 2147483647
function bytes(input: unknown, max: number) {
  if (typeof input !== 'string' || input.length > 4 * Math.ceil(max / 3)) throw Error()
  const data = Buffer.from(input, 'base64')
  if (!data.length || data.length > max || data.toString('base64') !== input) throw Error()
  return data
}
export async function cards(c: PoolClient, user: Identity, data?: unknown) {
  if (!['parent', 'teacher'].includes(user.role)) return { status: 403 }
  if (!data || typeof data !== 'object') return { status: 400 }
  const { kind, child, id, version, phrase, photo, pcm } = data as Record<string, unknown>
  if (!user.children.includes(child as number)) return { status: 403 }
  const scope = [user.id, user.school, child]
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const where = 'account=$1 AND school=$2 AND child=$3'
  if (kind !== 'list') {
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
        if (pcm != null) {
          audio = bytes(pcm, 480000)
          if (audio.length % 2) return { status: 400 }
        }
        if (photo != null) {
          const source = bytes(photo, 300000)
          if (source[0] !== 255 || source[1] !== 216) return { status: 400 }
          image = await sharp(source, { limitInputPixels: 1024 * 1024 })
            .rotate()
            .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 82 })
            .toBuffer()
          if (image.length > 196608) return { status: 400 }
        }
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
  return {
    status: 200,
    value: rows.map((row) => ({
      ...row,
      photo: row.photo?.toString('base64') ?? null,
      pcm: row.pcm?.toString('base64') ?? null,
    })),
  }
}
