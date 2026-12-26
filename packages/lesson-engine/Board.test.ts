import { expect, it } from 'vitest'
import { boardTouchFilter } from './Board'

const tap = (timeStamp: number, pointerType = 'touch', clientX = 100) => ({
  timeStamp,
  pointerType,
  clientX,
  clientY: 100,
})
it.each(['touch', 'pen'])('Отсекает дребезг %s без продления блокировки', (type) => {
  const repeat = boardTouchFilter(),
    a = new EventTarget(),
    b = new EventTarget()
  expect(repeat(a, tap(0, type))).toBe(false)
  expect(repeat(a, tap(130, type, 112))).toBe(true)
  expect(repeat(a, tap(295, type))).toBe(true)
  expect(repeat(a, tap(300, type))).toBe(false)
  expect(repeat(b, tap(310, type))).toBe(false)
  expect(repeat(a, tap(325, type))).toBe(false)
  expect(repeat(a, tap(330, type, 150))).toBe(false)
})
it('Клавиатура и мышь не фильтруются', () => {
  const repeat = boardTouchFilter(),
    a = new EventTarget()
  for (const type of ['touch', '', '', 'mouse', 'mouse', 'pen']) {
    expect(repeat(a, tap(0, type))).toBe(false)
  }
})
