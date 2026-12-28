import { expect, test, type Page } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 1536, height: 864 } })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function start(page: Page, topic?: string) {
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).tap()
  if (topic) {
    await button(page, 'Все уроки').tap()
    await button(page, topic).tap()
  }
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
    if (!choice) {
      await expect(page.locator('.farm-world')).toHaveAttribute('data-live', 'true', { timeout: 15000 })
      await page.waitForTimeout(2200)
    }
    await page.screenshot({ path: 'test-results/board-' + id + '.png' })
    await button(page, answer).tap()
    await expect(button(page, 'Дальше')).toBeEnabled()
    await button(page, 'Повторить задание').press('Enter')
    await expect(button(page, 'Дальше')).toBeDisabled()
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (!choice) {
      for (const width of [1920, 360, 1366, 390]) {
        await page.setViewportSize({ width, height: width > 960 ? 864 : 812 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await expect(button(page, answer)).toBeInViewport({ ratio: 0.99 })
      }
      await button(page, answer).tap()
      await expect(button(page, 'Дальше')).toBeEnabled()
    }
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

test('Доска 4:3 и 4K · смена стороны и повторные касания', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await start(page, 'Счёт')
  const left = page.getByRole('checkbox', { name: 'Кнопка «Дальше» слева' })
  await left.check()
  await button(page, 'Продолжить').tap()
  const ball = button(page, 'Мяч 1')
  await expect(ball).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const point = await ball.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return [x + width / 2, y + height / 2] as const
  })
  await page.touchscreen.tap(point[0], point[1])
  await page.touchscreen.tap(point[0], point[1])
  await expect(ball).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Мяч 2').tap()
  await expect(page.locator('.toy-rack b')).toHaveText(['1', '2'])

  for (const [width, height, side] of [
    [1024, 768, 'left'],
    [3840, 2160, 'right'],
  ] as const) {
    if (side === 'right') {
      await page.setViewportSize({ width, height })
      await button(page, 'Пауза и настройки').tap()
      await left.uncheck()
      await button(page, 'Продолжить').tap()
    }
    const next = await button(page, 'Дальше').boundingBox()
    expect(next).not.toBeNull()
    if (side === 'left') expect(next!.x).toBeLessThan(width * 0.1)
    else expect(next!.x + next!.width).toBeGreaterThan(width * 0.9)
    const controls = await page.locator('.mm-bar button, .mm-paper button').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height, top, left, right, bottom } = node.getBoundingClientRect()
        return { width, height, top, left, right, bottom }
      }),
    )
    for (const hit of controls) {
      expect(Math.min(hit.width, hit.height)).toBeGreaterThanOrEqual(width === 1024 ? 64 : 124)
      expect(Math.min(hit.left, hit.top)).toBeGreaterThanOrEqual(0)
      expect(hit.right).toBeLessThanOrEqual(width)
      expect(hit.bottom).toBeLessThanOrEqual(height)
    }
    await page.screenshot({ path: 'test-results/board-' + side + '-' + width + '.png' })
  }
  await button(page, 'Цифра 2').tap()
  await expect(button(page, 'Дальше')).toBeEnabled()
})
