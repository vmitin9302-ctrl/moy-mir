import { test, expect } from '@playwright/test'
test('отрисовка фермы и режим паузы', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const meshes: string[] = []
  page.on('request', (r) => {
    if (/\.gl[bt]f?($|\?)/.test(r.url())) meshes.push(r.url())
  })
  await page.addInitScript(() => {
    const ctx = CanvasRenderingContext2D.prototype
    const clear = ctx.clearRect
    ctx.clearRect = function (...args) {
      if (this.canvas.closest('.farm-world')) performance.mark('farm-clear')
      clear.apply(this, args)
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).click()
  await page.getByRole('button', { name: /^Весёлая ферма/ }).click()
  await page.getByText('Начать урок').click()
  await expect(page.locator('.farm-world canvas[data-render="2d"]')).toBeVisible()
  expect(meshes).toEqual([])
  await page.waitForTimeout(1000)
  const frames = await page.evaluate(async () => {
    performance.clearMarks('farm-clear')
    const start = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 3000))
    return (performance.getEntriesByName('farm-clear').length * 1000) / (performance.now() - start)
  })
  console.log('Canvas 2D frames/s', frames.toFixed(1))
  expect(frames).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Пауза и настройки' }).click()
  await page.waitForTimeout(200)
  await page.evaluate(() => performance.clearMarks())
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => performance.getEntriesByName('farm-clear').length)).toBe(0)
})
