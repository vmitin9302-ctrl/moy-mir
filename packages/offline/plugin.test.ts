import { expect, it } from 'vitest'
import { cacheVersion } from './plugin'

it('повторная сборка не сбрасывает библиотеку, обновление учитывает все ресурсы оболочки', () => {
  const inputs = (asset = 'lesson-abc.js', worker = 'worker', html = 'index', logo = 'icon') =>
    cacheVersion(['/', asset], worker, html, [Buffer.from(logo)])
  const version = inputs()
  expect(inputs()).toBe(version)
  expect(inputs('lesson-def.js')).not.toBe(version)
  expect(inputs(undefined, 'new-worker')).not.toBe(version)
  expect(inputs(undefined, undefined, 'new-html')).not.toBe(version)
  expect(inputs(undefined, undefined, undefined, 'new-icon')).not.toBe(version)
})
