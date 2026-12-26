import { it, expect } from 'vitest'
import { encode, matches, validPassword } from '../../apps/api/password'
import { randomUUID } from 'node:crypto'
it('проверяет длину пароля без обрезания', () => {
  expect(validPassword(' '.repeat(15))).toBe(false)
  expect(validPassword('a'.repeat(11))).toBe(false)
  expect(validPassword('a'.repeat(12))).toBe(true)
  expect(validPassword('a'.repeat(129))).toBe(false)
})
it('индивидуальная соль и точная проверка пароля', async () => {
  const value = randomUUID()
  const hash = await encode(value)
  expect(hash).not.toContain(value)
  expect(hash).not.toEqual(await encode(value))
  expect(await matches(value, hash)).toBe(true)
  expect(await matches(' ' + value, hash)).toBe(false)
}, 15000)
