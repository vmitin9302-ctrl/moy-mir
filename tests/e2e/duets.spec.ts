import { test, expect, type Page } from '@playwright/test'
import { dialogue, duets } from '../../content/lessons/duets'
import { heroes } from '../../content/lessons/library'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = (page: Page, name: string) => button(page, name).click()
const option = (page: Page, key: string) =>
  page.locator('.duet [data-option=' + JSON.stringify(key) + ']')

async function open(page: Page) {
  await tap(page, 'Мультики')
  await tap(page, 'Помоги героям')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
}

test('12 диалогов по кадрам. Два запроса о помощи, свободный выбор, подсказка и ответ героя', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await open(page)
  await expect(page.getByLabel('С голосом')).not.toBeChecked()
  const scene = page.locator('.duet')
  for (const [i, world] of (Object.keys(duets) as (keyof typeof duets)[]).entries()) {
    await page.setViewportSize(i % 2 ? { width: 390, height: 844 } : { width: 780, height: 360 })
    const story = duets[world]
    await tap(page, story.title)
    await expect(scene).toHaveAttribute('data-still', 'true')
    await expect(scene.locator('.film-screen>span')).toHaveCount(0)
    await expect(scene.locator('canvas')).toBeVisible()
    const choices = [story.first, story.second].map((q) => q.answer ?? q.options[1])
    const lines = dialogue(world, choices)
    for (const [shot, { who, text, request }] of lines.entries()) {
      await expect(scene).toHaveAttribute('data-shot', String(shot))
      await expect(scene).toHaveAttribute('data-speaker', who)
      await expect(scene.locator('h1')).toHaveText(heroes[who] + ' ' + text)
      if (request) {
        await expect(button(page, 'Дальше')).toHaveCount(0)
        await expect(scene.locator('[data-option]')).toHaveCount(request.options.length)
        if (request.answer) {
          await option(page, request.options.find((o) => o !== request.answer)!).click()
          await expect(scene.locator('h1')).toContainText(request.hint!)
          await expect(option(page, request.answer)).toHaveAttribute('data-hint', 'true')
          await tap(page, 'Повторить')
          await expect(scene.locator('h1')).toContainText(text)
          await expect(scene.locator('[data-hint=true]')).toHaveCount(0)
        } else await expect(button(page, 'Подсказка')).toHaveCount(0)
        await option(page, choices[shot === 2 ? 0 : 1]).click()
      } else if (shot < lines.length - 1) {
        await expect(scene.locator('[data-option]')).toHaveCount(0)
        await tap(page, 'Дальше')
      }
    }
    await tap(page, 'Другая история')
  }
  expect(errors).toEqual([])
})

test('Сок на заказ. Другой выбор меняет рисунок и ответ героя при повторе с начала', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await open(page)
  const film = duets.jobs
  await tap(page, film.title)
  const scene = page.locator('.duet')
  await expect(scene.locator('.film-screen > span')).toHaveCount(0)
  const picture = () =>
    scene.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.5))
  const start = await picture()
  const drinks = []
  for (const key of film.first.options) {
    await tap(page, 'Дальше')
    await tap(page, 'Дальше')
    await option(page, key).click()
    await expect(scene.locator('h1')).toContainText(film.first.replies[key])
    drinks.push(await picture())
    await tap(page, 'Дальше')
    await tap(page, 'Дальше')
    await option(page, 'bun').click()
    await tap(page, 'Дальше')
    await tap(page, 'Сначала')
    await expect(scene).toHaveAttribute('data-shot', '0')
    expect((await picture()) === start).toBe(true)
  }
  expect(new Set(drinks).size).toBe(2)
})

test('Разговор без сети. Два голоса, пауза, ожидание ответа и начало заново', async ({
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
  await open(page)
  await expect(page.getByLabel('С голосом')).toBeChecked()
  await tap(page, duets.farm.title)
  const scene = page.locator('.duet')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-lines', '1')
  await page.keyboard.press('Escape')
  const pause = page.getByRole('dialog', { name: 'Пауза' })
  await expect(pause).toBeVisible()
  await pause.getByLabel('Два варианта', { exact: false }).check()
  await tap(page, 'Продолжить')
  await expect(scene).toHaveAttribute('data-shot', '2', { timeout: 22000 })
  await expect(html).toHaveAttribute('data-lines', '4')
  await expect(scene.locator('[data-option]')).toHaveCount(2)
  await page.waitForTimeout(4300)
  await expect(scene).toHaveAttribute('data-shot', '2')
  await tap(page, 'Подсказка')
  await expect(html).toHaveAttribute('data-lines', '5')
  await option(page, 'carrot').click()
  await expect(scene.locator('h1')).toContainText(duets.farm.first.replies.carrot)
  await expect(html).toHaveAttribute('data-lines', '6')
  await tap(page, 'Выключить голос')
  await button(page, 'Дальше').focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(scene).toHaveAttribute('data-shot', '4')
  await tap(page, 'Дальше')
  await option(page, 'ball').click()
  await tap(page, 'Дальше')
  await tap(page, 'Сначала')
  await expect(scene).toHaveAttribute('data-shot', '0')
  await expect(scene.locator('[data-option]')).toHaveCount(0)
  await expect(html).toHaveAttribute('data-lines', '6')
})
