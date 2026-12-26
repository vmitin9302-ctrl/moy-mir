import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { library, worlds } from '../../content/lessons/library.ts'
process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
process.env.MM_SCHOOL = '0'
const sample = process.argv.includes('--review')
const mode = process.argv.includes('--low') ? 'low' : 'auto'
const width = Number(process.env.MM_WIDTH || 1366)
const height = Number(process.env.MM_HEIGHT || 768)
const out = 'test-results/atlas' + width
mkdirSync(out, { recursive: true })
const server = await preview({
  root: 'apps/web',
  build: { outDir: resolve(process.env.MM_DIST || 'apps/web/dist') },
  preview: { port: 5217, host: '127.0.0.1', strictPort: true },
})
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
  const cdp = await page.context().newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /too many active webgl/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript((quality) => {
    localStorage.setItem(
      'mm:preferences:v1:school:demo-island',
      JSON.stringify({ quality, narrate: false }),
    )
    const original = WebGL2RenderingContext.prototype.clear
    const contexts = new WeakSet()
    const data = (window.measure = { marks: [], created: 0, lost: 0 })
    WebGL2RenderingContext.prototype.clear = function (mask) {
      if (!contexts.has(this)) {
        contexts.add(this)
        data.created++
        this.canvas.addEventListener('webglcontextlost', () => data.lost++, { once: true })
      }
      if (mask & this.COLOR_BUFFER_BIT && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
        data.marks.push(performance.now())
      return original.call(this, mask)
    }
    document.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('.arch-start')) data.start = performance.now()
      },
      true,
    )
  }, mode)
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  const shot = (id) => page.screenshot({ path: out + '/' + id + '.png', fullPage: true })
  await page.goto('http://127.0.0.1:5217/')
  await tap('Остров приключений')
  await page.locator('.arch-map canvas').waitFor()
  if (sample) {
    await page.waitForTimeout(680)
    await shot('island')
  }
  const selection =
    process.env.MM_LESSONS?.split(' ') ??
    (sample
      ? 'together mystery story matrix echo invite shopping hot scale street mosaic both'.split(' ')
      : undefined)
  const list = selection ? selection.map((id) => library.find((item) => item.id === id)) : library
  for (const item of list) {
    const { id, title, worldId, hero } = item
    await tap(worlds[worldId])
    await tap(title)
    await page
      .locator(
        item.draft
          ? '.pilot-world[data-live=true]'
          : id === 'harvest'
            ? '.farm-world[data-live=true]'
            : '.adventure-stage[data-live=true]',
      )
      .waitFor({ timeout: 20000 })
    const startup = Math.round(await page.evaluate(() => performance.now() - window.measure.start))
    await page.waitForTimeout(sample ? 510 : 1000)
    if (sample || mode === 'auto') await shot(id)
    const m = await page.evaluate(
      async (wait) => {
        const a = window.measure
        a.marks = []
        const s = performance.now()
        await new Promise((r) => setTimeout(r, wait))
        const duration = performance.now() - s
        const interval = a.marks
          .slice(1)
          .map((t, i) => t - a.marks[i])
          .sort((a, b) => a - b)
        const canvas = document.querySelector('canvas')
        const gl = canvas.getContext('webgl2'),
          extension = gl.getExtension('WEBGL_debug_renderer_info')
        return {
          screen: [canvas.width, canvas.height],
          duration,
          frames: a.marks.length,
          fps: Math.round((a.marks.length * 10000) / duration) / 10,
          p95: interval[Math.floor(interval.length * 0.95)],
          max: interval.at(-1),
          live: a.created - a.lost,
          renderer: extension && gl.getParameter(extension.UNMASKED_RENDERER_WEBGL),
        }
      },
      sample ? 400 : Number(process.env.MM_SAMPLE_MS || 3100),
    )
    if (item === list[0])
      console.log(
        JSON.stringify({ browser: browser.version(), mode, width, height, renderer: m.renderer }),
      )
    delete m.renderer
    assert.equal(m.live, 1, id)
    assert(m.frames > 1, id)
    await tap('Пауза и настройки')
    await tap('Выйти из урока')
    await page.locator('.arch-map canvas').waitFor()
    console.log(JSON.stringify({ id, mode, worldId, hero, startup, ...m }))
    assert.deepEqual(errors, [])
  }
  await tap('Назад')
  await page.waitForTimeout(700)
  await cdp.send('HeapProfiler.collectGarbage')
  const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage')
  const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters')
  const result = await page.evaluate(() => ({
    created: window.measure.created,
    lost: window.measure.lost,
    canvases: document.querySelectorAll('canvas').length,
  }))
  assert.equal(result.created, result.lost)
  assert.equal(result.canvases, 0)
  console.log(
    JSON.stringify({
      lessons: list.length,
      ...result,
      usedSize,
      backingStorageSize,
      nodes,
      jsEventListeners,
    }),
  )
} finally {
  await browser?.close()
  await server.close()
}
