import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function openTheatre(page: Page) {
  await page.goto('/')
  await button(page, 'Остров приключений').click()
  const rest = button(page, 'Остров спокойствия')
  await expect(rest).toBeVisible({ timeout: 20000 })
  await rest.click()
  await button(page, 'Театр героев').click()
  await expect(page.getByRole('heading', { name: 'Театр героев' })).toBeVisible()
}

test('Театр · два персонажа, пауза, выбор кадра и выход', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await openTheatre(page)
  const scene = page.locator('.theatre-canvas[data-ready=true]')
  const slider = page.getByRole('slider', { name: 'Кадр движения' })
  const tap = async (name: string) => button(page, name).click()
  await expect(scene).toBeVisible({ timeout: 20000 })
  await expect(slider).toBeDisabled()
  await expect(page.locator('[data-clip]')).toHaveCount(23)
  await tap('Хлопки')
  await tap('Пауза')
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue('1')
  await tap('Продолжить')
  await expect(button(page, 'Повторить')).toBeVisible({ timeout: 12000 })
  await tap('Повернуть вправо')
  await tap('Сбросить')
  await expect(slider).toHaveValue('0')
  await page.screenshot({ path: 'test-results/theatre-luchik.png' })
  await tap('Тоша')
  await expect(scene).toBeVisible({ timeout: 20000 })
  await expect(page.locator('[data-clip]')).toHaveCount(10)
  await tap('Поездка')
  await tap('Пауза')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(button(page, 'Продолжить')).toBeVisible()
  await page.screenshot({ path: 'test-results/theatre-tosha-mobile.png' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await tap('Назад')
  await expect(page.locator('.theatre canvas')).toHaveCount(0)
  await expect(button(page, 'Остров спокойствия')).toBeVisible({ timeout: 15000 })
  expect(errors).toEqual([])
})

test('Театр · все 169 поз в спокойном режиме', async ({ page }) => {
  test.setTimeout(150000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openTheatre(page)
  for (const [hero, total] of [
    ['Лучик', 23],
    ['Тоша', 10],
    ['Соня', 17],
    ['Плюша', 17],
    ['Прыг', 17],
    ['Бип', 17],
    ['Мурчик', 17],
    ['Шуршик', 17],
    ['Искорка', 17],
    ['Поня', 17],
  ] as const) {
    await button(page, hero).click()
    await expect(page.locator('.theatre-canvas[data-ready=true]')).toBeVisible({ timeout: 20000 })
    const items = page.locator('[data-clip]')
    await expect(items).toHaveCount(total)
    for (const item of await items.all()) {
      await item.click()
      await expect(item).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.theatre-controls [role=status]')).toHaveText(await item.innerText())
    }
    await expect(button(page, 'Пауза')).toHaveCount(0)
    await expect(button(page, 'Продолжить')).toHaveCount(0)
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('.theatre')).toHaveCount(0)
})

test('Театр без WebGL · четыре ракурса', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, ...args: unknown[]) {
        if (kind === 'webgl2') return null
        return Reflect.apply(get, this, [kind, ...args])
      },
    })
  })
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await openTheatre(page)
  await button(page, 'Тоша').click()
  for (const name of ['Спереди', 'Сбоку', 'Сзади', 'С жестом']) {
    await button(page, name).click()
    await page.locator('.theatre-canvas img').evaluate((el) => (el as HTMLImageElement).decode())
  }
  await expect(page.locator('.theatre canvas')).toHaveCount(0)
  expect(errors).toEqual([])
})
