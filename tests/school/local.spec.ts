import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { SchoolProfile } from '../../packages/contracts'

type Invitation = SchoolProfile & { login: string; code: string }

async function submit(page: Page, name: string, endpoint: string, status = 200) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === '/api/' + endpoint),
    page.getByRole('button', { name, exact: true }).click(),
  ])
  expect(response.status()).toBe(status)
}

async function login(page: Page, user: Invitation, password: string, status = 200) {
  await page.getByLabel('Логин', { exact: true }).fill(user.login)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await submit(page, 'Войти', 'login', status)
  if (status === 200) await expect(page.locator('.badge')).toContainText(user.school)
}

test('вход в школу и разделение дневников', async ({ page, browser }) => {
  const users: Invitation[] = JSON.parse(
    readFileSync(resolve('.local', process.env.MM_TEST_DIR!, 'invitations.json'), 'utf8'),
  )
  const teacher = users[0]
  const initial = randomUUID()
  const updated = randomUUID()
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const fill = (name: string, value: string) => page.getByLabel(name, { exact: true }).fill(value)
  async function setPassword(password: string) {
    await fill('Новый пароль', password)
    await fill('Повторите пароль', password)
  }
  async function activate(user: Invitation, password = randomUUID()) {
    await click('Первый вход')
    await fill('Код приглашения', user.code)
    await setPassword(password)
    const [response] = await Promise.all([
      page.waitForResponse('**/api/journal'),
      submit(page, 'Активировать', 'activate'),
    ])
    await expect(page.locator('.badge')).toContainText(user.school)
    expect(response.status()).toBe(200)
    return response.json()
  }
  await page.goto('/school')
  await expect(page.getByRole('heading', { name: 'Вход в школу' })).toBeVisible()
  await expect(page.getByLabel('Логин', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveValue('')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/school.png', fullPage: true })

  await page.setViewportSize({ width: 360, height: 800 })
  await page.screenshot({ path: 'test-results/school-phone.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.setViewportSize({ width: 1280, height: 720 })

  await test.step('Первый вход и восстановление сеанса после перезагрузки', async () => {
    await activate(teacher, initial)
    await click('Назначить на дом')
    await expect(page.locator('article')).toHaveCount(1)
    const [session] = await Promise.all([page.waitForResponse('**/api/session'), page.reload()])
    expect(session.status()).toBe(200)
    expect((await session.json()).login).toBe(teacher.login)
    await expect(page.locator('.badge')).toContainText(teacher.school)
    await expect(page.locator('article')).toHaveCount(1)
  })

  await test.step('Смена пароля и отказ при входе со старым паролем', async () => {
    await click('Аккаунт')
    await expect(page.getByRole('dialog').getByText(teacher.login, { exact: true })).toBeVisible()
    await fill('Текущий пароль', initial)
    await setPassword(updated)
    await submit(page, 'Сменить пароль', 'password')
    await expect(page.getByText('Пароль изменён.', { exact: true })).toBeVisible()
    await click('Закрыть')
    await submit(page, 'Выйти', 'logout')
    await login(page, teacher, initial, 401)
    await expect(page.getByText('Проверьте логин и пароль.')).toBeVisible()
    await login(page, teacher, updated)
    await expect(page.locator('article')).toHaveCount(1)
  })

  await test.step('На общей доске перезагрузка не открывает дневник', async () => {
    await page.getByText('Открыть урок').click()
    await click('Начать урок')
    await expect(page.getByRole('button', { name: 'Пауза и настройки' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Вход в школу' })).toBeVisible()
    await expect(page.locator('article')).toHaveCount(0)
    await login(page, teacher, updated)
  })

  const second = await browser.newPage()
  try {
    await test.step('Выход на всех устройствах отзывает и второй сеанс', async () => {
      await second.goto(page.url())
      await login(second, teacher, updated)
      await expect(second.locator('article')).toHaveCount(1)
      await click('Аккаунт')
      await submit(page, 'Выйти на всех устройствах', 'logout-all')
      await expect(page.getByLabel('Логин', { exact: true })).toBeVisible()
      await submit(second, 'Обновить', 'journal', 401)
      await expect(second.getByText('Сеанс завершён', { exact: true })).toBeVisible()
      await expect(second.locator('article')).toHaveCount(0)
    })
  } finally {
    await second.close()
  }

  const familyPassword = randomUUID()
  await activate(users[1], familyPassword)
  await expect(page.getByRole('button', { name: 'Миша' })).toHaveCount(0)
  await expect(page.getByText('Начать дома')).toBeVisible()
  await page.getByText('Начать дома').click()
  await click('Пауза и настройки')
  expect((await page.request.get('/api/session')).status()).toBe(401)
  await page.getByText('Крупный текст').check()
  await click('Выйти из урока')
  await fill('Пароль взрослого', familyPassword)
  await click('Вернуться в дневник')
  await page.getByText('Начать дома').click()
  await click('Пауза и настройки')
  await expect(page.getByText('Крупный текст').locator('input')).toBeChecked()
  await click('Выйти из урока')
  await fill('Пароль взрослого', familyPassword)
  await click('Вернуться в дневник')
  await submit(page, 'Выйти', 'logout')
  expect(await activate(users[2])).toEqual([])
  await expect(page.getByText('Пока нет домашних заданий')).toBeVisible()
  await submit(page, 'Выйти', 'logout')
  expect(await activate(users[4])).toEqual([])
  await expect(page.locator('article')).toHaveCount(0)
  await submit(page, 'Выйти', 'logout')
  await expect(page.getByLabel('Логин', { exact: true })).toBeVisible()
})
