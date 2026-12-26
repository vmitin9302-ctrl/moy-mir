import { actions, actors, worlds, validObject, type Actor, type Placement } from './scenery.ts'
export type Draft = {
  title: string
  topic?: string
  world?: keyof typeof worlds
  hero?: Actor
  scenes: {
    question: string
    options: string[]
    correct: number
    hint: string
    action?: keyof typeof actions
    line?: string
    prop?: Placement
    mode?: 'single' | 'order' | 'multiple' | 'drag'
    targets?: string[]
    photo?: string
    alt?: string
    pcm?: string
    answers?: number[]
    // Forward-only scene indices. scenes.length ends the lesson.
    next?: number
    support?: number
  }[]
}
export type Created = Draft & { id: number; version: number }
export type Review = Created & {
  mine: boolean
  state: 'draft' | 'pending' | 'published' | 'returned'
}
function line(s: unknown, limit: number, optional = false) {
  return typeof s === 'string' && s.length <= limit && (optional || !!s.trim()) && !s.includes('\0')
}
// Standard padded base64. Unused bits in the last partial quartet must be zero.
function canonical(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.length || value.length > limit || value.length % 4 !== 0)
    return false
  const end = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0
  const text = end ? value.slice(0, -end) : value
  if (/[^A-Za-z0-9+/]/.test(text)) return false
  return end === 2 ? /[AQgw]$/.test(text) : end === 1 ? /[AEIMQUYcgkosw048]$/.test(text) : true
}
function cards(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.length <= 4 &&
    Array.from(value).every((o) => line(o, 50)) &&
    new Set(value.map((o) => o.trim().toLowerCase().replaceAll('ё', 'е'))).size === value.length
  )
}
function fields(d: unknown, keys: string[]): d is Record<string, unknown> {
  return (
    !!d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).every((k) => keys.includes(k))
  )
}
export function validDraft(d: unknown): d is Draft {
  return (
    fields(d, ['title', 'topic', 'world', 'hero', 'scenes']) &&
    line(d.title, 80) &&
    (d.topic === undefined || line(d.topic, 60)) &&
    (d.world === undefined || (typeof d.world === 'string' && Object.hasOwn(worlds, d.world))) &&
    (d.hero === undefined || (typeof d.hero === 'string' && Object.hasOwn(actors, d.hero))) &&
    Array.isArray(d.scenes) &&
    d.scenes.length >= 1 &&
    d.scenes.length <= 12 &&
    validScenes(d.scenes)
  )
}

function validScenes(scenes: unknown[]) {
  return scenes.every((s, i) => validScene(s, i, scenes.length))
}
export function validScene(s: unknown, index: number, total: number): s is Draft['scenes'][number] {
  if (
    !fields(s, [
      'question',
      'options',
      'correct',
      'hint',
      'mode',
      'action',
      'line',
      'prop',
      'answers',
      'targets',
      'photo',
      'alt',
      'pcm',
      'next',
      'support',
    ]) ||
    !line(s.question, 180) ||
    !line(s.hint, 150, true)
  )
    return false
  const options = s.options
  const answers = s.answers
  return (
    [s.next, s.support].every(
      (v) =>
        v === undefined || (typeof v === 'number' && Number.isInteger(v) && v > index && v <= total),
    ) &&
    (s.photo === undefined ? s.alt === undefined : canonical(s.photo, 400000) && line(s.alt, 100)) &&
    (s.pcm === undefined || canonical(s.pcm, 640000)) &&
    cards(options) &&
    (s.mode === 'drag'
      ? cards(s.targets) && s.targets.length === options.length && s.correct === 0
      : s.targets === undefined) &&
    typeof s.correct === 'number' &&
    Number.isInteger(s.correct) &&
    s.correct >= 0 &&
    s.correct < options.length &&
    (s.mode === 'multiple'
      ? Array.isArray(answers) &&
        answers.length >= 2 &&
        answers.length < options.length &&
        new Set(answers).size === answers.length &&
        answers[0] === s.correct &&
        answers.every((v) => Number.isInteger(v) && v >= 0 && v < options.length)
      : answers === undefined && [undefined, 'single', 'order', 'drag'].some((v) => v === s.mode)) &&
    (s.action === undefined || (typeof s.action === 'string' && Object.hasOwn(actions, s.action))) &&
    (s.line === undefined || line(s.line, 150)) &&
    (s.prop === undefined || validObject(s.prop))
  )
}

export function nextScene(scenes: Draft['scenes'], index: number, assisted: boolean) {
  const scene = scenes[index]
  const to = (assisted ? scene.support : undefined) ?? scene.next ?? index + 1
  return Number.isInteger(to) && to > index && to <= scenes.length ? to : index + 1
}

// Preserve explicit links to the same scene across reorder, deletion and insertion.
// Missing destinations and newly backward links revert to automatic progression.
export function rearrange(scenes: Draft['scenes'], order: number[], append?: Draft['scenes'][number]) {
  let reset = false
  const remapped = order.map((source, index) => {
    const scene = scenes[source]
    function link(target?: number) {
      if (target === undefined) return
      if (target === scenes.length) return order.length + (append ? 1 : 0)
      const dest = order.indexOf(target)
      if (dest > index) return dest
      reset = true
    }
    return { ...scene, next: link(scene.next), support: link(scene.support) }
  })
  return {
    scenes: append ? [...remapped, { ...append, next: undefined, support: undefined }] : remapped,
    reset,
  }
}
