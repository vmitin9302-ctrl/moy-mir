import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { qualityLevel, loadPreferences, preferencesStorageKey, savePreferences } from './preferences'

import { visuals } from '../contracts/learning'
const initial = {
  ...visuals,
  boardLeft: false,
  board: false,
  theme: 'normal' as const,
  narrate: false,
  voice: '',
  volume: 0.7,
  secondVoice: '',
  quiet: false,
  large: false,
  simple: false,
  rate: 0.9,
}
const adapted = {
  quality: 'medium' as const,
  effects: false,
  gentle: true,
  still: true,
  magnify: true,
  flat: true,
  boardLeft: true,
  board: true,
  theme: 'contrast' as const,
  narrate: true,
  voice: 'local',
  volume: 0.4,
  secondVoice: 'two',
  quiet: true,
  large: true,
  simple: true,
  rate: 0.65,
}
const child = preferencesStorageKey(true, 'child-1')

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

it('восстанавливает настройки отдельно для каждого ребёнка, класса и тренировки', () => {
  const sibling = preferencesStorageKey(true, 'child-2')
  const school = preferencesStorageKey(false, 'board')
  const practice = preferencesStorageKey(true, 'practice')
  expect(savePreferences(child, adapted)).toBe(true)
  expect(loadPreferences(sibling)).toEqual(initial)
  expect(loadPreferences(school)).toEqual(initial)
  expect(loadPreferences(practice)).toEqual(initial)
  expect(loadPreferences(preferencesStorageKey(false, 'child-1'))).toEqual(initial)
  savePreferences(practice, { ...initial, rate: 1.1 })
  savePreferences(sibling, { ...initial, simple: true })
  savePreferences(school, { ...initial, large: true })
  expect(loadPreferences(child)).toEqual(adapted)
  expect(loadPreferences(practice)).toEqual({ ...initial, rate: 1.1 })
  expect(loadPreferences(sibling)).toEqual({ ...initial, simple: true })
  expect(loadPreferences(school)).toEqual({ ...initial, large: true })
})

it('игнорирует повреждённые записи и недопустимые значения', () => {
  localStorage.setItem(child, '{')
  expect(loadPreferences(child)).toEqual(initial)
  localStorage.setItem(child, '{"rate":12,"quiet":true,"large":"false","simple":1}')
  expect(loadPreferences(child)).toEqual({ ...initial, quiet: true })
})

it('работает без доступа к локальному хранилищу', () => {
  vi.stubGlobal('localStorage', undefined)
  expect(loadPreferences(child)).toEqual(initial)
  expect(savePreferences(child, adapted)).toBe(false)
  expect(loadPreferences(child)).toEqual(adapted)
})

it('выбирает уровень по возможностям устройства и сохраняет приоритет статичных рисунков без WebGL', () => {
  vi.stubGlobal('WebGL2RenderingContext', undefined)
  vi.stubGlobal('navigator', undefined)
  expect(qualityLevel(initial)).toBe('minimal')
  vi.stubGlobal('navigator', { hardwareConcurrency: 2, deviceMemory: 2 })
  expect(qualityLevel(initial)).toBe('low')
  vi.stubGlobal('navigator', { hardwareConcurrency: 8, deviceMemory: 8 })
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  expect(qualityLevel(initial)).toBe('medium')
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  expect(qualityLevel(initial)).toBe('high')
  expect(qualityLevel({ ...initial, quality: 'low' })).toBe('low')
  expect(qualityLevel({ ...initial, quality: 'high', flat: true })).toBe('minimal')
})
