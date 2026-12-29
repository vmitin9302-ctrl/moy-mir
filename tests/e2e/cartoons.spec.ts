import { test, expect, type Page } from '@playwright/test'
import { cartoons } from '../../content/lessons/cartoons'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = (page: Page, name: string) => button(page, name).click()
const option = (page: Page, key: string) =>
  page.locator('[data-option=' + JSON.stringify(key) + ']')

test('12 мультиков по кадрам. После примера ребёнок сам делает все ходы', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await tap(page, 'Мультики')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
  for (const [index, film] of Object.values(cartoons).entries()) {
    await page.setViewportSize(
      index % 2 ? { width: 390, height: 844 } : { width: 780, height: 360 },
    )
    await tap(page, film.title)
    await expect(page.locator('.film')).toHaveAttribute('data-still', 'true')
    await expect(page.locator('.film-screen > span')).toHaveCount(0)
    await expect(page.locator('.film canvas')).toBeVisible()
    for (const [i, line] of film.script.entries()) {
      if (i) await tap(page, 'Дальше')
      await expect(page.locator('.film h1')).toHaveText(line)
      await expect(page.locator('.sg-card')).toHaveCount(0)
    }
    await tap(page, 'Мой ход')
    await expect(page.locator('.sg-work h1')).toHaveText(film.game.prompt)
    await expect(page.locator('.sg-feedback')).toHaveAttribute('data-done', 'false')
    const moves =
      film.game.kind === 'choice'
        ? [film.game.options.find((x) => !film.moves.includes(x))!]
        : film.moves
    for (const key of moves) await option(page, key).click()
    await expect(page.locator('.sg-feedback')).toHaveAttribute('data-done', 'true')
    await tap(page, 'Завершить')
    await tap(page, 'Другой мультик')
  }
  expect(errors).toEqual([])
})

test('Мультик без сети с голосом. Пауза и автоматический переход без готового ответа', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    let n = 0
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        'playing',
        () => (document.documentElement.dataset.lines = String(++n)),
        { once: true },
      )
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await tap(page, 'Мультики')
  await tap(page, cartoons.home.title)
  await tap(page, 'Включить голос')
  await expect(page.locator('html')).toHaveAttribute('data-lines', '1')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeVisible()
  const pixels = () =>
    page.locator('.film canvas').evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const first = await pixels()
  await page.waitForTimeout(370)
  expect((await pixels()) === first).toBe(true)
  await tap(page, 'Продолжить')
  await expect(page.locator('.film')).toHaveAttribute('data-shot', '1', { timeout: 10000 })
  expect((await pixels()) === first).toBe(false)
  await expect(page.locator('.sg-work h1')).toHaveText(cartoons.home.game.prompt, {
    timeout: 25000,
  })
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(0)
  await expect(page.locator('.film')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-lines', '6')
  await option(page, 'socks').click()
  await tap(page, 'Показать ещё')
  await tap(page, 'Мой ход')
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(1)
  await option(page, 'boots').click()
  await tap(page, 'Завершить')
  await tap(page, 'Сыграть ещё')
  await expect(page.locator('.film')).toHaveAttribute('data-shot', '0')
  await tap(page, 'Мой ход')
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(0)
})

test('Мультик внутри истории. Удержание Enter, повтор и пропуск показа', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await tap(page, 'Игры по шагам')
  await page.getByLabel('Длина игры').selectOption('4')
  await tap(page, 'Утёнок на пикнике')
  await tap(page, 'Шаг 3')
  await option(page, 'bun').click()
  await tap(page, 'Мультик')
  await button(page, 'Дальше').focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.locator('.film')).toHaveAttribute('data-shot', '1')
  await tap(page, 'Сначала')
  await expect(page.locator('.film')).toHaveAttribute('data-shot', '0')
  await tap(page, 'Мой ход')
  await expect(page.locator('.sg-work h1')).toBeFocused()
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(1)
  await option(page, 'cheese').click()
  await option(page, 'bun').click()
  await tap(page, 'Дальше')
  await expect(page.locator('.sg-postcard')).toBeVisible()
})
