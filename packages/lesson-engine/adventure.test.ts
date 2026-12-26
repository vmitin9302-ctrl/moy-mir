import { describe, expect, it } from 'vitest'
import { classic, library } from '../../content/lessons/library'
import { adventure, choose, initial, resume, solved } from './adventure'

it('оставляет ферму первой и не запускает неизвестный урок', () => {
  expect(library[0].id).toBe('harvest')
  expect(new Set(library.map((l) => l.id)).size).toBe(library.length)
  expect(adventure('unknown', false)).toBeNull()
})
for (const lesson of classic.slice(1)) {
  describe(lesson.title, () => {
    const school = adventure(lesson.id, false)!
    const home = adventure(lesson.id, true)!
    it('поддерживает сокращённый домашний маршрут', () => {
      expect(home.scenes.length).toBeGreaterThanOrEqual(3)
      expect(home.scenes.length).toBeLessThan(school.scenes.length)
      expect(home.scenes.every((s) => school.scenes.includes(s))).toBe(true)
    })
    it('позволяет завершить каждую сцену касаниями, не сбрасывая шаги при ошибке', () => {
      for (const [index, scene] of school.scenes.entries()) {
        expect(new Set(scene.options).size).toBe(3)
        expect(scene.hint).toBeTruthy()
        let p = initial(index)
        if (scene.openChoice) {
          for (const option of scene.options) {
            const answered = choose(scene, p, option)
            expect(solved(scene, answered)).toBe(true)
            expect(resume(school.scenes, JSON.stringify(answered))).toEqual(answered)
          }
          expect(choose(scene, p, 'five')).toBe(p)
          continue
        }
        for (const item of scene.solution) {
          expect(solved(scene, p)).toBe(false)
          expect(choose(scene, p, scene.options.find((o) => o !== item)!)).toBe(p)
          p = choose(scene, p, item)
          expect(resume(school.scenes, JSON.stringify(p))).toEqual(p)
        }
        expect(solved(scene, p)).toBe(true)
        expect(choose(scene, p, scene.options[0])).toBe(p)
      }
    })
    it('восстанавливает только корректные действия в пределах маршрута', () => {
      expect(resume(home.scenes, '{')).toEqual(initial())
      expect(resume(home.scenes, JSON.stringify(initial(home.scenes.length)))).toEqual(initial())
      expect(resume(home.scenes, '{"index":0,"answers":["bad"]}')).toEqual(initial())
    })
  })
}
it('соблюдает закономерности и соответствие животных их домам', () => {
  const shapes = adventure('shapes', false)!
  for (const scene of shapes.scenes) {
    if (scene.pattern) expect(scene.pattern).toEqual([...scene.solution, ...scene.solution])
    if (scene.part) expect(scene.solution).toEqual([scene.part])
  }
  for (const scene of adventure('habitats', false)!.scenes) {
    expect(
      scene.animals!.map((a) => (a === 'bird' ? 'nest' : a === 'fish' ? 'pond' : 'hollow')),
    ).toEqual(scene.solution)
  }
})

import { symbols } from '../../content/lessons/adventures'
it('правильные буквы и цифры совпадают с первым звуком и количеством игрушек', () => {
  for (const id of ['letters', 'counting']) {
    for (const s of adventure(id, false)!.scenes) {
      expect(
        s.prompt!.map((p) => ('word' in p ? p.word[0] : 'amount' in p ? String(p.amount) : '')),
      ).toEqual(s.solution.map((v) => symbols[v].slice(-1)))
    }
  }
})
it('не принимает имена унаследованных свойств как идентификаторы уроков', () => {
  expect(adventure('constructor', true)).toBeNull()
})

it('принимает все способы поддержать робота без единственной правильной реплики', () => {
  const scene = adventure('emotions', true)!.scenes.find((s) => s.openChoice)!
  expect(scene.solution).toEqual([])
  expect(scene.options).toEqual(['friend', 'nearby', 'rest'])
  expect(solved(scene, initial())).toBe(false)
})

