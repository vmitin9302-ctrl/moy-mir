import { test, expect, type Page } from '@playwright/test'
import { library } from '../../content/lessons/library'
const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test('На острове открываются все 100 уроков, режим графики сохраняется после выхода', async ({
  page,
}) => {
  test.setTimeout(85000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await expect(page.locator('.arch-map canvas')).toBeVisible({ timeout: 15000 })
  const places = page.locator('.arch-place')
  await expect(places).toHaveCount(12)
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await page.screenshot({ path: 'test-results/island' + width + '.png', fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  const found: string[] = []
  for (const place of await places.all()) {
    await place.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    found.push(...(await page.locator('.arch-start strong').allTextContents()))
    await page.keyboard.press('Escape')
  }
  expect(found.sort()).toEqual(library.map((l) => l.title).sort())
  await tap(page, 'Карточки')
  await expect(page.locator('.arch-list .arch-place')).toHaveCount(12)
  await tap(page, 'Карта')
  await tap(page, 'Весёлая ферма')
  await tap(page, 'Поможем Тоше собрать урожай')
  await expect(page.locator('.farm-world')).toHaveAttribute('data-live', 'true', { timeout: 20000 })
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '8')
  await page.waitForTimeout(2280)
  await page.screenshot({ path: 'test-results/greeting.png' })
  await tap(page, 'Дальше')
  await page.waitForTimeout(1220)
  await page.screenshot({ path: 'test-results/orchard.png' })
  await tap(page, 'Красное яблоко')
  await page.waitForTimeout(840)
  await page.screenshot({ path: 'test-results/basket.png' })
  await tap(page, 'Пауза и настройки')
  await page.getByText('Графика и движение').click()
  await page.getByLabel('Качество графики').selectOption('minimal')
  await page.getByLabel('Без фонового движения').check()
  await page.getByLabel('Фоновые эффекты').uncheck()
  await expect(page.locator('.farm-layer canvas')).toHaveCount(0)
  await tap(page, 'Выйти из урока')
  await expect(page.locator('.arch-list .arch-place')).toHaveCount(12)
  await tap(page, 'Назад')
  await tap(page, 'Остров приключений')
  await expect(page.locator('.arch-map')).toHaveCount(0)
  await tap(page, 'Космическая станция')
  await tap(page, 'Полетим к звёздам')
  await expect(page.locator('.workshop-backdrop')).toHaveCount(0)
  await tap(page, 'Круг')
  await expect(page.getByRole('button', { name: 'Дальше' })).toBeEnabled()
  expect(errors).toEqual([])
})
test('Без WebGL остров и ферма остаются интерактивными', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await expect(page.locator('.arch-map .arch-place')).toHaveCount(12)
  await tap(page, 'Весёлая ферма')
  await tap(page, 'Поможем Тоше собрать урожай')
  await tap(page, 'Дальше')
  await expect(page.locator('canvas[data-render="2d"]')).toHaveCount(1)
  await tap(page, 'Красное яблоко')
  await expect(page.getByText(/Верно! Это красное яблоко/)).toBeVisible()
})

test('Уроки освобождают холсты, навигация с клавиатуры работает без фонового движения', async ({
  page,
}) => {
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await tap(page, 'Пауза и настройки')
  await page.getByText('Графика и движение').click()
  await page.getByLabel('Фоновые эффекты').uncheck()
  await page.getByLabel('Без фонового движения').check()
  await tap(page, 'Продолжить')
  for (let i = 0; i < 3; i++) {
    const place = page.getByRole('button', { name: 'Весёлая ферма', exact: true })
    await place.focus()
    await place.press('Enter')
    await tap(page, 'Поможем Тоше собрать урожай')
    await expect(page.locator('.farm-world')).toHaveAttribute('data-live', 'true', { timeout: 15000 })
    await expect(page.locator('canvas')).toHaveCount(1)
    await tap(page, 'Пауза и настройки')
    await page.getByText('Графика и движение').click()
    await expect(page.getByLabel('Фоновые эффекты')).not.toBeChecked()
    await expect(page.getByLabel('Без фонового движения')).toBeChecked()
    await tap(page, 'Выйти из урока')
    await expect(page.locator('.arch-map canvas')).toHaveCount(1)
    await expect(page.locator('canvas')).toHaveCount(1)
  }
  await tap(page, 'Карточки')
  await expect(page.locator('canvas')).toHaveCount(0)
})
