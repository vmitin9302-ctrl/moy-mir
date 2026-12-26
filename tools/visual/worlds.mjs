import { mkdirSync } from 'node:fs'
import { withDemo } from './demo.mjs'
import { library } from '../../content/lessons/library.ts'
import { strict as assert } from 'node:assert'

const sizes = [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
  [3840, 2160],
]
const directory = 'test-results/worlds'
mkdirSync(directory, { recursive: true })
await withDemo(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.goto(url)
  await page.getByRole('button', { name: /^Учитель/ }).click()
  for (const [i, button] of [
    'Фигуры',
    'Животные',
    'Буквы',
    'Счёт',
    'Эмоции',
    'Прогулка',
    'Сравнение',
    'Транспорт',
    'Магазин',
    'Сезоны',
    'Краски',
    'Риф',
  ].entries()) {
    const id = library[i + 1].id
    await tap(button)
    await page.getByText('Открыть урок').click()
    await tap('Начать урок')
    await page.waitForSelector('.adventure-stage[data-live=true]')
    await page.mouse.move(1, 1)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
          ),
      )
      await page.waitForTimeout(170)
      const check = await page.evaluate(() => {
        const stage = document.querySelector('.adventure-stage'),
          canvas = stage.querySelector('canvas')
        const hits = [...stage.querySelectorAll('.mm-line button,.lesson-world button:not([hidden])')]
        return {
          id: canvas.dataset.lesson,
          ready: stage.dataset.live === 'true',
          overflow: document.documentElement.scrollWidth > innerWidth,
          badHits: hits
            .filter((node) => {
              const { x, y, width: w, height: h } = node.getBoundingClientRect()
              return !node.contains(document.elementFromPoint(x + w / 2, y + h / 2))
            })
            .map((node) => node.ariaLabel),
        }
      })
      assert.deepEqual(
        check,
        { id, ready: true, overflow: false, badHits: [] },
        id + ' ' + width + ': ' + JSON.stringify(check),
      )
      await page.screenshot({ path: directory + '/' + id + '-' + width + '.jpg', quality: 94 })
    }
    console.log(id, sizes.length, 'frames')
    await page.setViewportSize({ width: 1366, height: 768 })
    await tap('Пауза и настройки')
    await tap('Выйти из урока')
    await page.goto(url)
    await page.getByRole('button', { name: /^Учитель/ }).click()
  }
  assert.deepEqual(errors, [])
  await page.close()
})
