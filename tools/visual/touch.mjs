import { strict as assert } from 'node:assert'
import { chromium, webkit } from '@playwright/test'
import { withDemo } from './demo.mjs'

// Browser engines on the development machine, not physical device measurements.
const apple = process.argv.includes('--webkit')
const engine = apple ? webkit : chromium
await withDemo(async (browser, url) => {
  const sizes = apple
    ? [
        [390, 844],
        [768, 1024],
      ]
    : [[360, 800]]
  for (const [width, height] of sizes) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      deviceScaleFactor: 2,
      hasTouch: true,
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(13500)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error' && /THREE|WebGLProgram/.test(e.text())) errors.push(e.text())
    })
    if (!apple) {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 })
        Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })
      })
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 })
    }
    const tap = (name) => page.getByRole('button', { name, exact: true }).tap()
    await page.goto(url)
    const gl = await page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('webgl2')
      ctx?.getExtension('WEBGL_lose_context')?.loseContext()
      return Boolean(ctx)
    })
    const mode = apple ? 'webkit' : 'chrome-low'
    console.log(mode, browser.version(), width, height, 'WebGL2', gl)
    await tap('Остров приключений')
    for (const [place, title, stage, answer] of [
      ['Весёлая ферма', 'Поможем Тоше собрать урожай', '.farm-world', 'Красное яблоко'],
      ['Космическая станция', 'Полетим к звёздам', '.adventure-stage', 'Круг'],
    ]) {
      await tap(place)
      await tap(title)
      if (gl) {
        await page.locator(stage + '[data-live=true]').waitFor({ timeout: 24000 })
        if (!apple)
          assert.equal(await page.locator(stage + ' canvas').getAttribute('data-quality'), 'low')
      }
      if (stage === '.farm-world') {
        if (gl) await page.waitForTimeout(2250)
        await tap('Дальше')
      }
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(380)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({
        path: 'test-results/' + mode + '-' + width + '-' + stage.slice(1) + '.png',
      })
      await tap(answer)
      await tap('Дальше')
      await tap('Пауза и настройки')
      await tap('Выйти из урока')
      await page.locator('.arch-place').first().waitFor()
      console.log('OK', title)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
}, engine)
