import { base64, type PersonalCard } from '../../packages/lesson-engine/personal'
import type { SchoolSession } from '../../packages/contracts'
import type { Selection } from '../../packages/contracts/communication'
import { packagedSets } from '../../packages/lesson-engine/personal'
export async function personalCards(
  session: SchoolSession,
  child: number,
  action?: object,
  signal?: AbortSignal,
): Promise<PersonalCard[]> {
  if (action) return cardCommand(session, child, action, signal)
  const pack: { items: PersonalCard[]; selection: Selection } = await cardCommand(
    session,
    child,
    {
      kind: 'pack',
    },
    signal,
  )
  packagedSets.set(pack.items, pack.selection.groups)
  return pack.items
}
export async function cardCommand<T>(
  session: SchoolSession,
  child: number,
  action: object,
  signal?: AbortSignal,
): Promise<T> {
  const r = await fetch('/api/cards', {
    method: 'POST',
    headers: {
      'X-Context': session.context,
      'X-School': String(session.profile.schoolId),
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
    signal,
    body: JSON.stringify({ ...action, child }),
  })
  if (!r.ok) throw r.status
  return r.json()
}
export async function photograph(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error()
  const pic = await createImageBitmap(file)
  try {
    const ratio = Math.min(1, 512 / Math.max(pic.width, pic.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(pic.width * ratio))
    canvas.height = Math.max(1, Math.round(pic.height * ratio))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(pic, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.83).split(',')[1]
  } finally {
    pic.close()
  }
}
export async function samples(file: Blob) {
  if (!file.size || file.size > 5 * 1024 * 1024) throw Error()
  const context = new OfflineAudioContext(1, 1, 16000)
  const buffer = await context.decodeAudioData(await file.arrayBuffer())
  if (!buffer.length || buffer.duration > 15.2) throw Error()
  const length = Math.min(240000, buffer.length)
  const mono = new Float32Array(length)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i++) mono[i] += data[i] / buffer.numberOfChannels
  }
  const bytes = new Uint8Array(length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < length; i++)
    view.setInt16(i * 2, Math.round(32767 * Math.min(1, Math.max(-1, mono[i]))), true)
  return base64(bytes)
}
