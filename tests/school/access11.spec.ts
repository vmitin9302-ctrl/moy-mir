import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'
import { enterSchool } from './supportFixture'

test('Общий компьютер · выход удаляет сеанс, школьные записи не попадают в офлайн-оболочку', async ({
  page,
  context,
}) => {
  const school = 'Маленькая поляна'
  const invite = await createSchool(school, true)
  const login = 'access.' + randomUUID()
  const code = await invite(login, 'teacher')
  const other = await invite('access.' + randomUUID(), 'parent', '1')
  const password = randomUUID()
  const note = 'Тест на общей доске'
  const card = 'Выбираем новый символ'
  const draft = 'Рабочий комментарий'
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await enterSchool(page, code, password)
  await page.getByLabel('Текст записи').fill(note)
  await click('Сохранить')
  await expect(page.locator('.diary article')).toContainText(note)
  await click('Ещё')
  await click('Личные карточки')
  await page.getByLabel('Фраза карточки').fill(card)
  await click('Сохранить карточку')
  await expect(page.locator('.saved-card')).toContainText(card)
  await click('Дневник')
  await page.getByLabel('Текст записи').fill(draft)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  const { context: contextId } = await (await page.request.get('/api/session')).json()
  expect(typeof contextId === 'string' && contextId.length > 10).toBe(true)
  await click('Выйти')
  await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
  expect((await page.request.get('/api/session')).status()).toBe(401)
  expect((await context.cookies()).some((c) => c.name === 'mm_school')).toBe(false)
  const inspect = async () => {
    const result = await page.evaluate(
      async (secrets) => {
        const urls = await Promise.all(
          (await caches.keys()).map(async (name) =>
            (await (await caches.open(name)).keys()).map((r) => r.url),
          ),
        )
        const paths = urls.flat().map((u) => new URL(u).pathname)
        const text = JSON.stringify([
          document.body.innerText,
          localStorage,
          sessionStorage,
          urls,
          await indexedDB.databases(),
        ])
        return {
          visible: secrets.some((s) => text.includes(s)),
          hasApi: paths.some((p) => p.startsWith('/api/')),
          hasShell: paths.includes('/school'),
          hasForm: Array.from(document.querySelectorAll('input')).some((e) => secrets.includes(e.value)),
        }
      },
      [school, login, code, password, note, card, draft, contextId],
    )
    expect(result).toEqual({ visible: false, hasApi: false, hasShell: true, hasForm: false })
  }
  await inspect()
  await context.setOffline(true)
  try {
    await page.reload()
    await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
    await inspect()
  } finally {
    await context.setOffline(false)
  }
  await enterSchool(page, other)
  await expect(page.locator('.top')).toContainText('Илья')
  await expect(page.locator('.diary article')).toHaveCount(0)
  await click('Ещё')
  await click('Личные карточки')
  await expect(page.locator('.card-editor h3')).toContainText('0 из 12')
  await expect(page.locator('.saved-card')).toHaveCount(0)
})

test('Общий компьютер · повторное открытие после неподтверждённого выхода не показывает дневник', async ({
  page,
  context,
}) => {
  const invite = await createSchool('Северная поляна')
  const code = await invite('access.' + randomUUID(), 'teacher')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const note = 'Для проверки незавершённого выхода'
  await enterSchool(page, code)
  await page.getByLabel('Текст записи').fill(note)
  await button('Сохранить').click()
  await expect(page.locator('.diary article')).toContainText(note)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  try {
    await button('Выйти').click()
    await expect(button('Повторить выход')).toBeVisible()
    await expect(page.locator('.hub')).toHaveCount(0)
  } finally {
    await context.setOffline(false)
  }
  await page.reload()
  await expect(button('Повторить выход').or(button('Войти'))).toBeVisible()
  await expect(page.locator('body')).not.toContainText(note)
  if (await button('Повторить выход').isVisible()) await button('Повторить выход').click()
  await expect(button('Войти')).toBeVisible()
  expect((await page.request.get('/api/session')).status()).toBe(401)
})

test('Общий компьютер · отложенный выход не завершает новый сеанс другого пользователя', async ({
  page,
  context,
}) => {
  const invite = await createSchool('Опушка весной', true)
  const first = await invite('access.' + randomUUID(), 'teacher')
  const second = await invite('access.' + randomUUID(), 'parent', '1')
  const note = 'Отдельная запись первого ученика'
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await enterSchool(page, first)
  await page.getByLabel('Текст записи').fill(note)
  await button('Сохранить').click()
  await expect(page.locator('.diary article')).toContainText(note)
  const { context: before } = await (await page.request.get('/api/session')).json()
  await context.setOffline(true)
  try {
    await button('Выйти').click()
    await expect(button('Повторить выход')).toBeVisible()
    const exposed = await page.evaluate(
      (known) => known.some((value) => JSON.stringify([localStorage, sessionStorage]).includes(value)),
      [before, note],
    )
    expect(exposed).toBe(false)
  } finally {
    await context.setOffline(false)
  }
  // A sign-in in a second tab shares the same cookie jar. Submit directly
  // to the ordinary activation endpoint before the first tab reloads.
  const login = await page.request.post('/api/activate', {
    headers: { Origin: new URL(page.url()).origin },
    data: { code: second, password: randomUUID() },
  })
  expect(login.status()).toBe(200)
  const { context: next } = await login.json()
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: 'Проверяем сеанс' })).toHaveCount(0)
  if (await button('Повторить выход').isVisible()) await button('Повторить выход').click()
  await expect(page.locator('body')).not.toContainText(note)
  const current = await page.request.get('/api/session')
  expect(current.status()).toBe(200)
  const payload = await current.json()
  expect(payload.profile.children).toEqual([1])
  expect(payload.context === next).toBe(true)
})
