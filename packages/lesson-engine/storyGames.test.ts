import { expect, it } from 'vitest'
import { worlds } from '../../content/lessons/library'
import { cartoons } from '../../content/lessons/cartoons'
import {
  completeGame,
  decorations,
  guideSteps,
  guidedMove,
  menu,
  nextChoices,
  packs,
  phrases,
  storyRoutes,
} from '../../content/lessons/shortGames'
import { toys } from '../contracts/scenery'
import { clipsFor } from './voiceLibrary'

const stories = Object.values(storyRoutes)
const games = stories.flatMap(({ games }) => games)

it('Все мультики показывают доступные ходы своего задания и имеют встроенный голос', () => {
  expect(Object.keys(cartoons).sort()).toEqual(Object.keys(storyRoutes).sort())
  for (const key of Object.keys(cartoons) as (keyof typeof cartoons)[]) {
    const { step, game, script, moves } = cartoons[key]
    expect(game).toBe(storyRoutes[key].games[step - 1])
    expect(script).toHaveLength(moves.length + 2)
    for (const line of script) expect(clipsFor(line), line).not.toBeNull()
    for (const easy of [false, true]) {
      const picks: string[] = []
      for (const move of moves) {
        expect(completeGame(game, picks)).toBe(false)
        expect(menu(game, 0, easy, picks)).toContain(move)
        expect(nextChoices(game, picks)).toContain(move)
        picks.push(move)
      }
      expect(completeGame(game, picks)).toBe(true)
    }
  }
})

it.each([true, false])(
  'Подсказка ведёт по видимым карточкам и не выбирает за ребёнка, упрощение %s',
  (easy) => {
    let guided = 0
    for (const set of [...stories, ...Object.values(packs)]) {
      for (const [index, game] of set.games.entries()) {
        const picks: string[] = []
        const tip = () => guidedMove(game, picks, menu(game, index, easy, picks))
        if (game.kind === 'choice' || game.kind === 'make') {
          expect(tip()).toBeUndefined()
          continue
        }
        guided++
        for (let i = 0; i < 10 && !completeGame(game, picks); i++) {
          const move = tip()!
          expect(nextChoices(game, picks), game.prompt).toContain(move.value)
          expect(clipsFor(move.line), move.line).toBeTruthy()
          picks.push(move.value)
        }
        expect(completeGame(game, picks), game.prompt).toBe(true)
        expect(tip()).toBeUndefined()
      }
    }
    expect(guided).toBe(105)
  },
)

it('У каждого мира есть история, озвученные шаги и своя открытка', () => {
  expect(Object.keys(storyRoutes).sort()).toEqual(Object.keys(worlds).sort())
  expect(new Set(stories.map((s) => s.name)).size).toBe(12)
  const all = [...games, ...Object.values(packs).flatMap((p) => p.games)]
  expect(new Set(all.map((g) => JSON.stringify(g))).size).toBe(144)
  for (const story of stories) {
    expect(story.games).toHaveLength(4)
    expect(story.games[3]).toMatchObject({ kind: 'make', length: 3 })
  }
  for (const g of games) {
    for (const line of [g.prompt, g.hint]) expect(clipsFor(line), line).toBeTruthy()
    for (const key of [...g.cue, ...g.options]) {
      if (/^[a-z]/.test(key)) expect(Object.hasOwn(toys, key) || !!decorations[key], key).toBe(true)
      if (g.kind === 'choice' && g.options.includes(key)) expect(phrases.has(key), key).toBe(true)
    }
  }
})

it.each([false, true])('Все истории можно пройти с подсказкой, упрощение %s', (easy) => {
  for (const story of stories) {
    for (const [index, g] of story.games.entries()) {
      const picks: string[] = []
      while (!completeGame(g, picks) && picks.length < 10) {
        const shown = menu(g, index, easy, picks)
        const next = guideSteps(g, picks).find((v) => shown.includes(v))
        expect(nextChoices(g, picks), g.prompt).toContain(next)
        if (g.kind === 'find') expect(shown).toHaveLength(easy ? 2 : 5)
        if (g.kind === 'choice' || g.kind === 'make') expect(shown).toHaveLength(g.options.length)
        picks.push(next!)
      }
      expect(completeGame(g, picks), g.prompt).toBe(true)
      expect(nextChoices(g, picks)).toEqual([])
    }
  }
})

it('Пару можно начать с любой карточки, совпасть с самой собой она не может', () => {
  for (const g of games.filter((g) => g.kind === 'pairs')) {
    for (const first of g.options) {
      const next = nextChoices(g, [first])
      expect(next).toHaveLength(1)
      expect(next).not.toContain(first)
      expect(g.cue[Number(next[0])]).toBe(g.cue[Number(first)])
      const remaining = nextChoices(g, [first, ...next])
      expect(remaining).not.toContain(first)
      expect(remaining).not.toContain(next[0])
    }
  }
})
