import { test, expect } from '@playwright/test'
test('отрисовка фермы и режим паузы', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    const api = WebGL2RenderingContext.prototype
    const clear = api.clear
    api.clear = function (mask) {
      if (mask & this.COLOR_BUFFER_BIT && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
        performance.mark('farm-clear')
      return clear.call(this, mask)
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).click()
  await page.getByRole('button', { name: /^Весёлая ферма/ }).click()
  const models = ['luchik', 'tosha'].map((id) =>
    page.waitForResponse((r) => r.url().includes(id) && r.url().includes('.glb') && r.ok()),
  )
  await page.getByText('Начать урок').click()
  await Promise.all(models)
  await page.waitForTimeout(1000)
  const frames = await page.evaluate(async () => {
    performance.clearMarks('farm-clear')
    const start = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 3000))
    return (performance.getEntriesByName('farm-clear').length * 1000) / (performance.now() - start)
  })
  console.log('WebGL main framebuffer clears/s', frames.toFixed(1))
  expect(frames).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Пауза и настройки' }).click()
  await page.waitForTimeout(200)
  await page.evaluate(() => performance.clearMarks())
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => performance.getEntriesByName('farm-clear').length)).toBe(0)
})
