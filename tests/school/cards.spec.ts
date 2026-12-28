import sharp from 'sharp'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

test('Фото и запись с синтетического микрофона в личной карточке', async ({ page }) => {
  const invite = await createSchool('Облако', true)
  const teacher = await invite('card.teacher', 'teacher', '0,1')

  const password = randomUUID()
  const label = (name: string) => page.getByLabel(name, { exact: true })
  const click = async (...items: string[]) => {
    for (const name of items) await page.getByRole('button', { name, exact: true }).click()
  }
  async function enter(code: string) {
    await click('Первый вход')
    await label('Код приглашения').fill(code)
    await label('Новый пароль').fill(password)
    await label('Повторите пароль').fill(password)
    await click('Активировать')
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const ctx = new AudioContext()
        const out = ctx.createMediaStreamDestination()
        const osc = ctx.createOscillator()
        osc.connect(out)
        osc.start()
        await ctx.resume()
        return out.stream
      },
    })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this)
      if (this.src.startsWith('data:audio/wav')) document.body.dataset.sound = 'played'
    }
  })
  await page.goto('/school')
  await enter(teacher)
  await click('Ещё', 'Личные карточки')
  await label('Фраза карточки').fill('Хочу на прогулку')
  await label('Выбрать фотографию').setInputFiles({
    name: 'sun.png',
    mimeType: 'image/png',
    buffer: await sharp('apps/web/public/mark.svg').resize(640).png().toBuffer(),
  })
  await expect(page.getByAltText('Предпросмотр фотографии')).toBeVisible()
  await page.setViewportSize({ width: 360, height: 800 })
  const audio = page.locator('.card-editor audio')
  const { wave } = await import('../../packages/lesson-engine/personal')
  await label('Выбрать аудиофайл').setInputFiles({
    name: 'sample.wav',
    mimeType: 'audio/wav',
    buffer: Buffer.from(wave(Buffer.alloc(3200).toString('base64')).split(',')[1], 'base64'),
  })
  await expect(audio).toBeVisible()
  expect(await page.locator('.card-editor').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await click('Убрать запись')
  await page.setViewportSize({ width: 1280, height: 720 })
  await click('Записать голос')
  await page.getByRole('button', { name: /Остановить запись · [1-9]/ }).click()
  await expect(page.locator('.card-editor audio')).toBeVisible()
  await page.locator('.card-editor').screenshot({ path: 'test-results/cards-editor.png' })
  await click('Сохранить карточку')
  await expect(page.locator('.saved-card')).toContainText('Хочу на прогулку')
  await page.reload()
  await click('Ещё', 'Личные карточки')
  await expect(page.locator('.saved-card')).toContainText('Хочу на прогулку')
  await click('Илья')
  await expect(page.locator('.card-editor h3')).toContainText('0 из 12')
  await click('Даша')
  await expect(page.locator('.saved-card')).toContainText('Хочу на прогулку')
  await click('Дневник')
  await page.getByText('Открыть урок').click()
  await click('Начать урок', 'Пауза и настройки', 'Карточки общения', 'Мои карточки', 'Хочу на прогулку')
  await expect(page.locator('.aac-photo')).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-sound', 'played')
  await page.screenshot({ path: 'test-results/personal-cards.png' })
})
