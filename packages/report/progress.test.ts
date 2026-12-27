import { expect, it } from 'vitest'
import type { RouteGoal, RouteUpdate } from '../contracts/routes'
import { progressReport } from './progress'

const stamp = (day: number, hour = 12) => new Date(2026, 1, day, hour, 0, 0).getTime()
const from = '2026-02-10',
  to = '2026-02-12'
const review = (id: number, created: number, completed: number): RouteUpdate => ({
  id,
  created,
  completed,
  kind: 'review',
  role: 'teacher',
  body: 'Работа',
  recommendation: 'Продолжить',
})
const observation: RouteUpdate = {
  id: 6,
  created: stamp(12, 23),
  kind: 'observation',
  role: 'parent',
  body: 'Дома',
  recommendation: null,
  completed: null,
}
const goal: RouteGoal = {
  id: 1,
  title: 'Цель',
  role: 'expert',
  child: 0,
  created: stamp(1),
  start: '2026-02-01',
  end: '2026-02-28',
  steps: ['А', 'Б'],
  updates: [
    review(2, stamp(10, 0), 1),
    review(1, stamp(9), 0),
    review(3, stamp(12), 2),
    observation,
    review(7, stamp(13, 0), 0),
  ],
}

it('берёт обе границы по местному календарю и только последнюю оценку по каждой цели', () => {
  const result = progressReport(
    [goal, { ...goal, id: 2, steps: ['А'], updates: [review(9, stamp(10), 0)] }],
    0,
    from,
    to,
  )!
  expect(result).toMatchObject({ reviews: 3, observations: 1, assessed: 2, completed: 2, steps: 3 })
  expect(result.items[0].history.map((u) => u.id)).toEqual([6, 3, 2])
  expect(goal.updates[0].id).toBe(2)
})
it('не выводит записи и цели других детей, в том числе с совпадающими датами', () => {
  const result = progressReport([goal, { ...goal, child: 1, title: 'Скрыто' }], 0, from, to)!
  expect(result.items.map((item) => item.title)).toEqual(['Цель'])
})
it('отличает отсутствие оценки от нуля и не переносит старую оценку в новый период', () => {
  const result = progressReport(
    [{ ...goal, updates: [observation, review(1, stamp(9), 2)] }],
    0,
    from,
    to,
  )!
  expect(result).toMatchObject({ assessed: 0, completed: 0, steps: 0, observations: 1 })
  expect(result.items[0].completed).toBeNull()
})
it('учитывает запоздалую запись и исключает неактивные или ещё не созданные цели', () => {
  const old = { ...goal, end: '2026-02-08' }
  const result = progressReport(
    [old, { ...old, id: 2, updates: [] }, { ...goal, id: 3, created: stamp(13) }],
    0,
    from,
    to,
  )!
  expect(result.items.map((item) => item.id)).toEqual([1])
})
it('при совпадении времени отдаёт приоритет более поздней записи', () => {
  const updates = [review(3, stamp(11), 2), review(4, stamp(11), 1)]
  expect(progressReport([{ ...goal, updates }], 0, from, to)?.completed).toBe(1)
})
it('отклоняет неполные, обратные и невозможные даты', () => {
  expect(progressReport([], 0, to, from)).toBeNull()
  expect(progressReport([], 0, '', to)).toBeNull()
  expect(progressReport([], 0, from, '2026-02-29')).toBeNull()
})

it('МР-2. Сохраняет старый отчёт и не присваивает новой программе старую оценку', () => {
  const original = {
    version: 1,
    title: 'Фрукты',
    effective: stamp(1),
    steps: ['А', 'Б'],
    start: goal.start,
    end: goal.end,
  }
  const current: RouteGoal = {
    ...goal,
    title: 'Овощи',
    version: 2,
    effective: stamp(12),
    steps: ['В'],
    versions: [original],
    updates: [observation, { ...review(1, stamp(10), 2), version: 1, total: 2 }],
  }
  const before = progressReport([current], 0, from, '2026-02-11')!
  expect(before.items[0]).toMatchObject({ title: 'Фрукты', version: 1, completed: 2, total: 2 })
  const after = progressReport([current], 0, from, to)!
  expect(after).toMatchObject({ assessed: 0, completed: 0, steps: 0, observations: 1, reviews: 1 })
  expect(after.items[0].history[1]).toMatchObject({ completed: 2, total: 2 })
  const extended = progressReport([{ ...current, steps: original.steps }], 0, from, to)!
  expect(extended).toMatchObject({ assessed: 1, completed: 2, steps: 2 })
  const reordered = progressReport([{ ...current, steps: ['Б', 'А'] }], 0, from, to)!
  expect(reordered.assessed).toBe(0)
})
