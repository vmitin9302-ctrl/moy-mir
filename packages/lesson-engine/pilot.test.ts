import { describe, expect, it } from 'vitest'
import { library, classic, subjects, heroes, worlds } from '../../content/lessons/library'
import { stories } from '../../content/lessons/stories'
import { fresh, tap, restore, arrangement, position, complete, program, possible } from './pilot'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const drafts = library.filter((l) => l.draft)
it('сохраняет первые 13 маршрутов и распределяет 100 самостоятельных уроков по направлениям', () => {
  expect(library).toHaveLength(100)
  expect(classic).toHaveLength(13)
  expect(library.slice(0, 13)).toEqual(classic)
  expect(new Set(library.map((l) => l.id)).size).toBe(100)
  expect(new Set(library.map((l) => l.title)).size).toBe(100)
  expect(
    Object.values(subjects).map((subject) => library.filter((l) => l.subject === subject).length),
  ).toEqual([12, 12, 10, 10, 10, 8, 8, 8, 8, 6, 4, 4])
  expect(Object.keys(stories).sort()).toEqual(drafts.map((l) => l.id).sort())
  expect(new Set(drafts.map((l) => l.hero))).toEqual(new Set(Object.keys(heroes)))
  expect(new Set(drafts.map((l) => l.worldId))).toEqual(new Set(Object.keys(worlds)))
  expect(new Set(drafts.map((l) => l.description)).size).toBe(87)
  expect(new Set(drafts.map((l) => JSON.stringify(stories[l.id]))).size).toBe(87)
})
for (const l of drafts)
  describe(l.title, () => {
    const story = stories[l.id]
    it('есть цель, предмет, объяснение, подсказки, выбор и действие в каждой сцене', () => {
      expect(l.description.length).toBeGreaterThan(25)
      expect(existsSync(resolve('art/workshop/web/' + l.object + '.web.glb'))).toBe(true)
      expect(story).toHaveLength(4)
      expect(story[0].answers.length).toBeGreaterThan(0)
      expect(story[0].tiles.some((t) => !possible(story[0], fresh()).includes(t))).toBe(true)
      expect(story.slice(0, 3).some((s) => s.kind !== 'pick')).toBe(true)
      for (const s of story) {
        expect(s.slots).toBeGreaterThan(0)
        expect(s.tiles.length).toBeGreaterThan(1)
        expect(s.tiles.every((t) => !!t.trim())).toBe(true)
        expect(s.cue.length).toBeGreaterThan(0)
        expect(s.task.length).toBeGreaterThan(8)
        expect(s.hint.length).toBeGreaterThan(8)
        if (s.kind === 'match') expect(s.cue).toHaveLength(s.slots)
        if (s.kind === 'set') expect(new Set(s.answers).size).toBe(s.slots)
        if (s.pages) expect(s.pages).toHaveLength(s.slots)
      }
    })
    for (const home of [false, true])
      it(home ? 'домашнее задание' : 'класс', () => {
        const route = program(story, home)
        expect(route).toHaveLength(home ? 3 : 4)
        for (const level of ['guided', 'normal', 'challenge'] as const) {
          for (const [index, s] of route.entries()) {
            let p = fresh(index)
            expect(complete(s, p)).toBe(false)
            expect(restore(route, '{')).toEqual(fresh())
            expect(restore(route, JSON.stringify(fresh(route.length)))).toEqual(fresh())
            expect(restore(route, JSON.stringify({ ...p, picks: ['нет ответа'] }))).toEqual(fresh())
            if (s.kind === 'recall') {
              expect(tap(s, p, s.answers[0])).toBe(p)
              p = { ...p, hidden: true }
            }
            for (let k = 0; k < s.slots; k++) {
              const choices = arrangement(s, p, level, index)
              const accepted = possible(s, p)
              const correct =
                s.kind === 'set' ? s.answers[s.slots - 1 - k] : (s.answers[k] ?? accepted.at(-1)!)
              expect(choices).toContain(correct)
              for (const c of choices) {
                if (!accepted.includes(c)) expect(tap(s, p, c)).toBe(p)
                else expect(tap(s, p, c)).not.toBe(p)
              }
              const prev = p
              p = tap(s, p, correct)
              expect(p.picks.length).toBe(k + 1)
              expect(restore(route, JSON.stringify(p))).toEqual(p)
              expect(complete(s, p)).toBe(k === s.slots - 1)
              if (s.kind === 'grid') {
                const cell = position(s, p)
                expect(cell).toBeGreaterThanOrEqual(0)
                expect(cell).toBeLessThan(9)
                const from = position(s, prev)
                expect(
                  Math.abs((from % 3) - (cell % 3)) +
                    Math.abs(Math.floor(from / 3) - Math.floor(cell / 3)),
                ).toBe(1)
                if (complete(s, p)) expect(cell).toBe(Number(s.cue[1]))
              }
            }
            expect(tap(s, p, s.tiles[0])).toBe(p)
            expect(fresh(index).picks).toEqual([])
          }
        }
      })
  })

it('сохраняет частичный ответ, когда ребёнок вернулся к образцу', () => {
  const route = stories.echo
  const state = tap(route[0], { ...fresh(), hidden: true }, '▲')
  const peek = { ...state, hidden: false }
  expect(restore(route, JSON.stringify(peek))).toEqual(peek)
  expect(complete(route[0], tap(route[0], { ...peek, hidden: true }, '●'))).toBe(true)
})
it('не подсказывает данные ребёнка и оставляет решения о чувствах добровольными', () => {
  for (const l of drafts.filter((l) => l.subject === subjects.safety)) {
    const steps = stories[l.id]
    expect(JSON.stringify(steps)).not.toMatch(/введи|напиши свой|укажи свой|\d{6}/iu)
  }
  for (const l of drafts.filter((l) => l.subject === subjects.emotion)) {
    const route = program(stories[l.id], true)
    expect(route.some((s) => s.kind === 'open')).toBe(true)
  }
})
