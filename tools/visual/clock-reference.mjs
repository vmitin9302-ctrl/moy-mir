// Control for the library profiler. A fresh blank tab, no WebGL, no school app.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })
  const webgl = process.argv.includes('--webgl')
  const result = await page.evaluate(async (webgl) => {
    const canvas = document.createElement('canvas')
    const gl = webgl ? canvas.getContext('webgl2') : null
    if (gl) document.body.append(canvas)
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
        if (gl) {
          gl.clearColor(0.1, 0.12 + 0.02 * Math.sin(t * 0.001), 0.17, 1)
          gl.clear(gl.COLOR_BUFFER_BIT)
        }
        frames++
        prior = t
        last = now
        if (now - start < 135000) requestAnimationFrame(paint)
        else resolve()
      }
      requestAnimationFrame(paint)
    })
    return { webgl: !!gl, duration: last - start, frames, stalls, long, max }
  }, webgl)
  console.log(JSON.stringify({ chrome: browser.version(), ...result }))
} finally {
  await browser.close()
}
