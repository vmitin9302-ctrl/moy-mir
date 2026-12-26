import { describe, expect, it } from 'vitest'
import { actors, actions, position, toys, validObject, worlds, type Toy } from './scenery'
import { validDraft } from './builder'

describe('Постановка сцены педагогом', () => {
  const demo = { question: 'Выбери фрукт', correct: 0, hint: 'Ищем яблоко', options: ['Яблоко', 'Мяч'] }
  it('сохраняет старые уроки, проверяет каждого героя, действие и мир', () => {
    const example = { title: 'Фрукт', scenes: [demo] }
    expect(validDraft(example)).toBe(true)
    expect(Object.keys(actors)).toHaveLength(11)
    expect(Object.keys(worlds)).toHaveLength(12)
    for (const hero of Object.keys(actors))
      for (const world of Object.keys(worlds))
        for (const action of Object.keys(actions)) {
          expect(
            validDraft({
              ...example,
              world,
              hero,
              scenes: [{ ...demo, action, prop: position('apple') }],
            }),
          ).toBe(true)
        }
    expect(validDraft({ ...example, hero: 'constructor' })).toBe(false)
    expect(validDraft({ ...example, world: 'none' })).toBe(false)
    expect(validDraft({ ...example, scenes: [{ ...demo, action: 'run-anything' }] })).toBe(false)
  })
  it('удерживает 70 моделей внутри кадра и отклоняет неподдерживаемые значения', () => {
    expect(Object.keys(toys)).toHaveLength(70)
    for (const toy of Object.keys(toys) as Toy[])
      for (const size of [25, 40, 91, 120, 999]) {
        for (const x of [-300, 42, 220]) {
          const p = position(toy, x, 100 - x, size)
          expect(validObject(p)).toBe(true)
          expect(p.x).toBeGreaterThanOrEqual(p.size * 0.15)
          expect(p.y).toBeLessThanOrEqual(98 - p.size * 0.26)
        }
      }
    for (const bad of [
      { x: 0 },
      { y: 100 },
      { size: 122 },
      { x: 42.5 },
      { toy: '__proto__' },
      { src: 'unknown' },
    ]) {
      const prop = { ...position('apple'), ...bad }
      expect(validObject(prop)).toBe(false)
      expect(validDraft({ title: 'Фрукт', scenes: [{ ...demo, prop }] })).toBe(false)
    }
  })
})
