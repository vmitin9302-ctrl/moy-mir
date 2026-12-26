import sharp from 'sharp'
import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import type { DiaryUpload } from '../../packages/contracts/index.ts'

const formats = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', txt: 'text/plain' } as const
const maxSize = 512 * 1024
type FileData = Omit<DiaryUpload, 'base64'> & { content: Buffer }

export async function prepareFiles(input: unknown): Promise<FileData[] | undefined> {
  if (input === undefined) return []
  if (!Array.isArray(input) || input.length > 2) return
  const result: FileData[] = []
  for (const file of input) {
    if (
      !file ||
      typeof file.name !== 'string' ||
      typeof file.base64 !== 'string' ||
      file.base64.length > Math.ceil(maxSize / 3) * 4
    )
      return
    const name = file.name.normalize('NFC')
    const match = /^[\p{L}\p{N}_ ()-]{1,95}\.(png|jpe?g|txt)$/iu.exec(name)
    if (!match) return
    const mime = formats[match[1].toLowerCase() as keyof typeof formats]
    if (!mime || mime !== file.mime) return
    const bytes = Buffer.from(file.base64, 'base64')
    if (!bytes.length || bytes.length > maxSize || bytes.toString('base64') !== file.base64) return
    try {
      if (mime === 'text/plain') {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
        if (!text.trim() || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|^\s*(?:#!|<|MZ)/u.test(text))
          return
        result.push({ name, mime, content: bytes })
      } else {
        const content = await sanitizeImage(bytes, mime)
        if (!content?.length || content.length > maxSize) return
        result.push({ name, mime, content })
      }
    } catch {
      return
    }
  }
  return result
}

export async function saveFiles(c: PoolClient, entry: number, files: FileData[]) {
  for (const [idx, file] of files.entries()) {
    await c.query('INSERT INTO diary_files(entry,slot,name,mime,content) VALUES($1,$2,$3,$4,$5)', [
      entry,
      idx + 1,
      file.name,
      file.mime,
      file.content,
    ])
  }
}

export async function attachment(
  c: PoolClient,
  user: Identity,
  data?: unknown,
): Promise<{ status: number; value?: unknown }> {
  if (!user.children.length || user.role === 'admin' || user.role === 'director') return { status: 403 }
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
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const file = (
    await c.query(
      `SELECT f.name,f.mime,f.content FROM diary_files f JOIN entries e ON e.id=f.entry
     WHERE f.id=$1 AND e.school=$2 AND e.child=ANY($3::integer[])`,
      [data.id, user.school, user.children],
    )
  ).rows[0]
  if (!file) return { status: 404 }
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
    user.id,
    'journal.download.' + data.id,
  ])
  return {
    status: 200,
    value: { name: file.name, mime: file.mime, base64: file.content.toString('base64') },
  }
}

// Restrict codecs before invoking libvips. Re-encoding drops metadata and embedded content.
async function sanitizeImage(bytes: Buffer, mime: 'image/png' | 'image/jpeg') {
  const png = mime === 'image/png'
  const magic = png ? '89504e470d0a1a0a' : 'ffd8ff'
  if (!bytes.subarray(0, magic.length / 2).equals(Buffer.from(magic, 'hex'))) return
  const image = sharp(bytes, { limitInputPixels: 8_000_000, failOn: 'warning' })
  const meta = await image.metadata()
  if (
    meta.format !== (png ? 'png' : 'jpeg') ||
    (meta.pages ?? 1) > 1 ||
    meta.width > 8192 ||
    meta.height > 8192
  )
    return
  image.rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
  return png ? image.png().toBuffer() : image.jpeg({ quality: 84 }).toBuffer()
}
