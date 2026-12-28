import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { createSchool } from './fixture'
import { wave } from '../../packages/lesson-engine/personal'

test('Конструктор · фото, импорт, запись голоса и повторное открытие', async ({ page }) => {
  const invite = await createSchool('Киноклуб')
  const code = await invite('media.teacher', 'teacher')
  const password = randomUUID()
  const label = (name: string) => page.getByLabel(name, { exact: true })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const click = async (...names: string[]) => {
    for (const name of names) await button(name).click()
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const ctx = new AudioContext()
        const destination = ctx.createMediaStreamDestination()
        const osc = ctx.createOscillator()
        osc.connect(destination)
        osc.start()
        await ctx.resume()
        const track = destination.stream.getAudioTracks()[0]
        const stop = track.stop.bind(track)
        document.body.dataset.mic = 'active'
        track.stop = () => {
          stop()
          void ctx.close()
          document.body.dataset.mic = track.readyState
        }
        return destination.stream
      },
    })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this)
      if (this.src.startsWith('data:audio/wav')) document.body.dataset.voice = 'playing'
    }
  })
  await page.goto('/school')
  await click('Первый вход')
  await label('Код приглашения').fill(code)
  await label('Новый пароль').fill(password)
  await label('Повторите пароль').fill(password)
  await click('Активировать', 'Ещё', 'Конструктор', 'На старт!')
  const title = 'Фото и звук на старте'
  const description = 'Логотип на светлом фоне'
  const editor = page.locator('.scene-media')
  const audio = editor.locator('audio')
  const preview = page.locator('.custom-lesson')
  await label('Название урока').fill(title)
  await label('Фотография сцены').setInputFiles({
    name: 'mark.png',
    mimeType: 'image/png',
    buffer: await sharp('apps/web/public/mark.svg').resize(700).png().toBuffer(),
  })
  await expect(editor.locator('img')).toBeVisible()
  await click('Предпросмотр')
  await expect(page.locator('.builder [role="alert"]')).toContainText('описание фотографии')
  await label('Описание фотографии').fill(description)
  await label('Аудиофайл сцены').setInputFiles({
    name: 'sample.wav',
    mimeType: 'audio/wav',
    buffer: Buffer.from(wave(Buffer.alloc(3200).toString('base64')).split(',')[1], 'base64'),
  })
  await expect(audio).toBeVisible()
  await click('Убрать запись сцены', 'Записать голос')
  await expect(button('Сохранить урок')).toBeDisabled()
  await click('Отменить запись')
  await expect(page.locator('body')).toHaveAttribute('data-mic', 'ended')
  await expect(audio).toHaveCount(0)
  await click('Записать голос')
  await page.getByRole('button', { name: /Остановить запись · [1-9]/ }).click()
  await expect(page.locator('body')).toHaveAttribute('data-mic', 'ended')
  await expect(audio).toBeVisible()
  await expect
    .poll(() => audio.evaluate((node) => (node as HTMLAudioElement).duration))
    .toBeGreaterThan(0.5)
  const recording = await audio.getAttribute('src')
  await page.setViewportSize({ width: 375, height: 820 })
  expect(await editor.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  await page.setViewportSize({ width: 1366, height: 850 })
  await editor.screenshot({ path: 'test-results/scene-media.png' })
  await click('Сцена 2')
  await expect(editor.locator('audio,img')).toHaveCount(0)
  await click('Сцена 1', 'Предпросмотр')
  const photo = preview.getByAltText(description)
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBe(512)
  await click('Голос педагога')
  await expect(page.locator('body')).toHaveAttribute('data-voice', 'playing')
  await page.screenshot({ path: 'test-results/scene-preview.png' })
  await click('Закрыть просмотр', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await page.reload()
  await click('Ещё', 'Конструктор')
  await page
    .locator('.build-item')
    .filter({ hasText: title })
    .getByRole('button', { name: 'Изменить', exact: true })
    .click()
  await expect(label('Описание фотографии')).toHaveValue(description)
  await expect(editor.getByAltText(description)).toBeVisible()
  await expect(audio).toBeVisible()
  expect((await audio.getAttribute('src')) === recording).toBe(true)
  await click('Предпросмотр', 'Голос педагога')
  await expect(page.locator('body')).toHaveAttribute('data-voice', 'playing')
  await expect(photo).toBeVisible()
  await click('Закрыть просмотр', 'Убрать фото сцены', 'Убрать запись сцены', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await expect(editor.locator('audio,img')).toHaveCount(0)
})
