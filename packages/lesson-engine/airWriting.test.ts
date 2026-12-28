import { it, expect } from 'vitest'
import { airCue, copybooks, gardenCue, paperCue, watchCue } from '../../content/lessons/airWriting'
import { clipsFor } from './voiceLibrary'

it('прописи охватывают цифры, русский алфавит и озвучены для работы без сети', () => {
  expect(copybooks.map((b) => b.models.length)).toEqual([12, 10, 33, 6])
  const names = (i: number) => copybooks[i].models.map((m) => m.name).join('')
  expect(names(1)).toBe('0123456789')
  expect(names(2)).toBe('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ')
  const phrases = [airCue, paperCue, gardenCue]
  for (const { models, prefix } of copybooks) {
    for (const model of models) {
      expect(model.strokes.length).toBeGreaterThan(0)
      for (const stroke of model.strokes) expect(stroke).toMatch(/^M[^Mm]+$/)
      phrases.push(watchCue(prefix, model))
    }
  }
  expect(phrases.filter((line) => !clipsFor(line))).toEqual([])
})
