import { expect, test } from '@playwright/test'
import { library, worlds } from '../../content/lessons/library'

test('PWA · выборочная установка, полная загрузка и новая сцена после потери сети', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  test.setTimeout(100000)
  const quest = library.find((s) => s.draft && s.hero === 'iskorka')!
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  const paths = async () =>
    page.evaluate(async () =>
      Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname),
        ),
      ),
    )
  const installed = (await paths()).flat()
  expect(installed.some((s) => s.includes('/iskorka-') && s.endsWith('.webp'))).toBe(true)
  expect(installed.some((s) => s.includes('/voice-steps-'))).toBe(true)
  expect(installed.some((s) => s.includes('/voice-writing-'))).toBe(true)
  expect(installed.some((s) => s.includes('/voice-cartoons-'))).toBe(true)
  expect(installed.some((s) => s.includes('/voice-course-' + quest.id + '-'))).toBe(false)
  await page.locator('details.mobile-options summary').click()
  await tap('Сохранить все уроки')
  await expect(page.getByText(/Все 100 уроков сохранены/)).toBeVisible({ timeout: 60000 })
  const all = (await paths()).flat()
  expect(all.some((s) => s.includes('/voice-course-' + quest.id + '-'))).toBe(true)
  expect(all.some((s) => s.endsWith('.glb'))).toBe(false)
  expect((await paths()).flat().some((s) => s.startsWith('/api/'))).toBe(false)
  await context.setOffline(true)
  await page.reload()
  await tap('Остров приключений')
  await tap(worlds[quest.worldId])
  await tap(quest.title)
  const scene = page.locator('.pilot-world')
  await expect(scene).toHaveAttribute('data-live', 'true', { timeout: 20000 })
  for (const [width, height] of [
    [360, 800],
    [844, 390],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await expect(scene).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
    await page.screenshot({ path: 'test-results/pilot-mobile-' + width + '.png', fullPage: true })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: /^Рассмотреть предмет/ }).click()
  await tap('Пауза и настройки')
  await page.getByText('Без анимации', { exact: true }).click()
  await tap('Продолжить')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(scene.locator('img')).toHaveCount(3)
})
