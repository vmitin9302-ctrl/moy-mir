import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = (page: Page, name: string) => button(page, name).click()

test('Лучик рисует, ребёнок повторяет без касаний и сам выбирает время перехода', async ({
  page,
}) => {
  await page.goto('/')
  await tap(page, 'Прописи с Лучиком')
  await tap(page, 'Дождик')
  const trace = page.locator('.aw-ink path')
  const progress = () => trace.evaluate((p) => p.style.strokeDashoffset)
  await expect(trace).toHaveCSS('visibility', 'visible')
  await tap(page, 'Пауза')
  const hold = await progress()
  await page.waitForTimeout(270)
  expect(await progress()).toBe(hold)
  await tap(page, 'Продолжить')
  await expect(page.locator('.aw-story')).toBeVisible({ timeout: 10000 })
  await expect(trace).toHaveCSS('stroke-dashoffset', '0px')
  await tap(page, 'Вместе')
  await expect(page.locator('.aw-bubble')).toContainText('в воздухе')
  await tap(page, 'Показать ещё раз')
  await expect(page.locator('.aw-story')).toHaveCount(0)
  await tap(page, 'Карточки общения')
  await tap(page, 'Закрыть карточки')
  await tap(page, 'Продолжить')
  await tap(page, 'Теперь я')
  await expect(page.locator('.aw-bubble')).toContainText('на бумаге')
  await tap(page, 'Готово')
  await expect(page.locator('.aw-garden .aw-bloom')).toHaveCount(1)
  for (const name of ['Мостик', 'Горка']) {
    await expect(page.locator('h1')).toHaveText(name)
    await tap(page, 'На бумаге')
    await tap(page, 'Готово')
  }
  await expect(page.locator('.aw-finish .aw-example')).toHaveCount(3)
  for (const [width, height] of [
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(button(page, 'Сыграть ещё')).toBeInViewport({ ratio: 1 })
  }
  await tap(page, 'Сыграть ещё')
  await expect(page.locator('h1')).toHaveText('Дождик')
  await expect(page.locator('.aw-bloom')).toHaveCount(0)
  await tap(page, 'К образцам')
  await tap(page, 'Назад')
  await expect(button(page, 'Остров приключений')).toBeVisible()
})

test('удержание Enter продвигает прописи только на один шаг', async ({ page }) => {
  await page.goto('/')
  await tap(page, 'Прописи с Лучиком')
  await tap(page, 'Дождик')
  await button(page, 'Вместе').focus()
  // Повторные keydown до keyup воспроизводят автоповтор клавиатуры.
  for (let i = 0; i < 3; i++) await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.locator('h1')).toHaveText('Дождик')
  await expect(button(page, 'Теперь я')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(button(page, 'Готово')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('h1')).toHaveText('Мостик')
  await expect(page.locator('.aw-garden .aw-bloom')).toHaveCount(1)
})

test('пошаговый показ без движения, работа с клавиатуры и все 61 образец', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await tap(page, 'Прописи')
  for (const title of ['Чёрточки', 'Цифры', 'Рисунки', 'Буквы']) {
    await tap(page, title)
    const badPaths = await page
      .locator('.aw-example path')
      .evaluateAll(
        (paths) =>
          paths.filter((p) => !(p instanceof SVGPathElement) || p.getTotalLength() <= 0).length,
      )
    expect(badPaths).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
  // A horizontal or vertical SVG path has a zero-height or zero-width layout box.
  const drawn = () =>
    page
      .locator('.aw-ink path')
      .evaluateAll(
        (paths) => paths.filter((path) => getComputedStyle(path).visibility === 'visible').length,
      )
  await button(page, 'Буква А').press('Enter')
  await expect.poll(drawn).toBe(1)
  await button(page, 'Ещё штрих').press('Enter')
  await expect.poll(drawn).toBe(2)
  await tap(page, 'Ещё штрих')
  await expect.poll(drawn).toBe(3)
  await tap(page, 'Вместе')
  await expect.poll(drawn).toBe(1)
  await expect(page.locator('canvas')).toHaveCount(0)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    await expect(page.locator('.aw-main')).toBeInViewport()
  }
  await tap(page, 'К образцам')
  await tap(page, 'Буква Я')
  await tap(page, 'На бумаге')
  await tap(page, 'Готово')
  await expect(page.locator('.aw-finish .aw-example')).toHaveCount(1)
  await tap(page, 'К образцам')
  await tap(page, 'Назад')
  await expect(page.locator('.arch-place')).toHaveCount(12)
  expect(errors).toEqual([])
})

test('прописи и голос Лучика без сети и системного синтеза', async ({ page, context }) => {
  test.skip(!process.env.PREVIEW)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('playing', () => (document.documentElement.dataset.heard = 'yes'), {
        once: true,
      })
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await tap(page, 'Прописи с Лучиком')
  await tap(page, 'Озвучка')
  await tap(page, 'Цифры')
  await tap(page, 'Цифра 7')
  await expect(page.locator('html')).toHaveAttribute('data-heard', 'yes')
  await expect(page.locator('h1')).toHaveText('Цифра 7')
})
