import { expect, it } from 'vitest'
import { harvest } from '../../content/lessons/harvest'
import { answer, course, complete, start, restore } from './engine'

const school = course(harvest, false)
it('выделяет короткий домашний маршрут', () => {
  expect(school.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  expect(course(harvest, true).map((s) => s.id)).toEqual([1, 2, 3, 5, 7, 8])
})
it('отвергает некорректный маршрут и недостижимые ответы', () => {
  expect(() => course({ ...harvest, home: [1, 17, 8] }, true)).toThrow()
  expect(() =>
    course(
      {
        ...harvest,
        scenes: [school[0], { ...school[1], kind: 'choose', items: ['red'], answer: 'pear' }, school[7]],
      },
      false,
    ),
  ).toThrow()
})
it('не считает яблоко дважды, восстанавливает ход, игнорирует повреждённую запись', () => {
  const first = answer(school[2], start(2), 0)
  expect(answer(school[2], first, 0)).toBe(first)
  expect(restore(school, JSON.stringify(first))).toEqual(first)
  expect(restore(school, '{')).toEqual(start())
  expect(restore(school, '{"index":2,"picked":[0,0,"1",12]}')).toEqual(first)
})
it('проходит каждое задание и отбрасывает неверные ответы', () => {
  const solutions = [[], [1], [0, 2, 1], [0, 1, 0, 1], [0, 2], [], [0], []]
  for (const [i, s] of school.entries()) {
    let p = start(i)
    for (const step of solutions[i]) {
      expect(complete(s, p.picked)).toBe(false)
      expect(answer(s, p, 18)).toBe(p)
      p = answer(s, p, step)
    }
    expect(complete(s, p.picked)).toBe(true)
    expect(answer(s, p, 1)).toBe(p)
  }
})
it('не принимает цвет, группу или вторую часть пары наугад', () => {
  expect(answer(school[1], start(1), 2)).toEqual(start(1))
  expect(answer(school[3], start(3), 1)).toEqual(start(3))
  const one = answer(school[4], start(4), 0)
  expect(answer(school[4], one, 1)).toEqual(one)
})
