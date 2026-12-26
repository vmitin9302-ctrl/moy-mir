import { strict as assert } from 'node:assert'
import { library } from '../../content/lessons/library.ts'
import { withDemo } from './demo.mjs'

// Exercise real touch targets without reloading the page or keeping references
// to old canvases in the probe. Collect garbage only between complete tours.
const places = {
  'Весёлая ферма': ['harvest'],
  'Космическая станция': ['shapes'],
  'Волшебный лес': ['seasons', 'habitats', 'compare'],
  'Домик букв': ['letters'],
  'Город цифр': ['counting', 'market', 'travel'],
  'Мастерская творчества': ['palette'],
  'Домик эмоций': ['emotions', 'routine'],
  'Остров отдыха': ['reef'],
}
await withDemo(async (browser, url) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /too many active WebGL/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    const seen = new WeakSet()
    const original = HTMLCanvasElement.prototype.getContext
    const stats = (window.mmContexts = { created: 0, lost: 0 })
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      const ctx = original.call(this, kind, ...args)
      if (ctx && kind === 'webgl2' && !seen.has(ctx)) {
        seen.add(ctx)
        stats.created++
        this.addEventListener('webglcontextlost', () => stats.lost++, { once: true })
      }
      return ctx
    }
  })
  const cdp = await page.context().newCDPSession(page)
  const tap = (name) => page.getByRole('button', { name, exact: true }).tap()
  const check = async (selector) => {
    await page.locator(selector).waitFor()
    await page.waitForFunction(
      () =>
        window.mmContexts.created - window.mmContexts.lost === 1 &&
        document.querySelectorAll('canvas').length === 1,
      undefined,
      { timeout: 7000 },
    )
  }
  await page.goto(url)
  await tap('Остров приключений')
  await check('.arch-map canvas')
  let baseline
  for (let round = 1; round <= 4; round++) {
    for (const { id, title } of library) {
      const place = Object.keys(places).find((p) => places[p].includes(id))
      assert.ok(place, id)
      await tap(place)
      await tap(title)
      await check(id === 'harvest' ? '.farm-world[data-live=true]' : '.adventure-stage[data-live=true]')
      const tosha = page.getByRole('button', { name: 'Трактор Тоша', exact: true })
      if (round % 2 === 0 && (await tosha.isVisible())) await tosha.tap()
      else await tap('Лисёнок Лучик')
      await tap('Пауза и настройки')
      await tap('Выйти из урока')
      await check('.arch-map canvas')
    }
    await page.waitForTimeout(500)
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage')
    const dom = await cdp.send('Memory.getDOMCounters')
    const contexts = await page.evaluate(() => window.mmContexts)
    console.log(
      JSON.stringify({
        round,
        lessons: library.length,
        ...contexts,
        ...dom,
        usedSize: heap.usedSize,
        backingStorageSize: heap.backingStorageSize,
      }),
    )
    assert.equal(contexts.created - contexts.lost, 1)
    // Allow a small variation between Chrome builds and lazy-loaded icons.
    baseline ??= dom
    assert.ok(dom.nodes <= baseline.nodes + 50)
    assert.ok(dom.jsEventListeners <= baseline.jsEventListeners + 20)
  }
  assert.deepEqual(errors, [])
  await page.close()
})
