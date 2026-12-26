// Authors list tiles in reading order. The player shuffles answers, never the cue.
export type Kind = 'pick' | 'sequence' | 'set' | 'match' | 'recall' | 'open' | 'design' | 'grid'
export type Step = {
  kind: Kind
  cue: string[]
  task: string
  answers: string[]
  tiles: string[]
  hint: string
  slots: number
  pages?: string[][]
}
export type Story = [Step, Step, Step, Step]
const tiles = (text: string) => (text ? text.split('|') : [])
function step(
  kind: Kind,
  cue: string,
  task: string,
  answer: string,
  options: string,
  hint: string,
  slots?: number,
): Step {
  const answers = tiles(answer)
  return {
    kind,
    cue: tiles(cue),
    task,
    answers,
    tiles: [...new Set([...answers, ...tiles(options)])],
    hint,
    slots: slots ?? answers.length,
  }
}
export function pick(cue: string, task: string, answer: string, other: string, hint: string) {
  return step('pick', cue, task, answer, other, hint)
}
export function sequence(cue: string, task: string, answer: string, hint: string, other = '') {
  return step('sequence', cue, task, answer, other, hint)
}
export function collect(cue: string, task: string, answer: string, other: string, hint: string) {
  return step('set', cue, task, answer, other, hint)
}
export function match(cue: string, task: string, answer: string, hint: string, other = '') {
  return step('match', cue, task, answer, other, hint)
}
export function recall(cue: string, task: string, answer: string, other: string, hint: string) {
  return step('recall', cue, task, answer, other, hint)
}
export function free(cue: string, task: string, options: string, hint: string, slots = 1) {
  return step(slots === 1 ? 'open' : 'design', cue, task, '', options, hint, slots)
}
// A 3 × 3 board, row-major. Positions use indices 0 through 8.
export function grid(start: number, end: number, task: string, answer: string, hint: string) {
  return step('grid', start + '|' + end, task, answer, '↑|→|↓|←', hint)
}
