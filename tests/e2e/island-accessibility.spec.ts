import { test, expect, type Page } from '@playwright/test'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

test('Крупные картинки и контраст острова работают при выборе с клавиатуры', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    localStorage.setItem('mm:preferences:v1:school:demo-island', JSON.stringify({ theme: 'contrast' })),
  )
  await page.goto('/')
  await button(page, 'Остров приключений').click()
  const tile = button(page, 'Весёлая ферма')
  const icon = tile.locator('svg')
  await expect(icon).toBeVisible()
  const initialSize = await icon.evaluate((el) => el.getBoundingClientRect().width)
  await page.keyboard.press('Tab')
  await tile.focus()
  await expect(tile).toBeFocused()
  await expect(tile).toHaveCSS('background-color', 'rgb(255, 228, 137)')
  await expect(tile.locator('span')).toHaveCSS('color', 'rgb(16, 44, 68)')
  await tile.press('Enter')
  await page.keyboard.press('Escape')
  await button(page, 'Пауза и настройки').click()
  await page.getByText('Графика и движение').click()
  const quality = page.getByLabel('Качество графики')
  await expect(quality).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(quality).toHaveCSS('color', 'rgb(16, 44, 68)')
  await page.getByLabel('Увеличить картинки').check()
  await button(page, 'Продолжить').click()
  await expect
    .poll(() => icon.evaluate((el) => el.getBoundingClientRect().width))
    .toBeGreaterThan(initialSize)
  await expect(page.locator('.arch-list .arch-place')).toHaveCount(12)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('Карточки общения на острове и в театре хранят только два флага в профиле', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await button(page, 'Остров приключений').click()
  await button(page, 'Остров спокойствия').click({ timeout: 20000 })
  await button(page, 'Карточки общения').click()
  const audio = button(page, 'Озвучивать карточки')
  const large = button(page, 'Крупнее')
  await audio.click()
  await large.click()
  await button(page, 'Да').click()
  await button(page, 'Добавить в избранное').click()
  await button(page, 'Закрыть карточки').click()
  await button(page, 'Театр героев').click()
  await button(page, 'Карточки общения').click()
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  await expect(large).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Избранное').click()
  await expect(page.getByText('Выбери фразу и нажми звёздочку рядом с ней.')).toBeVisible()
  await page.keyboard.press('Escape')
  await button(page, 'Назад').click()
  await page.reload()
  await button(page, 'Остров приключений').click()
  await button(page, 'Пауза и настройки').click()
  await button(page, 'Карточки общения').click()
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  await expect(large).toHaveAttribute('aria-pressed', 'true')
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('mm:preferences:v1:school:demo-island:aac')!),
    ),
  ).toEqual({ audio: false, large: true })
})

test('На общей доске настройки общения не переходят от одного ребёнка к другому', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [child, muted] of [
    ['Аня', false],
    ['Миша', false],
    ['Аня', true],
  ] as const) {
    await page.goto('/')
    await page.getByRole('button', { name: /^Учитель/ }).click()
    await button(page, child).click()
    await page.getByText('Открыть урок').click()
    await button(page, 'Начать урок').click()
    await button(page, 'Пауза и настройки').click()
    await button(page, 'Карточки общения').click()
    const audio = button(page, 'Озвучивать карточки')
    await expect(audio).toHaveAttribute('aria-pressed', String(!muted))
    if (child === 'Аня' && !muted) await audio.click()
  }
})
