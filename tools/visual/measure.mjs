import { withDemo } from './demo.mjs'
import { execFileSync } from 'node:child_process'

async function snapshot(cdp) {
  if (process.platform !== 'win32') return {}
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
  const pids = processInfo.map((p) => p.id).filter(Number.isSafeInteger)
  // Sum Chrome process working sets. Windows can count shared pages more than once.
  const ps = [
    '$ids=@(' + pids.join(',') + ')',
    '$ram=(Get-Process -Id $ids -ErrorAction SilentlyContinue|Measure-Object -Property WorkingSet64 -Sum).Sum',
    '$gpu=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match "^pid_(\\d+)_" -and $ids -contains [int]$Matches[1] })',
    '$engines=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue | Where-Object { $_.Name -match "^pid_(\\d+)_.+engtype_3D$" -and $ids -contains [int]$Matches[1] })',
    '[pscustomobject]@{workingSet=$ram;dedicated=($gpu|Measure-Object DedicatedUsage -Sum).Sum;shared=($gpu|Measure-Object SharedUsage -Sum).Sum;max3DPercent=($engines|Measure-Object UtilizationPercentage -Maximum).Maximum}|ConvertTo-Json -Compress',
  ].join(';')
  return JSON.parse(
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 30000,
    }),
  )
}

await withDemo(async (browser, url) => {
  const cdp = await browser.newBrowserCDPSession()
  const { gpu } = await cdp.send('SystemInfo.getInfo')
  console.log(browser.version(), gpu.auxAttributes?.glRenderer)
  const viewport = { width: 1366, height: 768 }
  const worlds = process.argv.includes('--worlds')
  for (const mode of ['auto', 'low', 'medium', 'high']) {
    const page = await browser.newPage({ viewport, serviceWorkers: 'block' })
    try {
      await page.addInitScript((quality) => {
        localStorage.setItem('mm:preferences:v1:school:demo-island', JSON.stringify({ quality }))
        const gl = WebGL2RenderingContext.prototype
        const clear = gl.clear
        gl.clear = function (mask) {
          if (mask & this.COLOR_BUFFER_BIT && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
            performance.mark('main')
          return clear.call(this, mask)
        }
        document.addEventListener(
          'click',
          (e) => {
            if (e.target.closest?.('.arch-start')) performance.mark('lesson')
          },
          true,
        )
      }, mode)
      const tap = (name) => page.getByRole('button', { name, exact: true }).click()
      await page.goto(url)
      await tap('Остров приключений')
      if (worlds) {
        await tap('Космическая станция')
        await tap('Полетим к звёздам')
        await page.waitForSelector('.adventure-stage[data-live=true]')
      } else {
        await tap('Весёлая ферма')
        await tap('Поможем Тоше собрать урожай')
        await page.waitForSelector('.farm-world[data-live=true]')
      }
      const ms = await page.evaluate(
        () => performance.now() - performance.getEntriesByName('lesson')[0].startTime,
      )
      await page.waitForTimeout(2200)
      if (worlds) await tap('Круг')
      await tap('Дальше')
      await page.waitForTimeout(1400)
      const measurement = await page.evaluate(async () => {
        performance.clearMarks('main')
        const start = performance.now()
        await new Promise((resolve) => setTimeout(resolve, 6000))
        const duration = performance.now() - start
        const canvas = document.querySelector('.farm-layer canvas,.lesson-world canvas')
        const marks = performance.getEntriesByName('main')
        const intervals = marks
          .slice(1)
          .map((m, i) => m.startTime - marks[i].startTime)
          .sort((a, b) => a - b)
        return {
          quality: canvas.dataset.quality,
          adapted: canvas.dataset.adapted === 'true',
          drawingBuffer: [canvas.width, canvas.height],
          duration,
          frames: marks.length,
          fps: (marks.length * 1000) / duration,
          p95ms: intervals[Math.floor(intervals.length * 0.95)],
          heap: performance.memory?.usedJSHeapSize,
        }
      })
      const counters = await snapshot(cdp)
      await tap('Пауза и настройки')
      await page.waitForTimeout(250)
      await page.evaluate(() => performance.clearMarks('main'))
      await page.waitForTimeout(750)
      const paused = await page.evaluate(() => performance.getEntriesByName('main').length)
      console.log(
        JSON.stringify({
          lesson: worlds ? 'shapes' : 'harvest',
          mode,
          viewport,
          ms,
          ...measurement,
          ...counters,
          paused,
        }),
      )
    } finally {
      await page.close()
    }
  }
})
