// Run against a frozen, built demo. No school profiles, database, audio or personal files.
import { library, worlds } from '../../content/lessons/library.ts'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { performance } from 'node:perf_hooks'

// OS process figures include Chrome's compositor and caches, not just the lesson.
async function residency(session) {
  if (process.platform !== 'win32') return null
  try {
    const { processInfo } = await session.send('SystemInfo.getProcessInfo')
    const gpu = processInfo.find((p) => p.type === 'GPU')?.id
    const ids = processInfo.map((p) => p.id)
    assert(ids.every(Number.isSafeInteger) && Number.isSafeInteger(gpu))
    const command = `
      $items = @(Get-CimInstance Win32_PerfRawData_GPUPerformanceCounters_GPUProcessMemory -Filter "Name LIKE 'pid_${gpu}_%'" | Where-Object Name -Like 'pid_${gpu}_*')
      $program = Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue
      $private = ($program | Measure-Object PrivateMemorySize64 -Sum).Sum
      if($items.Count){@{privateBytes=$private; shared=($items|Measure-Object SharedUsage -Sum).Sum; dedicated=($items|Measure-Object DedicatedUsage -Sum).Sum} |ConvertTo-Json -Compress}
    `
    const { stdout } = await promisify(execFile)(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', command],
      { windowsHide: true, timeout: 10000 },
    )
    return JSON.parse(stdout)
  } catch {
    return null
  }
}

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
  const system = await browser.newBrowserCDPSession()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /too many active webgl contexts/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    localStorage.setItem(
      'mm:preferences:v1:school:demo-island',
      JSON.stringify({ quality: 'auto', narrate: false }),
    )
    const seen = new WeakSet()
    const clear = WebGL2RenderingContext.prototype.clear
    window.intervals = []
    WebGL2RenderingContext.prototype.clear = function (mask) {
      if (
        window.measuring &&
        mask & this.COLOR_BUFFER_BIT &&
        !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
      ) {
        const t = performance.now()
        if (window.lastFrame !== null) window.intervals.push(t - window.lastFrame)
        window.lastFrame = t
      }
      return clear.call(this, mask)
    }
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
    const entry = library[rounds % library.length]
    const farm = entry.id === 'harvest'
    await tap(worlds[entry.worldId])
    await tap(entry.title)
    await page
      .locator(
        entry.draft
          ? '.pilot-world[data-live=true]'
          : farm
            ? '.farm-world[data-live=true]'
            : '.adventure-stage[data-live=true]',
      )
      .waitFor()
    await pause(1900)
    await page.evaluate(() => {
      window.lastFrame = null
      window.intervals = []
      window.measuring = true
    })
    await tap('Помоги мне')
    await pause(2400)
    if (entry.draft) {
      await tap(/^Рассмотреть предмет/)
    } else {
      if (farm && !(await page.getByRole('button', { name: 'Красное яблоко', exact: true }).isVisible()))
        await tap('Дальше')
      await tap('Повторить задание')
      if (farm || entry.id === 'shapes') await tap(farm ? 'Красное яблоко' : 'Круг')
    }
    await pause(2200)
    const timing = await page.evaluate(() => {
      window.measuring = false
      const durations = window.intervals.sort((a, b) => a - b)
      const meanMs = durations.reduce((a, b) => a + b, 0) / durations.length
      const max = durations.at(-1)
      return {
        frames: durations.length,
        meanMs,
        fps: 1000 / meanMs,
        max,
        minFps: 1000 / max,
        p95: durations[Math.floor(0.95 * durations.length)],
        p99: durations[Math.floor(0.99 * durations.length)],
      }
    })
    assert(timing.frames > 1, entry.id)
    console.log(
      JSON.stringify({
        round: rounds + 1,
        id: entry.id,
        world: entry.worldId,
        hero: entry.hero,
        ...timing,
      }),
    )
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
      const memory = await residency(system)
      await cdp.send('HeapProfiler.collectGarbage')
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage')
      const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters')
      console.log(
        JSON.stringify({
          elapsed: Math.round(performance.now() - start),
          rounds,
          memory,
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
