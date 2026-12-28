// Control for the library profiler. A fresh blank tab, optional Canvas 2D, no school app.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })
  const drawing = process.argv.includes('--canvas')
  const result = await page.evaluate(async (drawing) => {
    const canvas = document.createElement('canvas')
    const ctx = drawing ? canvas.getContext('2d') : null
    if (ctx) document.body.append(canvas)
    const stalls = []
    let max = 0
    const long = []
    new PerformanceObserver((l) => {
      for (const item of l.getEntries()) long.push([item.startTime, item.duration])
    }).observe({ entryTypes: ['longtask'] })
    let last = performance.now(),
      prior = 0,
      frames = 0
    const start = last
    await new Promise((resolve) => {
      function paint(t) {
        const now = performance.now(),
          gap = now - last
        if (gap > 42 && frames) stalls.push([now - start, gap, t - prior, now - t])
        if (frames) max = Math.max(max, gap)
        if (ctx) {
          ctx.fillStyle = 'rgb(26,' + Math.round(31 + 5 * Math.sin(t * 0.001)) + ',43)'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        frames++
        prior = t
        last = now
        if (now - start < 135000) requestAnimationFrame(paint)
        else resolve()
      }
      requestAnimationFrame(paint)
    })
    return { drawing: !!ctx, duration: last - start, frames, stalls, long, max }
  }, drawing)
  console.log(JSON.stringify({ chrome: browser.version(), ...result }))
} finally {
  await browser.close()
}
