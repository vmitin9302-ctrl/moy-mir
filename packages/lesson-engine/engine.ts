export type Item = 'red' | 'green' | 'gold' | 'pear' | 'carrot' | 'cucumber'
export type Scene = { id: number; title: string; text: string; hint: string; praise: string } & (
  | { kind: 'intro' | 'break' | 'end' }
  | { kind: 'choose'; items: Item[]; answer: Item }
  | { kind: 'count' | 'pair'; items: Item[] }
  | { kind: 'sort'; items: Item[]; answers: number[]; groups: string[] }
)
export type LessonData = {
  version: 1
  id: string
  title: string
  description: string
  subject: string
  age: string
  level: string
  goal: string
  world: string
  heroes: Record<'fox' | 'tractor', string>
  speech: string
  scenes: Scene[]
  home: number[]
}

export type Progress = { index: number; picked: number[] }
export const start = (index = 0): Progress => ({ index, picked: [] })

export function complete(s: Scene, picked: number[]) {
  switch (s.kind) {
    case 'count':
    case 'sort':
      return picked.length === s.items.length
    case 'pair':
      return picked.length === 2
    case 'choose':
      return picked.length === 1
    default:
      return true
  }
}

// The saved history contains only accepted actions. Validate every action by replay.
export function answer(s: Scene, p: Progress, n: number): Progress {
  if (!('items' in s) || complete(s, p.picked) || !Number.isInteger(n) || n < 0) return p
  if (s.kind === 'sort') {
    if (s.answers[p.picked.length] !== n) return p
  } else {
    if (!s.items[n] || p.picked.includes(n)) return p
    if (s.kind === 'choose' && s.items[n] !== s.answer) return p
    if (s.kind === 'pair') {
      if (p.picked.length && s.items[n] !== s.items[p.picked[0]]) return p
      if (!p.picked.length && !s.items.some((item, i) => item === s.items[n] && i !== n)) return p
    }
  }
  return { ...p, picked: [...p.picked, n] }
}

export function restore(scenes: Scene[], raw: string | null): Progress {
  if (!raw) return start()
  try {
    const { index, picked } = JSON.parse(raw)
    if (Number.isInteger(index) && scenes[index] && Array.isArray(picked) && picked.length <= 50) {
      return picked.reduce((p: Progress, n: number) => answer(scenes[index], p, n), start(index))
    }
  } catch {
    /* Ignore old or damaged browser data. */
  }
  return start()
}

export function course(data: LessonData, home: boolean) {
  if (
    data.version !== 1 ||
    !data.scenes.length ||
    new Set(data.scenes.map((s) => s.id)).size !== data.scenes.length
  )
    throw Error('Неверная версия или номера сцен')
  const route = home ? data.home.map((id) => data.scenes.find((s) => s.id === id)) : data.scenes
  if (route[0]?.kind !== 'intro' || route[route.length - 1]?.kind !== 'end')
    throw Error('Нужны начало и конец')
  return route.map((s) => {
    if (
      !s ||
      !s.title ||
      !s.hint ||
      ('items' in s && !s.items.length) ||
      (s.kind === 'sort' &&
        (s.items.length !== s.answers.length || s.answers.some((i) => !s.groups[i]))) ||
      (s.kind === 'choose' && !s.items.includes(s.answer)) ||
      (s.kind === 'pair' && new Set(s.items).size === s.items.length)
    )
      throw Error('Проверьте задания урока')
    return s
  })
}
