import { describe, it, expect } from 'vitest'
import { type Draft, nextScene, validDraft, rearrange } from './builder'
const single = { question: 'Выбери', options: ['лево', 'право'], correct: 1, hint: '' }
const multi = {
  question: 'Что растёт?',
  options: ['лес', 'луг', 'дом'],
  correct: 0,
  hint: '',
  mode: 'multiple' as const,
  answers: [0, 1],
  next: 2,
  support: 1,
}
const draft: Draft = { title: 'Поля', scenes: [multi, single, single] }
describe('Уроки учителя', () => {
  it('читает прежние форматы без развилок', () => {
    const scenes = [single, { ...single, mode: 'order' as const }]
    expect(validDraft({ title: 'Урок', scenes })).toBe(true)
    expect(nextScene(scenes, 0, true)).toBe(1)
    expect(nextScene(scenes, 1, false)).toBe(2)
    expect(validDraft({ ...draft, scenes: [{ ...single, answers: [1] }] })).toBe(false)
  })
  it('поддерживает самостоятельный путь и путь с помощью', () => {
    expect(validDraft(draft)).toBe(true)
    expect(nextScene(draft.scenes, 0, false)).toBe(2)
    expect(nextScene(draft.scenes, 0, true)).toBe(1)
    const scenes = [{ ...multi, next: 3, support: undefined }, single, single]
    expect(validDraft({ ...draft, scenes })).toBe(true)
    expect(nextScene(scenes, 0, true)).toBe(3)
  })
  it('отклоняет циклы, выход за границы и недопустимые индексы', () => {
    for (const target of [0, 1, 4, 1.5, null, '2', -1, Infinity]) {
      for (const key of ['next', 'support']) {
        expect(
          validDraft({ ...draft, scenes: [single, { ...single, [key]: target }, single] }),
        ).toBe(false)
      }
    }
    expect(nextScene([{ ...single, next: 0 }], 0, false)).toBe(1)
  })
  it('проверяет каждый правильный ответ', () => {
    for (const answers of [
      undefined,
      [],
      [0],
      [0, 1, 2],
      [0, 0],
      [0, 3],
      [0, -1],
      [0, null],
      [1, 0],
      [0, 1.5],
      [0, '2'],
    ]) {
      expect(validDraft({ ...draft, scenes: [{ ...multi, answers }, single, single] })).toBe(false)
    }
  })
  it('при редактировании сохраняет связи, сбрасывает ссылки на удалённые и предыдущие сцены', () => {
    const shifted = rearrange(draft.scenes, [0, 2, 1])
    expect(shifted.reset).toBe(false)
    expect(shifted.scenes[0]).toMatchObject({ support: 2, next: 1 })
    const removed = rearrange(draft.scenes, [0, 2])
    expect(removed.reset).toBe(true)
    expect(removed.scenes[0].support).toBeUndefined()
    expect(removed.scenes[0].next).toBe(1)
    const backwards = rearrange(draft.scenes, [1, 0, 2])
    expect(backwards.reset).toBe(true)
    expect(backwards.scenes[1].support).toBeUndefined()
    const appended = rearrange([{ ...single, next: 1 }], [0], multi)
    expect(appended.scenes[0].next).toBe(2)
    expect(appended.scenes[1].next).toBeUndefined()
    for (const result of [shifted, removed, backwards, appended])
      expect(validDraft({ ...draft, scenes: result.scenes })).toBe(true)
  })
})
