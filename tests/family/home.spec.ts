import { expect, test, type Page } from '@playwright/test'
import { duets } from '../../content/lessons/duets'

const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const pick = (page: Page, key: string) => page.locator('[data-option="' + key + '"]').click()

test('Без входа и школьных API. Все 12 историй, выбор и повтор, местная история без ответов', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    const url = new URL(req.url())
    if (url.protocol === 'blob:' || url.protocol === 'data:') return
    if (
      url.origin !== 'http://127.0.0.1:5196' ||
      url.pathname.startsWith('/api/') ||
      url.pathname === '/school'
    )
      errors.push(url.href)
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('body')).not.toContainText(/войти|школа|учитель|кабинет|дневник/i)
  await expect(page.getByRole('button', { name: 'Включить голос' })).toBeVisible()
  for (const [i, story] of Object.values(duets).entries()) {
    await page.setViewportSize(i % 2 ? { width: 390, height: 844 } : { width: 780, height: 360 })
    await expect(page.locator('.fam-copy h1')).toHaveText(story.title)
    await tap(page, 'Начать вместе')
    await expect(page.locator('.duet canvas')).toBeVisible()
    await tap(page, 'Дальше')
    for (const q of [story.first, story.second]) {
      await tap(page, 'Дальше')
      await expect(page.locator('.duet h1')).toContainText(q.ask)
      await expect(page.locator('[data-option]')).toHaveCount(2)
      const key = q.answer ?? q.options[1]
      await pick(page, key)
      await expect(page.locator('.duet h1')).toContainText(q.replies[key])
      await tap(page, 'Дальше')
    }
    await expect(page.locator('.duet h1')).toContainText(story.ending)
    await tap(page, 'Домой')
  }
  await page.reload()
  await tap(page, 'Родителям')
  await expect(page.locator('.fam-parent h3')).toContainText('12 из 12')
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mm:family:v1:stories')!)),
  ).toEqual(Object.keys(duets))
  await tap(page, 'Очистить список мультуроков')
  await tap(page, 'Отмена')
  await expect(page.locator('.fam-parent li')).toHaveCount(12)
  await tap(page, 'Очистить список мультуроков')
  await tap(page, 'Очистить')
  await tap(page, 'Готово')
  await page.reload()
  await tap(page, 'Родителям')
  await expect(page.locator('.fam-parent h3')).toContainText('0 из 12')
  expect(errors).toEqual([])
})

test('Домашние настройки, прерванное занятие, голос без сети и системного синтеза', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('playing', () => (document.documentElement.dataset.playing = 'true'), {
        once: true,
      })
      return play.call(this)
    }
  })
  await page.goto('/')
  await tap(page, 'Родителям')
  await page.getByLabel('Без анимации').check()
  await page.getByLabel('Два варианта', { exact: false }).uncheck()
  await expect(page.getByRole('status')).toContainText('Всё готово', { timeout: 45000 })
  await context.setOffline(true)
  await page.reload()
  await tap(page, 'Начать вместе')
  await expect(page.locator('.duet')).toHaveAttribute('data-still', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-playing', 'true')
  await tap(page, 'Дальше')
  await tap(page, 'Дальше')
  await expect(page.locator('[data-option]')).toHaveCount(3)
  await tap(page, 'Домой')
  await tap(page, 'Родителям')
  await expect(page.locator('.fam-parent h3')).toContainText('0 из 12')
  await tap(page, 'Готово')
  await tap(page, 'Выключить голос')
  await page.reload()
  await tap(page, 'Мультики')
  await expect(page.getByLabel('С голосом')).not.toBeChecked()
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
  await tap(page, 'Смотри и повторяй')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
  await tap(page, 'Назад')
  await tap(page, 'Карточки общения')
  await expect(page.getByRole('dialog', { name: 'Карточки общения' })).toBeVisible()
  await tap(page, 'Закрыть карточки')
})

test('Прописи, игры и домашние уроки доступны без кабинета', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await tap(page, 'Прописи')
  await tap(page, 'Дождик')
  await expect(page.locator('.aw-ink path')).toHaveCSS('visibility', 'visible')
  await tap(page, 'Вместе')
  await expect(page.locator('.aw-bubble')).toContainText('в воздухе')
  await tap(page, 'Теперь я')
  await tap(page, 'Готово')
  await expect(page.locator('h1')).toHaveText('Мостик')
  await tap(page, 'К образцам')
  await tap(page, 'Назад')
  await tap(page, 'Игры по шагам')
  await expect(page.getByLabel('Длина игры')).toHaveValue('3')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
  await page.locator('.sg-shelf button').first().click()
  await expect(page.locator('.sg-work')).toBeVisible()
  await tap(page, 'Все игры')
  await tap(page, 'Назад')
  await tap(page, 'Остров уроков')
  await expect(page.locator('.arch-place')).toHaveCount(12)
  await tap(page, 'Весёлая ферма')
  await tap(page, 'Поможем Тоше собрать урожай')
  await tap(page, 'Пауза и настройки')
  await tap(page, 'Выйти из урока')
  await tap(page, 'Назад')
  await expect(page.locator('.fam-copy h1')).toHaveText(duets.farm.title)
})
