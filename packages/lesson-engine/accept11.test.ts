import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { it } from 'vitest'
import { coaching } from '../../content/lessons/coaching'
import { harvest } from '../../content/lessons/harvest'
import { heroes, library, worlds } from '../../content/lessons/library'
import { stories } from '../../content/lessons/stories'
import * as journey from './adventure'
import * as farm from './engine'
import * as pilot from './pilot'

type Path = { scenes: number[]; tasks: number; actions: number }
type RecordCard = {
  id: string
  school: Path
  home: Path
  scenes: { actions: number; task: string; hint: string; options: string[] }[]
  [key: string]: unknown
}

const cards: RecordCard[] = JSON.parse(readFileSync('docs/review11/course/registry.json', 'utf8'))

// Try every visible control at each reachable response history. This deliberately
// uses neither the answer key nor a single preferred route through open activities.
function walk<T>(
  name: string,
  initial: T,
  steps: number,
  replay: (save: string) => T,
  finished: (state: T) => boolean,
  moves: (state: T) => T[],
) {
  function visit(state: T, depth: number) {
    assert.deepEqual(replay(JSON.stringify(state)), state, name)
    assert.equal(finished(state), depth === steps, name)
    const next = moves(state).filter((item) => item !== state)
    if (depth === steps) return assert.equal(next.length, 0, name)
    assert.ok(next.length, name)
    for (const item of next) visit(item, depth + 1)
  }
  visit(initial, 0)
}

it('Карточки 100 уроков соответствуют каталогу, обеим программам и их числу действий', () => {
  assert.equal(cards.length, 100)
  assert.deepEqual(
    cards.map((c) => c.id),
    library.map((l) => l.id),
  )
  for (const [i, item] of library.entries()) {
    const card = cards[i],
      lesson = coaching[item.id]
    for (const [key, value] of Object.entries({
      title: item.title,
      subject: item.subject,
      character: heroes[item.hero],
      environment: worlds[item.worldId],
      draft: item.draft,
      rule: lesson.rule,
      example: lesson.example,
      recap: lesson.recap,
      transfer: lesson.home,
    }))
      assert.equal(card[key], value, item.id + ' ' + key)
    for (const path of [card.school, card.home]) {
      const steps = path.scenes.map((n) => card.scenes[n - 1].actions)
      assert.equal(
        steps.reduce((a, b) => a + b, 0),
        path.actions,
        item.id,
      )
      assert.equal(steps.filter(Boolean).length, path.tasks, item.id)
    }
  }
})

for (const mode of ['school', 'home'] as const)
  it('Любой принятый ход допускает восстановление и завершение урока · ' + mode, () => {
    const home = mode === 'home'
    for (const card of cards) {
      const { id } = card
      const path = card[mode]
      const steps = (index: number) => card.scenes[path.scenes[index] - 1].actions
      const label = (i: number) => id + ' ' + mode + ' ' + (i + 1)
      if (id === harvest.id) {
        const route = farm.course(harvest, home)
        assert.deepEqual(
          route.map((s) => s.id),
          path.scenes,
        )
        for (const [i, scene] of route.entries()) {
          const choices = scene.kind === 'sort' ? scene.groups : 'items' in scene ? scene.items : []
          walk(
            label(i),
            farm.start(i),
            steps(i),
            (raw) => farm.restore(route, raw),
            (p) => farm.complete(scene, p.picked),
            (p) => choices.map((_, j) => farm.answer(scene, p, j)),
          )
        }
      } else if (stories[id]) {
        const route = pilot.program(stories[id], home)
        assert.equal(route.length, path.scenes.length, id)
        for (const [i, s] of route.entries()) {
          const info = card.scenes[path.scenes[i] - 1]
          assert.equal(info.task, s.task, label(i))
          assert.equal(info.hint, s.hint, label(i))
          assert.deepEqual(info.options, s.tiles, label(i))
          for (const level of ['guided', 'normal', 'challenge'] as const) {
            const initial = { ...pilot.fresh(i), hidden: s.kind === 'recall' }
            walk(
              label(i) + ' ' + level,
              initial,
              steps(i),
              (raw) => pilot.restore(route, raw),
              (p) => pilot.complete(s, p),
              (p) => pilot.arrangement(s, p, level, 1).map((t) => pilot.tap(s, p, t)),
            )
          }
        }
      } else {
        const route = journey.adventure(id, home)?.scenes
        assert.ok(route, id)
        assert.equal(route.length, path.scenes.length, id)
        for (const [i, s] of route.entries())
          walk(
            label(i),
            journey.initial(i),
            steps(i),
            (raw) => journey.resume(route, raw),
            (p) => journey.solved(s, p),
            (p) => s.options.map((o) => journey.choose(s, p, o)),
          )
      }
    }
  })
