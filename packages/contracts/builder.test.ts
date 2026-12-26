import { describe, it, expect } from 'vitest'
import { type Draft, nextScene, validDraft, rearrange } from './builder'
const single = { question: 'Выбери', options: ['лево', 'право'], correct: 1, hint: '' }
describe('Парные карточки и медиа', () => {
  const drag = { ...single, correct: 0, mode: 'drag', targets: ['А', 'Б'] }
  const valid = (patch: Record<string, unknown>) =>
    validDraft({ title: 'Пары', scenes: [{ ...drag, ...patch }] })
  it('проверяет уникальность обеих сторон и количество пар', () => {
    expect(valid({})).toBe(true)
    expect(
      valid({ options: ['один', 'два', 'три', 'четыре'], targets: ['а', 'б', 'в', 'г'] }),
    ).toBe(true)
    for (const targets of [
      null,
      undefined,
      ['А'],
      ['А', 'Б', 'В'],
      ['', 'б'],
      ['еж', 'ЁЖ '],
      ['а'.repeat(51), 'Б'],
      ['а', 1],
    ])
      expect(valid({ targets })).toBe(false)
    expect(valid({ correct: 1 })).toBe(false)
    expect(valid({ answers: [0, 1] })).toBe(false)
    expect(valid({ mode: 'order' })).toBe(false)
  })
  it('требует описание фотографии и проверяет границы размера', () => {
    expect(
      valid({ photo: 'A'.repeat(400000), alt: 'Я'.repeat(100), pcm: 'A'.repeat(640000) }),
    ).toBe(true)
    expect(valid({ photo: 'AQ==' })).toBe(false)
    expect(valid({ alt: 'Рисунок' })).toBe(false)
    for (const alt of ['', '   ', 'Я'.repeat(101), null])
      expect(valid({ photo: 'AQ==', alt })).toBe(false)
    expect(valid({ photo: 'A'.repeat(400004), alt: 'Фото' })).toBe(false)
    expect(valid({ pcm: 'A'.repeat(640004) })).toBe(false)
  })
  it('проверяет алфавит, выравнивание и неиспользованные биты base64', () => {
    for (const pcm of ['AQ==', 'AAE=', '////', '+/8=', '/w==']) expect(valid({ pcm })).toBe(true)
    for (const pcm of [
      null,
      12,
      '',
      '\nAAA',
      'AA==AAAA',
      'AAA',
      'AQ',
      'AZ==',
      'AAF=',
      'AAAA====',
      '====',
      'AA__',
    ])
      expect(valid({ pcm })).toBe(false)
  })
})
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