it('показывает подсказку для каждого шага истории, в правильном порядке', () => {
  for (const id of ['emotions', 'routine']) {
    for (const scene of adventure(id, false)!.scenes) {
      const cards = scene.prompt!
      expect(cards).toHaveLength(scene.openChoice ? 1 : scene.solution.length)
      expect(cards.every((card) => 'cue' in card && card.cue.trim())).toBe(true)
      if (cards.length > 1)
        expect(cards.map((card) => 'image' in card && card.image)).toEqual(scene.solution)
    }
  }
})

it('следы соответствуют задаче по размеру, количеству и направлению сравнения', () => {
  const scenes = adventure('compare', false)!.scenes
  expect(scenes.map((s) => s.solution)).toEqual([
    ['left'],
    ['right'],
    ['right'],
    ['sameCount'],
    ['left', 'right', 'sameCount'],
  ])
  for (const scene of scenes) {
    scene.prompt!.forEach((card, i) => {
      if (!('compare' in card)) throw Error('Ожидалась карточка сравнения')
      const sign = (card.left - card.right) * (card.seek === 'more' ? 1 : -1)
      const expected = sign === 0 ? 'sameCount' : sign > 0 ? 'left' : 'right'
      expect(scene.solution[i]).toBe(expected)
    })
  }
})
it('путь на остров собирается по подсказкам, включая возвращение к сохранённому шагу', () => {
  const scenes = adventure('travel', false)!.scenes
  const last = scenes.at(-1)!
  expect(last.prompt?.map((p) => 'road' in p && p.road)).toEqual(['street', 'rails', 'sea'])
  const p = choose(last, initial(scenes.length - 1), 'bus')
  expect(resume(scenes, JSON.stringify(p))).toEqual(p)
  expect(choose(last, p, 'ship')).toBe(p)
  expect(solved(last, choose(last, choose(last, p, 'train'), 'ship'))).toBe(true)
})

import { goods } from '../../content/lessons/adventures'
it('цены на всех карточках магазина совпадают с суммой игровых монет', () => {
  const totals = new Set<number>()
  for (const scene of adventure('market', false)!.scenes) {
    scene.prompt!.forEach((card, i) => {
      if (!('buy' in card)) throw Error('Нет товаров')
      const sum = card.buy.reduce((n, product) => n + goods[product].price, 0)
      totals.add(sum)
      expect(scene.solution[i]).toBe('price' + sum)
    })
  }
  expect([...totals].sort()).toEqual([2, 3, 4, 5])
})
it('показывает все сезоны в домашнем уроке, в классе задаёт порядок после зимы', () => {
  const home = adventure('seasons', true)!.scenes
  expect(home.flatMap((s) => s.solution)).toEqual(['winter', 'spring', 'summer', 'autumn'])
  const calendar = adventure('seasons', false)!.scenes.at(-1)!
  expect(calendar.prompt!.map((card) => 'season' in card && card.season)).toEqual([
    'winter',
    'spring',
    'summer',
  ])
  expect(calendar.solution).toEqual(['spring', 'summer', 'autumn'])
})

import { mixtures } from '../../content/lessons/adventures'
it('смешивает заданные пары красок и даёт все четыре оттенка дома', () => {
  const colors = adventure('palette', true)!.scenes.flatMap((s) => s.solution)
  expect(colors).toEqual(['orange', 'green', 'violet', 'pink'])
  expect(mixtures).toEqual({
    orange: ['red', 'yellow'],
    green: ['yellow', 'blue'],
    violet: ['blue', 'red'],
    pink: ['white', 'red'],
  })
  const last = adventure('palette', false)!.scenes.at(-1)!
  expect(last.solution).toEqual(['green', 'violet', 'orange'])
})
it('проверяет соответствие всех положений рыбки вариантам ответа и продолжает прятки', () => {
  const scenes = adventure('reef', false)!.scenes
  for (const scene of scenes) {
    expect(scene.prompt!.map((card) => 'position' in card && card.position)).toEqual(scene.solution)
  }
  const last = scenes.at(-1)!
  const progress = choose(last, initial(scenes.length - 1), 'below')
  const restored = resume(scenes, JSON.stringify(progress))
  expect(choose(last, restored, 'inside')).toBe(restored)
  expect(solved(last, choose(last, choose(last, restored, 'above'), 'inside'))).toBe(true)
})
