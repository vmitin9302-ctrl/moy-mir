import { test, expect, type Page } from '@playwright/test'
// Force model requests past the offline cache for the deliberate failure test.
test.use({ serviceWorkers: 'block' })
async function rocket(page: Page) {
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await tap('Остров приключений')
  await tap('Космическая станция')
  await tap('Полетим к звёздам')
  await expect(page.getByRole('button', { name: 'Круг', exact: true })).toBeVisible()
  return tap
}

test('Смена качества и потеря контекста сохраняют собранную часть ракеты', async ({ page }) => {
  const tap = await rocket(page)
  const layer = page.locator('.lesson-world canvas')
  const stage = page.locator('.adventure-stage')
  await expect(stage).toHaveAttribute('data-live', 'true', { timeout: 20000 })
  await tap('Лисёнок Лучик')
  await expect(stage.getByRole('status')).toContainText('Лучик.')
  await tap('Трактор Тоша')
  await expect(stage.getByRole('status')).toContainText('Тоша.')
  await tap('Круг')
  await expect(stage.locator('.rocket-box svg')).toHaveAttribute('data-figure', 'rocket1')
  await expect(layer).toHaveAttribute('data-subject', 'rocket1')
  await tap('Пауза и настройки')
  await page.getByText('Графика и движение').click()
  for (const quality of ['low', 'medium', 'high']) {
    await page.getByLabel('Качество графики').selectOption(quality)
    await expect(layer).toHaveAttribute('data-quality', quality, { timeout: 15000 })
    await expect(stage).toHaveAttribute('data-live', 'true', { timeout: 15000 })
    await expect(page.locator('canvas')).toHaveCount(1)
  }
  await tap('Продолжить')
  await layer.evaluate((el) => {
    const gl = (el as HTMLCanvasElement).getContext('webgl2')!
    gl.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await expect(stage).toHaveAttribute('data-live', 'false')
  await expect(stage.locator('.workshop-backdrop')).toBeVisible()
  await tap('Дальше')
  await tap('Квадрат')
  await expect(stage.locator('.rocket-box svg')).toHaveAttribute('data-figure', 'rocket2')
})

for (const mode of ['отключена анимация', 'нет WebGL', 'нет файла модели']) {
  test('Задание доступно, если ' + mode, async ({ page }) => {
    if (mode === 'отключена анимация') await page.emulateMedia({ reducedMotion: 'reduce' })
    if (mode === 'нет WebGL')
      await page.addInitScript(() =>
        Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
      )
    if (mode === 'нет файла модели') {
      await page.route(/rocket0[^/]*\.glb/, (route) => route.abort())
    }
    const failed =
      mode === 'нет файла модели'
        ? page.waitForEvent('requestfailed', { predicate: (r) => /rocket0[^/]*\.glb/.test(r.url()) })
        : null
    const tap = await rocket(page)
    if (failed) await failed
    else await expect(page.locator('.lesson-world')).toHaveCount(0)
    await expect(page.locator('.adventure-stage')).toHaveAttribute('data-live', 'false')
    await tap('Круг')
    await expect(page.getByRole('button', { name: 'Дальше' })).toBeEnabled()
  })
}

test('Ракета и кнопки героев помещаются в экран от телефона до 4К', async ({ page }) => {
  await rocket(page)
  const stage = page.locator('.adventure-stage')
  await expect(stage).toHaveAttribute('data-live', 'true', { timeout: 20000 })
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
        new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        ),
    )
    await expect(page.locator('.world-fox')).toBeInViewport({ ratio: 0.94 })
    await expect(page.locator('.rocket-box')).toBeInViewport()
    if (width <= 390) {
      await expect(page.locator('.world-tractor')).toHaveAttribute('hidden', '')
      await expect(page.locator('.world-tractor')).toBeHidden()
      await expect(page.getByRole('button', { name: 'Трактор Тоша' })).toHaveCount(0)
    } else if (width >= 1366) {
      await expect(page.getByRole('button', { name: 'Трактор Тоша' })).toBeVisible()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await expect(stage).toHaveAttribute('data-live', 'true')
    await page.screenshot({ path: 'test-results/world' + width + '.png' })
  }
})
