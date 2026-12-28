import { test, expect, type Page } from '@playwright/test'
import { join, resolve } from 'node:path'

const origin = 'https://appassets.androidplatform.net'
const school = 'https://school.example.invalid'
const key = 'mm:school-origin:v1'
const assets = resolve(process.env.MM_ANDROID_ASSETS || process.env.MM_DIST || 'apps/web/dist')
const out = process.env.MM_MOBILE_OUT || 'test-results'

test.use({
  viewport: { width: 360, height: 800 },
  isMobile: true,
  hasTouch: true,
  serviceWorkers: 'block',
})
test.beforeEach(async ({ page }) => {
  test.skip(!process.env.PREVIEW, 'Проверяется собранная веб-часть Android')
  // No requests leave the test context, including the simulated browser handoff.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if ([school, school + ':8443'].includes(url.origin) && url.pathname === '/school') {
      await route.fulfill({ contentType: 'text/html', body: '<title>Local fixture</title>' })
      return
    }
    if (
      url.origin !== origin ||
      !/^\/(assets\/)?[a-zA-Z0-9._-]*$/.test(url.pathname) ||
      url.pathname.includes('..')
    ) {
      await route.abort()
      throw Error('Пакет попытался запросить незаявленный ресурс')
    }
    await route.fulfill({ path: join(assets, url.pathname === '/' ? 'index.html' : url.pathname) })
  })
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const load = (page: Page) => page.goto(origin + '/')
const stored = (page: Page) => page.evaluate((key) => localStorage.getItem(key), key)
const fits = async (page: Page) =>
  expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

test('AND-01 · вход семьи, один адрес по желанию, исправление и удаление', async ({ page }) => {
  const submit = button(page, 'Войти в школу')
  const address = page.getByLabel('Адрес вашей школы')
  const remember = page.getByLabel('Запомнить адрес на устройстве')
  await load(page)
  await expect(submit).toBeInViewport()
  await expect(remember).not.toBeChecked()
  await expect(page.locator('input[type=password]')).toHaveCount(0)
  await fits(page)
  await page.screenshot({ path: join(out, 'android11-start.png') })
  await address.fill('school.example.invalid')
  await submit.tap()
  await expect(page).toHaveURL(school + '/school')
  await load(page)
  expect(await stored(page)).toBeNull()
  await expect(address).toHaveValue('')
  await remember.check()
  for (const value of [
    'ошибка',
    'school..example.invalid',
    'localhost',
    'http://school.example.invalid',
    school + '/school?query=test',
    school + '/#teacher=demo',
    school + '/lesson',
    'https://demo:demo@school.example.invalid',
    origin,
  ]) {
    await address.fill(value)
    await submit.tap()
    await expect(page.getByRole('alert')).toContainText('Проверьте адрес')
    expect(await stored(page)).toBeNull()
  }
  await address.fill(school + '/school/')
  await submit.tap()
  await expect(page).toHaveURL(school + '/school')
  await load(page)
  await expect(button(page, 'Изменить адрес')).toBeVisible()
  await expect(submit).toBeInViewport()
  expect(await stored(page)).toBe(school)
  await page.screenshot({ path: join(out, 'android11-address.png') })
  await button(page, 'Изменить адрес').tap()
  await address.fill('ошибка')
  await button(page, 'Отмена').tap()
  expect(await stored(page)).toBe(school)
  await submit.tap()
  await expect(page).toHaveURL(school + '/school')
  await load(page)
  await button(page, 'Изменить адрес').tap()
  await address.fill(school + ':8443')
  await submit.tap()
  await expect(page).toHaveURL(school + ':8443/school')
  await load(page)
  expect(await stored(page)).toBe(school + ':8443')
  await button(page, 'Забыть адрес').tap()
  expect(await stored(page)).toBeNull()
  await expect(remember).not.toBeChecked()
  await page.reload()
  await expect(address).toHaveValue('')
})

for (const motion of [true, false]) {
  test('AND-02 · касание, звук и поворот ' + (motion ? 'в 2D' : 'без движения'), async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    if (!motion) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
      const original = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        this.addEventListener(
          'playing',
          () => document.documentElement.setAttribute('data-played', 'true'),
          { once: true },
        )
        return original.call(this)
      }
    })
    await load(page)
    await page.locator('.school-link details summary').tap()
    await expect(button(page, 'Настроить напоминание')).toBeVisible()
    await button(page, 'Остров приключений').tap()
    await expect(page.locator('.arch-place')).toHaveCount(12)
    await button(page, 'Весёлая ферма').tap()
    await button(page, 'Поможем Тоше собрать урожай').tap()
    await expect(page.locator('.farm-world')).toHaveAttribute('data-live', String(motion), {
      timeout: 25000,
    })
    await expect(page.locator('canvas')).toHaveCount(motion ? 1 : 0)
    await button(page, 'Повторить инструкцию').tap()
    await expect(page.locator('html')).toHaveAttribute('data-played', 'true')
    await button(page, 'Дальше').tap()
    await button(page, 'Красное яблоко').tap()
    for (const [width, height] of [
      [360, 800],
      [640, 360],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(page.getByText(/Верно! Это красное яблоко/)).toBeVisible()
      await fits(page)
      await expect(button(page, 'Дальше')).toBeInViewport({ ratio: 1 })
      await expect(button(page, 'Пауза и настройки')).toBeInViewport({ ratio: 1 })
      if (!motion && width > height) {
        const prompt = await page.locator('.mm-paper').boundingBox()
        const fox = await page.locator('.farm-hit.fox').boundingBox()
        const tractor = await page.locator('.farm-hit.tractor').boundingBox()
        expect(fox!.x + fox!.width).toBeLessThanOrEqual(prompt!.x)
        expect(tractor!.x).toBeGreaterThanOrEqual(prompt!.x + prompt!.width)
      }
      await page.screenshot({
        path: join(out, 'android11-' + (motion ? '2d' : 'still') + '-' + width + '.png'),
      })
    }
    await button(page, 'Пауза и настройки').tap()
    await button(page, 'Выйти из урока').tap()
    await button(page, 'Назад').tap()
    await expect(button(page, 'Войти в школу')).toBeVisible()
    expect(errors).toEqual([])
  })
}
