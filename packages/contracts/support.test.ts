import { expect, it } from 'vitest'
import { domains, exercises } from './specialist'
import { dictionary, vocabulary, validSets, findCards, byId } from './communication'

it('250 самостоятельных методик имеют цель, материал, уровни помощи и домашнюю практику', () => {
  const items = Array.from(exercises.values()).map((v) => v.item)
  expect(items).toHaveLength(250)
  expect(new Set(items.map((v) => v.domain))).toEqual(new Set(Object.keys(domains)))
  for (const key of ['goal', 'name', 'focus', 'family'] as const)
    expect(new Set(items.map((i) => i[key])).size).toBe(250)
  for (const item of items) {
    expect(item.name.length + item.goal.length + 3).toBeLessThanOrEqual(200)
    for (const key of [
      'goal',
      'materials',
      'focus',
      'easy',
      'stretch',
      'record',
      'hint',
      'family',
    ] as const)
      expect(item[key].trim().length).toBeGreaterThan(3)
    expect(item.easy).not.toEqual(item.stretch)
  }
})
it('200 разных фраз, 16 тем и ограниченные наборы стандартных идентификаторов', () => {
  expect(dictionary).toHaveLength(16)
  expect(byId.size).toBe(200)
  expect(new Set(vocabulary.map((c) => c.text)).size).toBe(200)
  for (const topic of dictionary) expect(topic.cards.length).toBeGreaterThanOrEqual(12)
  expect(findCards('drink', ' ТЕПЛОЕ ')).toHaveLength(1)
  expect(validSets([['home-1'], [], ['drink-1']])).toBe(true)
  for (const groups of [
    [[], []],
    [['photo'], [], []],
    [['help-1', 'help-1'], [], []],
    [vocabulary.slice(0, 25).map((c) => c.id), [], []],
  ])
    expect(validSets(groups)).toBe(false)
})
