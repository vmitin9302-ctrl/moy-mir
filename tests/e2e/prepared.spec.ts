import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function observe(page: Page) {
  await page.addInitScript(() => {
    // Real decoding in the browser. No microphone, no replacement of play().
    Object.defineProperty(window.speechSynthesis, 'getVoices', { value: () => [] })
    const play = HTMLMediaElement.prototype.play
    const voices = new Set<HTMLMediaElement>()
    // Removing the src and calling load() can discard pending pause events.
    // Count native transitions to paused, including cancellation before 'ended'.
    const pause = HTMLMediaElement.prototype.pause
    HTMLMediaElement.prototype.pause = function () {
      const playing = voices.has(this) && !this.paused
      pause.call(this)
      if (playing && this.paused) {
        state.stops++
        voices.delete(this)
      }
    }
    const state = { starts: 0, overlaps: 0, stops: 0, position: 0, rate: 0 }
    Object.assign(window, { soundState: state })
    HTMLMediaElement.prototype.play = function () {
      if (this.src.startsWith('blob:')) {
        voices.add(this)
        this.addEventListener('playing', () => {
          state.starts++
          state.rate = this.playbackRate
          if ([...voices].filter((media) => !media.paused && !media.ended).length > 1) state.overlaps++
        })
        this.addEventListener('timeupdate', () => {
          state.position = Math.max(state.position, this.currentTime)
        })
        this.addEventListener('ended', () => {
          voices.delete(this)
        })
      }
      return play.call(this)
    }
  })
}
const read = (page: Page) => page.evaluate(() => ({ ...Reflect.get(window, 'soundState') }))

test('реальные встроенные записи звучат без системного голоса и замолкают при паузе', async ({
  page,
}) => {
  await observe(page)
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).click()
  await page.getByText('Открыть урок').click()
  await button(page, 'Начать урок').click()
  await button(page, 'Повторить инструкцию').click()
  await expect.poll(async () => (await read(page)).position).toBeGreaterThan(0.12)
  await button(page, 'Трактор Тоша').click()
  await button(page, 'Повторить инструкцию').click()
  await expect.poll(async () => (await read(page)).starts).toBeGreaterThanOrEqual(2)
  await button(page, 'Пауза и настройки').click()
  await expect.poll(async () => (await read(page)).stops).toBeGreaterThanOrEqual(2)
  await page.getByLabel('Скорость речи').selectOption('0.65')
  await button(page, 'Послушать Тошу').click()
  await expect.poll(async () => (await read(page)).rate).toBeCloseTo(0.65 / 0.9)
  await button(page, 'Остановить пример').click()
  await button(page, 'Продолжить').click()
  await button(page, 'Дальше').click()
  await button(page, 'Повторить инструкцию').click()
  await expect(button(page, 'Остановить озвучку')).toBeVisible()
  await button(page, 'Пауза и настройки').click()
  await button(page, 'Выйти из урока').click()
  await expect
    .poll(async () => {
      const { stops, starts } = await read(page)
      return stops >= starts
    })
    .toBeTruthy()
  expect((await read(page)).overlaps).toBe(0)
})

test.describe('смена задания во время загрузки', () => {
  test.use({ serviceWorkers: 'block' })
  test('опоздавшая запись не возобновится после ухода', async ({ page }) => {
    await observe(page)
    let pending!: () => void
    const response = new Promise<void>((done) => {
      pending = done
    })
    let requested = false
    await page.route(/voice-course-harvest[^/]*\.bin/, async (route) => {
      requested = true
      await response
      await route.continue().catch(() => {})
    })
    try {
      await page.goto('/')
      await page.getByRole('button', { name: /^Учитель/ }).click()
      await page.getByText('Открыть урок').click()
      await button(page, 'Начать урок').click()
      await button(page, 'Повторить инструкцию').click()
      await expect.poll(() => requested).toBe(true)
      await button(page, 'Пауза и настройки').click()
      await button(page, 'Выйти из урока').click()
      pending()
      await page.waitForTimeout(500)
      expect((await read(page)).starts).toBe(0)
    } finally {
      pending()
    }
  })
})

test('быстрая просьба декодируется в офлайне при отсутствии системного голоса', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  await observe(page)
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Повторить без сети').click()
  await button(page, 'Пауза и настройки').click()
  await page.getByText('Карточки общения', { exact: true }).click()
  await button(page, 'Я хочу пить').click()
  await expect.poll(async () => (await read(page)).position).toBeGreaterThan(0.04)
  await button(page, 'Стоп').click()
  await expect.poll(async () => (await read(page)).starts).toBeGreaterThanOrEqual(2)
  await button(page, 'Закрыть карточки').click()
  expect((await read(page)).overlaps).toBe(0)
})
