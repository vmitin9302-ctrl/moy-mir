import entries from '../../art/narration/index.json'
import type { VisemeMark } from '../character-system/expression'
import { spokenLine, sentences } from './spoken'

const files = import.meta.glob<string>('../../art/narration/*.bin', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
export type Clip = [pack: string, offset: number, size: number, alignment: number[]]
const library = entries as unknown as Record<string, Clip>
export function clipsFor(line: string): Clip[] | null {
  const key = spokenLine(line)
  if (Object.hasOwn(library, key)) return [library[key]]
  const parts = sentences(key)
  if (!parts.length || !parts.every((s) => Object.hasOwn(library, s))) return null
  return parts.map((s) => library[s])
}
export function clipFile([pack]: Clip) {
  const url = files['../../art/narration/' + pack + '.bin']
  if (!url) throw new Error('Нет звукового пакета')
  return url
}

const shapes = [
  'rest',
  'closed',
  'lipTeeth',
  'hush',
  'hiss',
  'tongue',
  'back',
  'A',
  'O',
  'U',
  'I',
  'E',
] as const
// End in ms * 32 + shape (four bits) and stress (one bit).
export function decodeMarks(alignment: number[]): VisemeMark[] {
  let start = 0
  return alignment.map((n) => {
    const end = (n >>> 5) / 1000
    const mark = { start, end, shape: shapes[n & 15], accent: !!(n & 16) }
    start = end
    return mark
  })
}
