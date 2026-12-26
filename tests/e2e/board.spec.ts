import { expect, test, type Page } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 1536, height: 864 } })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function start(page: Page, topic?: string) {
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).tap()
  if (topic) await button(page, topic).tap()
  await page.getByText('Открыть урок').tap()
  await button(page, 'Начать урок').tap()
  await button(page, 'Пауза и настройки').tap()
  await page.getByLabel('Режим доски', { exact: true }).check()
}

for (const [choice, answer, id] of [
  [undefined, 'Красное яблоко', 'farm'],
  ['Фигуры', 'Круг', 'shapes'],
] as const) {
  test('Сенсорная доска · ' + id, async ({ page }) => {
    await start(page, choice)
    await button(page, 'Продолжить').tap()
    if (!choice) await button(page, 'Дальше').tap()
    await expect(page.locator('.mm-lesson')).toHaveAttribute('data-board', 'true')
    await expect(button(page, answer)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const controls = await page.locator('.mm-bar button').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height, top, bottom } = node.getBoundingClientRect()
        return { width, height, top, bottom }
      }),
    )
    for (const hit of controls) {
      expect(hit.width).toBeGreaterThanOrEqual(64)
      expect(hit.height).toBeGreaterThanOrEqual(64)
      expect(hit.top).toBeGreaterThan(650)
      expect(hit.bottom).toBeLessThanOrEqual(864)
    }
    await page.screenshot({ path: 'test-results/board-' + id + '.png' })
    await button(page, answer).tap()
    await expect(button(page, 'Дальше')).toBeEnabled()
    await button(page, 'Повторить задание').press('Enter')
    await expect(button(page, 'Дальше')).toBeDisabled()
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('Карточки общения · собранная фраза, выбор голоса и избранное', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    })
    Object.defineProperties(window.speechSynthesis, {
      getVoices: {
        value: () => [
          { lang: 'ru', localService: false, voiceURI: 'cloud', name: 'Онлайн' },
          { lang: 'ru-RU', localService: true, voiceURI: 'local', name: 'Местный' },
        ],
      },
      speak: {
        value: (s: SpeechSynthesisUtterance) => {
          document.body.dataset.spoken = s.voice?.voiceURI + '/' + s.text
        },
      },
      cancel: {
        value: () => {
          delete document.body.dataset.spoken
        },
      },
    })
  })
  await start(page)
  const tap = async (...names: string[]) => {
    for (const name of names) await button(page, name).tap()
  }
  await tap('Карточки общения', 'Составить фразу')
  await expect(button(page, 'рисовать')).toBeDisabled()
  await tap('Я хочу', 'рисовать', 'Добавить в избранное')
  const status = page.locator('.mm-aac [role=status]')
  await expect(status).toHaveText('Я хочу рисовать')
  await expect(page.locator('body')).toHaveAttribute('data-spoken', 'local/Я хочу рисовать')
  await page.screenshot({ path: 'test-results/aac-compose.png' })
  await tap('Убрать действие', 'Отдых', 'попить воды')
  await expect(status).toHaveText('Я хочу попить воды')
  await tap('Озвучивать карточки', 'Избранное', 'Я хочу рисовать')
  await expect(status).toHaveText('Я хочу рисовать')
  await expect(page.locator('body')).not.toHaveAttribute('data-spoken')
  await tap('Убрать из избранного', 'Очистить фразу')
  await expect(button(page, 'Я хочу рисовать')).toHaveCount(0)
  await tap('Закрыть карточки', 'Продолжить')
  await expect(page.locator('.mm-aac')).not.toBeVisible()
})
