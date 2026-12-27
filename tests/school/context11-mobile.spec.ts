import { expect, test, type Page } from '@playwright/test'

// Do not ask the host OS to install anything. Model the browser's two events
// deterministically while still using the deployed page and its real manifest.
test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 800 } })
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener(
      'beforeinstallprompt',
      (event) => {
        if (event.isTrusted) {
          event.preventDefault()
          event.stopImmediatePropagation()
        }
      },
      { capture: true },
    )
  })
  await page.goto('/school')
  await expect(page.getByRole('heading', { name: 'Вход в школу' })).toBeVisible()
})
const install = (page: Page) => page.getByRole('button', { name: 'Установить приложение', exact: true })
const fit = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)

test('CTX-27 · на телефоне видны первый класс, установка и возврат из тренировки в школу', async ({
  page,
}) => {
  const name = 'Мой мир · 1 класс'
  await expect(page).toHaveTitle(name)
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ name, start_url: '/school', display: 'standalone' })
  await expect(page.locator('.badge')).toHaveText('1 класс')
  await expect(page.getByLabel('Логин', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Пароль', { exact: true })).toBeVisible()
  await expect(page.getByText(/Добавить школу|Подключить школу|Школа ребёнка/)).toHaveCount(0)
  await install(page).click()
  const panel = page.getByRole('region', { name: 'Установка приложения' })
  await expect(panel).toContainText('На экран Домой')
  await expect(panel).toContainText('Android')
  await expect(panel).toContainText('Chrome')
  await fit(page)
  await page.getByRole('button', { name: 'Заниматься без входа' }).click()
  await expect(page.locator('.entry-art')).toContainText('1 класс')
  const login = page.getByRole('button', { name: 'Войти в школу' })
  await expect(login).toBeInViewport()
  await fit(page)
  await login.click()
  await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
})

test('CTX-28 · одно предложение установки используется один раз, подтверждает только appinstalled', async ({
  page,
}) => {
  const offer = (outcome: 'accepted' | 'dismissed') =>
    page.evaluate((outcome) => {
      const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: async () => {
          const element = document.documentElement
          element.dataset.calls = String(Number(element.dataset.calls || 0) + 1)
        },
        userChoice: Promise.resolve({ outcome }),
      })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }, outcome)
  expect(await offer('dismissed')).toBe(true)
  await install(page).click()
  await expect(page.getByText(/На экран Домой/)).toBeVisible()
  await install(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-calls', '1')
  expect(await offer('accepted')).toBe(true)
  await install(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-calls', '2')
  await expect(page.getByText('Приложение установлено')).toHaveCount(0)
  await expect(page.getByText('Браузер принял запрос на установку.')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(page.getByText('Приложение установлено')).toBeVisible()
  await expect(install(page)).toHaveCount(0)
  await fit(page)
})
