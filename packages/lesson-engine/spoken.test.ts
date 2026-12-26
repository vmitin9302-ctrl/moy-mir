import { expect, it } from 'vitest'
import { spokenLine } from './spoken'
it('озвучивает названия букв и числовые подписи в заданиях', () => {
  expect(spokenLine('Найди букву «М».')).toBe('Найди букву эм.')
  expect(spokenLine('Буква Ё! Цифра 3. Полка 2.')).toBe('Буква ё! Цифра три. Полка два.')
  expect(spokenLine('10')).toBe('десять')
  expect(spokenLine('Что дальше?. Покажи 2 яблока. 12.05')).toBe('Что дальше? Покажи 2 яблока. 12.05')
})
