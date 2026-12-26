// Run against a frozen, built demo. No school profiles, database, audio or personal files.
import { library, worlds } from '../../content/lessons/library.ts'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
process.env.MM_SCHOOL = '0'
const port = Number(process.env.MM_ENDURANCE_PORT || 5214)
assert(Number.isInteger(port) && port > 1023 && port < 65536)
const hold = process.env.MM_RAPID === '1' ? 0.075 : 1
const duration = Number(process.argv[2] || 60) * 60000
assert.ok(duration > 0 && Number.isFinite(duration))
const server = await preview({
  root: 'apps/web',
  build: { outDir: resolve(process.argv[3] || 'apps/web/dist') },
  preview: { host: '127.0.0.1', port, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })
  const cdp = await page.context().newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /too many active webgl contexts/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    const seen = new WeakSet()
    const original = HTMLCanvasElement.prototype.getContext
    const stats = (window.mm = { created: 0, lost: 0 })
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      const gl = original.call(this, kind, ...args)
      if (kind === 'webgl2' && gl && !seen.has(gl)) {
        seen.add(gl)
        stats.created++
        this.addEventListener('webglcontextlost', () => stats.lost++, { once: true })
      }
      return gl
    }
  })
  await page.goto('http://127.0.0.1:' + port + '/')
  console.log('start', new Date().toISOString(), browser.version(), duration)
  const tap = (name) =>
    page
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const pause = (ms) => page.waitForTimeout(ms * hold)
  const start = performance.now()
  let rounds = 0
  do {
    await tap('Остров приключений')
    if (rounds % 3 !== 0) {
      const drafts = library.filter((item) => item.draft)
      const entry = drafts[(rounds - Math.floor(rounds / 3) - 1) % drafts.length]
      await tap(worlds[entry.worldId])
      await tap(entry.title)
      await page.locator('.pilot-world[data-live=true]').waitFor()
      await pause(1900)
      await tap('Помоги мне')
      await pause(2400)
      await tap(/^Рассмотреть предмет/)
    } else {
      const farm = rounds % 2 === 0
      await tap(farm ? 'Весёлая ферма' : 'Космическая станция')
      await tap(farm ? 'Поможем Тоше собрать урожай' : 'Полетим к звёздам')
      await page
        .locator(farm ? '.farm-world[data-live=true]' : '.adventure-stage[data-live=true]')
        .waitFor()
      await pause(2400)
      if (farm && !(await page.getByRole('button', { name: 'Красное яблоко', exact: true }).isVisible()))
        await tap('Дальше')
      await tap('Повторить задание')
      await tap(farm ? 'Красное яблоко' : 'Круг')
    }
    await pause(2200)
    await tap('Пауза и настройки')
    await tap('Выйти из урока')
    await page.locator('.arch-place').first().waitFor()
    await pause(2600)
    await tap('Назад')
    await tap(rounds % 2 === 0 ? /^Учитель/ : /^Родитель/)
    await page.getByRole('button', { name: 'Сменить роль' }).waitFor()
    await pause(2500)
    await tap('Сменить роль')
    await pause(550)
    rounds++
    const stats = await page.evaluate(() => ({
      ...window.mm,
      canvases: document.querySelectorAll('canvas').length,
    }))
    if (rounds % 10 === 0 || rounds === 1 || performance.now() - start >= duration) {
      await cdp.send('HeapProfiler.collectGarbage')
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage')
      const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters')
      console.log(
        JSON.stringify({
          elapsed: Math.round(performance.now() - start),
          rounds,
          usedSize,
          backingStorageSize,
          nodes,
          jsEventListeners,
          ...stats,
          errors: errors.length,
        }),
      )
    }
    assert.equal(stats.created, stats.lost)
    assert.equal(stats.canvases, 0)
    assert.deepEqual(errors, [])
  } while (performance.now() - start < duration)
  console.log('complete', new Date().toISOString(), rounds, performance.now() - start)
} finally {
  await browser?.close()
  await server.close()
}
