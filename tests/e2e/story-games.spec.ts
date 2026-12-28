import { expect, test, type Page } from '@playwright/test'
import { storyRoutes, completeGame, guideSteps, packs } from '../../content/lessons/shortGames'

const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const option = (page: Page, v: string) =>
  page.locator('.sg-card[data-option=' + JSON.stringify(v) + ']')

async function stories(page: Page) {
  await tap(page, 'Игры по шагам')
  await page.getByLabel('Длина игры').selectOption('4')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
}

test('Все 12 историй от приветствия до своих трёх наклеек', async ({ page }) => {
  test.setTimeout(135000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await stories(page)
  for (const [i, key] of Object.keys(storyRoutes).entries()) {
    const world = key as keyof typeof storyRoutes
    const story = storyRoutes[world]
    const width = i % 2 ? 360 : 1366
    await page.setViewportSize({ width, height: i % 2 ? 720 : 768 })
    await tap(page, story.name)
    for (const [j, g] of story.games.entries()) {
      await expect(page.locator('.sg-work h1')).toHaveText(g.prompt)
      await expect(page.locator('.sg-guide [data-guide]')).toHaveAttribute(
        'data-guide',
        packs[world].hero,
      )
      await expect(page.locator('[aria-current=step]')).toHaveText(String(j + 1))
      const picks: string[] = []
      while (!completeGame(g, picks)) {
        const v = guideSteps(g, picks)[g.kind === 'make' ? picks.length : 0]
        await option(page, v).click()
        picks.push(v)
        expect(picks.length).toBeLessThan(10)
      }
      await expect(page.locator('.sg-feedback')).toHaveAttribute('data-done', 'true')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await tap(page, j === 3 ? 'Завершить' : 'Дальше')
    }
    await expect(page.locator('.sg-finish h1')).toHaveText('Моя открытка')
    await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(3)
    const stickers = page.locator('.sg-postcard .sg-picture > :is(img,svg)')
    await expect(stickers).toHaveCount(3)
    const sizes = await stickers.evaluateAll((icons) =>
      icons.map(
        (icon) => parseFloat(getComputedStyle(icon).width) / icon.closest('div')!.clientWidth,
      ),
    )
    expect(Math.min(...sizes)).toBeGreaterThan(0.7)
    await expect(page.locator('.sg-postcard canvas')).toHaveCount(world === 'calm' ? 0 : 1)
    await tap(page, 'Выбрать игру')
  }
  expect(errors).toEqual([])
})

test('С острова · можно подсмотреть пары, отменить и начать заново без движения', async ({
  page,
}) => {
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await tap(page, 'Весёлая ферма')
  await page.getByLabel('Длина игры').selectOption('4')
  await tap(page, 'Игры по шагам · История')
  await tap(page, 'Пауза')
  await page.getByLabel('Без анимации').check()
  await page.getByLabel('Два варианта', { exact: false }).check()
  await tap(page, 'Продолжить')
  await expect(page.locator('.sg-search button')).toHaveCount(2)
  await expect(page.locator('.sg canvas')).toHaveCount(0)
  await tap(page, 'Шаг 2')
  await expect(page.locator('[data-hidden=true]')).toHaveCount(4)
  await tap(page, 'Карточка 1')
  await tap(page, 'Карточка 2')
  await expect(page.getByRole('status')).toContainText('Первая карточка остаётся')
  await expect(option(page, '0')).toBeDisabled()
  await expect(option(page, '1')).toBeEnabled()
  await tap(page, 'Подсказка')
  await expect(page.locator('.sg-pairs [data-hint=true]')).toHaveAttribute('data-option', '3')
  await option(page, '3').click()
  await expect(page.locator('.sg-pairs [data-picked=true]')).toHaveCount(2)
  await tap(page, 'Отменить шаг')
  await expect(page.locator('[data-hidden=true]')).toHaveCount(4)
  await tap(page, 'Шаг 4')
  const first = page.locator('.sg-options button').first()
  await first.focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(1)
  await first.press('Enter')
  await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(2)
  await tap(page, 'Заново')
  await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(0)
  await first.click()
  await first.click()
  await first.click()
  await tap(page, 'Завершить')
  await expect(page.locator('.sg-postcard')).toHaveAttribute('data-animate', 'false')
  await expect(page.locator('.sg-postcard canvas')).toHaveCount(0)
  await tap(page, 'Сыграть ещё')
  await tap(page, 'Шаг 4')
  await tap(page, 'Пропустить')
  await expect(page.locator('.sg-finish h1')).toHaveText('Конец игры')
  await tap(page, 'Сыграть ещё')
  await expect(page.locator('.sg-work h1')).toHaveText(storyRoutes.farm.games[0].prompt)
})

test('На горизонтальном телефоне открытка и обе кнопки видны сразу', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 })
  await page.goto('/')
  await stories(page)
  await tap(page, storyRoutes.transport.name)
  await tap(page, 'Шаг 4')
  for (const key of ['car', 'ship', 'plane']) await option(page, key).click()
  await tap(page, 'Завершить')
  for (const [width, height] of [
    [780, 360],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('.sg-postcard')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Сыграть ещё' })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Выбрать игру' })).toBeInViewport({ ratio: 1 })
  }
})

test('Новые реплики и подсказки работают без сети и без системного голоса', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    const play = HTMLMediaElement.prototype.play
    let heard = 0
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        'playing',
        () => (document.documentElement.dataset.heard = String(++heard)),
        {
          once: true,
        },
      )
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await stories(page)
  await tap(page, storyRoutes.farm.name)
  await expect(page.locator('.sg')).toHaveAttribute('data-quiet', 'true')
  await tap(page, 'Слушать')
  await expect(page.locator('html')).toHaveAttribute('data-heard', '1')
  await tap(page, 'Подсказка')
  await tap(page, 'Слушать')
  await expect(page.locator('html')).toHaveAttribute('data-heard', '2')
})
