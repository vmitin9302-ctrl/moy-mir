import { withDemo } from './demo.mjs'
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const saved = 'test-results/proof/'
const out = 'docs/pilot/'
mkdirSync(saved, { recursive: true })
mkdirSync(out, { recursive: true })
const source = process.argv[2]
assert(source, 'Pass a path to a built 0.15.1 apps/web/dist')
for (const [key, folder] of [
  ['before', source],
  ['after', 'apps/web/dist'],
]) {
  await withDemo(
    async (browser, url) => {
      const page = await browser.newPage({
        viewport: { width: 1366, height: 768 },
        serviceWorkers: 'block',
      })
      const tap = (name) => page.getByRole('button', { name, exact: true }).click()
      const photo = async (id, ms = 480) => {
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(ms)
        await page.screenshot({ path: saved + key + '-' + id + '.png' })
      }
      await page.goto(url)
      await photo('welcome')
      await tap('Остров приключений')
      await page.locator('.arch-map canvas').waitFor()
      await photo('island', 1500)
      assert.equal(await page.locator('.arch-place').count(), key === 'before' ? 8 : 12)
      await tap('Весёлая ферма')
      await tap('Поможем Тоше собрать урожай')
      await page.locator('.farm-world[data-live=true]').waitFor()
      await page.waitForTimeout(2350)
      await tap('Дальше')
      await photo('farm', 2300)
      await tap('Пауза и настройки')
      await tap('Выйти из урока')
      await tap('Космическая станция')
      await tap('Полетим к звёздам')
      await page.locator('.adventure-stage[data-live=true]').waitFor()
      await photo('space', 2150)
      console.log(key, 'complete')
    },
    chromium,
    folder,
  )
}
const items = []
const width = 860,
  height = 484,
  outer = 32,
  gap = 14
const W = width * 2 + outer * 2 + gap,
  H = height * 4 + gap * 3 + 144 + outer
items.push({
  input: Buffer.from(
    `<svg width="${W}" height="138" xmlns="http://www.w3.org/2000/svg"><g font-family="Segoe UI, sans-serif" font-weight="700" fill="#123647"><text x="32" y="59" font-size="44">Мой мир</text><text x="32" y="114" font-size="27">До · версия 0.15.1</text><text x="${outer + width + gap}" y="114" font-size="27" fill="#07695d">После · технический пилот</text><text text-anchor="end" x="${W - 32}" y="56" fill="#457074" font-size="21">Chrome  ·  1366 × 768  ·  один и тот же этап занятия</text></g></svg>`,
  ),
  left: 0,
  top: 0,
})
for (const [i, scene] of ['welcome', 'island', 'farm', 'space'].entries()) {
  for (const [j, version] of ['before', 'after'].entries()) {
    const file = saved + version + '-' + scene + '.png'
    const input = await sharp(file).resize(width, height).png().toBuffer()
    items.push({ input, left: outer + j * (width + gap), top: 144 + i * (height + gap) })
    await sharp(file)
      .webp({ quality: 91 })
      .toFile(out + version + '-' + scene + '.webp')
  }
}
await sharp({ create: { width: W, height: H, channels: 3, background: '#edf6f1' } })
  .composite(items)
  .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
  .toFile(out + 'comparison.jpg')
