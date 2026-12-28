import { describe, expect, it } from 'vitest'
import { worlds } from '../../content/lessons/library'
import {
  completeGame,
  guideSteps,
  menu,
  move,
  nextChoices,
  packs,
  shortRoutes,
  phrases,
  position,
} from '../../content/lessons/shortGames'
import { existsSync } from 'node:fs'
import { toys } from '../contracts/scenery'
import { guideIds } from '../character-system/guideData'
import { pose } from '../character-system/puppet'
it('12 комплектов, 96 разных заданий и все иллюстрации', () => {
  expect(Object.keys(packs).sort()).toEqual(Object.keys(worlds).sort())
  const games = Object.values(packs).flatMap((p) => p.games)
  expect(games).toHaveLength(96)
  expect(new Set(games.map((g) => JSON.stringify(g))).size).toBe(96)
  for (const id of Object.keys(toys)) expect(existsSync('art/paper/toys/' + id + '.webp'), id).toBe(true)
  for (const pack of Object.values(packs)) {
    expect(pack.games).toHaveLength(8)
    expect(guideIds).toContain(pack.hero)
    for (const g of pack.games) {
      for (const key of [...g.cue, ...g.options]) {
        if (key.includes(' ') && !['на прогулку'].includes(key)) expect(phrases.has(key), key).toBe(true)
        if (/^[a-z]/.test(key))
          expect([...Object.keys(toys), 'star', 'daisy', 'tulip', 'heart']).toContain(key)
      }
    }
  }
})
it('Три разных доступных шага и своя иллюстрация у каждого мира', () => {
  expect(Object.keys(shortRoutes).sort()).toEqual(Object.keys(worlds).sort())
  for (const key of Object.keys(shortRoutes) as (keyof typeof shortRoutes)[]) {
    const order = shortRoutes[key]
    expect(new Set(order).size).toBe(3)
    expect(order).toHaveLength(3)
    expect(existsSync('art/paper/islets/' + key + '.webp'), key).toBe(true)
    for (const i of order) expect(packs[key].games[i], key).toBeDefined()
  }
})
for (const pack of Object.values(packs))
  describe(pack.name, () => {
    it.each([true, false])('подсказка всегда приводит к доступному ответу, два варианта %s', (easy) => {
      for (const [i, g] of pack.games.entries()) {
        const picks: string[] = []
        for (let n = 0; n < 10 && !completeGame(g, picks); n++) {
          const choices = menu(g, i, easy, picks)
          const playable = guideSteps(g, picks).filter((x) => choices.includes(x))
          expect(playable.length, g.prompt).toBeGreaterThan(0)
          if (g.kind === 'choice' || g.kind === 'make') {
            expect(nextChoices(g, picks)).toEqual(g.options)
            expect(choices.slice().sort()).toEqual(g.options.slice().sort())
          } else if (easy && g.kind !== 'path') expect(choices.length).toBeLessThanOrEqual(2)
          picks.push(playable.at(-1)!)
        }
        expect(completeGame(g, picks), g.prompt).toBe(true)
        expect(nextChoices(g, picks)).toEqual([])
        if (g.kind === 'path') expect(position(g, picks)).toBe(Number(g.cue[1]))
      }
    })
  })
it('каждый доступный ход остаётся в поле и не ведёт в камень, есть путь после обхода', () => {
  for (const g of packs.sea.games)
    for (let cell = 0; cell < 9; cell++) {
      if (cell === Number(g.cue[2]) || cell === Number(g.cue[1])) continue
      const from = { ...g, cue: [String(cell), ...g.cue.slice(1)] }
      for (const d of nextChoices(from, [])) {
        const to = move(cell, d)
        expect(to).not.toBe(Number(g.cue[2]))
        expect(
          Math.abs((to % 3) - (cell % 3)) + Math.abs(Math.floor(to / 3) - Math.floor(cell / 3)),
        ).toBe(1)
      }
      const steps: string[] = []
      while (!completeGame(from, steps) && steps.length < 9) steps.push(guideSteps(from, steps)[0])
      expect(completeGame(from, steps)).toBe(true)
    }
})
it.each(guideIds)('Рисованный герой %s машет лапой, моргает и возвращается в исходную позу', (id) => {
  const rest = pose(id, 'idle', 0, 0, true)
  expect(pose(id, 'wave', 0.6, 0, true).right).toBeGreaterThan(rest.right + 1)
  expect(pose(id, 'blink', 1, 0, true).wink).toBeCloseTo(1)
  expect(pose(id, 'wave', 2, 0, true).right).toBeCloseTo(rest.right)
  expect(pose(id, 'jump', 0.92, 0, true).lift).toBeGreaterThan(20)
  expect(pose(id, 'jump', 2, 0, true).lift).toBe(0)
  expect(pose(id, 'talk', 0.6, 0, true).mouth).toBeGreaterThan(0)
})
