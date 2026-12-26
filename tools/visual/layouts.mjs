// Walk the first activity of every lesson using the UI. Test hit areas after a
// rotation. On short screens buttons below the fold remain available by scrolling.
import { withDemo } from './demo.mjs'
import { library, worlds } from '../../content/lessons/library.ts'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const sizes = [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
  [3840, 2160],
]
const quiet = process.argv.includes('--still')
const directory = 'test-results/layouts/' + (quiet ? 'still' : 'live') + '/'
mkdirSync(directory, { recursive: true })
const examples = new Set(
  'harvest mystery story matrix echo invite shopping hot scale street mosaic both'.split(' '),
)
const subset = process.env.MM_LESSONS?.split(' ')
const failures = []
await withDemo(
  async (browser, url) => {
    const page = await browser.newPage({
      hasTouch: true,
      viewport: { width: 1366, height: 768 },
      serviceWorkers: 'block',
      reducedMotion: quiet ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error' || /too many active webgl|shader error/i.test(e.text()))
        failures.push(e.text())
    })
    await page.goto(url)
    const tap = (name) => page.getByRole('button', { name, exact: true }).click()
    await tap('Остров приключений')
    let hits = 0,
      views = 0,
      lessons = 0
    for (const { title, id, worldId, draft } of library) {
      if (subset && !subset.includes(id)) continue
      await tap(worlds[worldId])
      await tap(title)
      const root = draft ? '.pilot-world' : id === 'harvest' ? '.farm-world' : '.adventure-stage'
      await page.locator(root).waitFor()
      if (!quiet) await page.locator(root + '[data-live=true]').waitFor()
      await page.evaluate(() => document.fonts.ready)
      if (id === 'harvest') {
        if (!quiet) await page.waitForTimeout(2300)
        await tap('Дальше')
      }
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        await page.evaluate(async () => {
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
          )
        })
        const report = await page.evaluate(
          ({ root, quiet }) => {
            const scene = document.querySelector(root),
              problems = []
            if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('overflow')
            const canvases = [...document.querySelectorAll('canvas')].filter(
              (c) => c.offsetWidth && c.offsetHeight && getComputedStyle(c).visibility !== 'hidden',
            )
            if (quiet ? canvases.length !== 0 : canvases.length !== 1 || scene.dataset.live !== 'true')
              problems.push('canvas ' + canvases.length)
            const buttons = [...document.querySelectorAll('button:enabled')].filter(
              (b) => b.checkVisibility() && getComputedStyle(b).pointerEvents !== 'none',
            )
            let hits = 0
            for (const b of buttons) {
              const r = b.getBoundingClientRect(),
                x = r.x + r.width / 2,
                y = r.y + r.height / 2
              const name = b.ariaLabel || b.innerText || b.title
              if (r.width < 2 || r.height < 2 || x < 0 || x >= innerWidth || !name.trim())
                problems.push(name + ' size or label')
              if (y < 0 || y >= innerHeight) continue
              const target = document.elementFromPoint(x, y)
              if (!b.contains(target))
                problems.push(
                  name +
                    ' covered by ' +
                    target?.tagName +
                    '.' +
                    target?.className +
                    ' hidden=' +
                    b.hidden +
                    ' display=' +
                    getComputedStyle(b).display +
                    ' visibility=' +
                    getComputedStyle(b).visibility,
                )
              hits++
            }
            if (!hits) problems.push('no controls')
            return { hits, problems }
          },
          { root, quiet },
        )
        if (report.problems.length) {
          const issue = { id, width, problems: report.problems }
          console.error(JSON.stringify(issue))
          failures.push(issue)
        }
        if (examples.has(id) || report.problems.length)
          await page.screenshot({
            path: directory + id + '-' + width + '.jpg',
            quality: 91,
            fullPage: true,
          })
        hits += report.hits
        views++
      }
      await page.setViewportSize({ width: 1366, height: 768 })
      await tap('Пауза и настройки')
      await tap('Выйти из урока')
      if (++lessons % 10 === 0) console.log({ lessons, views, hits, failures: failures.length })
    }
    console.log(JSON.stringify({ quiet, lessons, views, hits, failures: failures.length }))
    assert.deepEqual(failures, [])
  },
  undefined,
  process.env.MM_DIST,
  quiet ? 5219 : 5218,
)
