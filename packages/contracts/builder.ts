export type Draft = {
  title: string
  topic?: string
  world?: 'forest' | 'space' | 'sea'
  hero?: 'fox' | 'tractor' | 'none'
  scenes: {
    question: string
    options: string[]
    correct: number
    hint: string
    action?: 'wave' | 'jump' | 'still'
    mode?: 'single' | 'order'
  }[]
}
export type Created = Draft & { id: number; version: number }
export type Review = Created & { mine: boolean; state: 'draft' | 'pending' | 'published' | 'returned' }
function line(s: unknown, limit: number, optional = false) {
  return typeof s === 'string' && s.length <= limit && (optional || !!s.trim()) && !s.includes('\0')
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
    [undefined, 'forest', 'space', 'sea'].some((v) => v === d.world) &&
    [undefined, 'fox', 'tractor', 'none'].some((v) => v === d.hero) &&
    Array.isArray(d.scenes) &&
    d.scenes.length >= 1 &&
    d.scenes.length <= 12 &&
    d.scenes.every((s) => {
      if (
        !fields(s, ['question', 'options', 'correct', 'hint', 'mode', 'action']) ||
        !line(s.question, 180) ||
        !line(s.hint, 150, true)
      )
        return false
      const options = s.options
      return (
        Array.isArray(options) &&
        options.length >= 2 &&
        options.length <= 4 &&
        options.every((o) => line(o, 50)) &&
        new Set(options.map((o) => o.trim().toLowerCase().replaceAll('ё', 'е'))).size ===
          options.length &&
        typeof s.correct === 'number' &&
        Number.isInteger(s.correct) &&
        s.correct >= 0 &&
        s.correct < options.length &&
        [undefined, 'single', 'order'].some((v) => v === s.mode) &&
        [undefined, 'still', 'wave', 'jump'].some((v) => v === s.action)
      )
    })
  )
}
