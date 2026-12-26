import type { Step, Story } from '../../content/lessons/steps'
export type State = { index: number; picks: string[]; hidden: boolean; round?: number }
export type Level = 'guided' | 'normal' | 'challenge'
export const fresh = (index = 0): State => ({ index, picks: [], hidden: false })
export function program(story: Story, home: boolean) {
  return home ? story.slice(0, 3) : story
}
export function complete(step: Step, state: State) {
  return state.picks.length === step.slots
}
export function possible(s: Step, p: State) {
  if (complete(s, p)) return []
  switch (s.kind) {
    case 'open':
    case 'design':
      return s.pages?.[p.picks.length] ?? s.tiles
    case 'set':
      return s.answers.filter((a) => !p.picks.includes(a))
    default:
      return [s.answers[p.picks.length]]
  }
}
export function tap(s: Step, p: State, tile: string): State {
  if (
    (s.kind === 'recall' && !p.hidden) ||
    !s.tiles.includes(tile) ||
    !possible(s, p).includes(tile)
  )
    return p
  return { ...p, picks: [...p.picks, tile] }
}
export function restore(story: Step[], raw: string | null) {
  if (raw)
    try {
      const { index, picks, hidden, round } = JSON.parse(raw)
      if (
        !Number.isInteger(index) ||
        !story[index] ||
        !Array.isArray(picks) ||
        picks.length > story[index].slots ||
        typeof hidden !== 'boolean'
      )
        return fresh()
      const s = story[index]
      if (s.kind !== 'recall' && hidden) return fresh()
      // A learner can peek at the model again after part of a sequence.
      const p: State = { ...fresh(index), hidden: s.kind === 'recall' }
      if (Number.isSafeInteger(round) && round > 0 && round < 2 ** 32) p.round = round
      const result = picks.reduce((prev, tile) => tap(s, prev, tile), p)
      if (result.picks.length === picks.length)
        return { ...result, hidden: complete(s, result) && s.kind === 'recall' ? true : hidden }
    } catch {}
  return fresh()
}
export function arrangement(s: Step, p: State, level: Level, round: number) {
  const choices = (s.pages?.[Math.min(p.picks.length, s.slots - 1)] ?? s.tiles).slice()
  // Deterministic so that a restored activity keeps the same button positions.
  let seed = (p.round ?? round) + 12345
  for (const c of s.task) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0
  for (let i = choices.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const k = Math.floor((seed / 4294967296) * (i + 1))
    ;[choices[i], choices[k]] = [choices[k], choices[i]]
  }
  if (level !== 'guided' || !s.answers.length) return choices
  const others = choices.filter((c) => !s.answers.includes(c))
  return choices.filter((c) => s.answers.includes(c) || others[0] === c)
}
export function trailCells(s: Step) {
  return s.answers.map((_, i) => position(s, { ...fresh(), picks: s.answers.slice(0, i + 1) }))
}
export function position(s: Step, p: State) {
  return p.picks.reduce(
    (n, v) => n + ({ '↑': -3, '↓': 3, '←': -1, '→': 1 }[v] ?? 0),
    Number(s.cue[0]),
  )
}
