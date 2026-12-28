import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const input = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function enter(page: Page, login: string, password: string) {
  await input(page, 'Логин').fill(login)
  await input(page, 'Пароль').fill(password)
  await button(page, 'Войти').click()
}
async function choose(page: Page, password: string) {
  await input(page, 'Новый пароль').fill(password)
  await input(page, 'Повторите пароль').fill(password)
}

test('учитель регистрирует семью, родитель входит без приглашения и видит только своих детей', async ({
  page,
  browser,
  baseURL,
}) => {
  const invite = await createSchool('Солнечная поляна · первый класс')
  const teacher = await invite('garden.teacher', 'teacher')
  await page.goto('/school#teacher=' + teacher)
  await choose(page, randomUUID())
  expect(new URL(page.url()).hash === '').toBe(true)
  await button(page, 'Перейти к классу').click()
  await button(page, 'Мой класс').click()
  await expect(input(page, 'Класс')).toHaveValue('1 А')
  await input(page, 'Имя ребёнка').fill('Лена')
  await input(page, 'Класс').fill('2 А')
  await button(page, 'Добавить ученика').click()
  await expect(page.getByRole('alert')).toContainText('первый класс')
  await input(page, 'Класс').fill('1 Б')
  await button(page, 'Добавить ученика').click()
  const credentials = async () => {
    const login = await page.locator('[data-credential=login]').innerText()
    const password = await page.locator('[data-credential=password]').innerText()
    await button(page, 'Закрыть').click()
    await expect(page.locator('[data-credential]')).toHaveCount(0)
    return { login, password }
  }
  const first = await credentials()
  await input(page, 'Имя ребёнка').fill('Никита')
  await input(page, 'Семья').selectOption({ index: 1 })
  await button(page, 'Добавить ученика').click()
  await expect(page.getByText(/Семья может войти/)).toBeVisible()
  await input(page, 'Имя ребёнка').fill('Соня')
  await button(page, 'Добавить ученика').click()
  const second = await credentials()
  expect(first.login === second.login).toBe(false)
  await expect(button(page, 'Выдать новый пароль')).toHaveCount(0)
  await page.locator('.roster-list summary').filter({ hasText: 'Никита' }).click()
  await button(page, 'Открыть дневник').click()
  await expect(button(page, 'Никита')).toHaveAttribute('aria-pressed', 'true')
  await input(page, 'Текст записи').fill('На занятии вместе находили ягоды.')
  await button(page, 'Сохранить').click()
  await expect(page.getByText('На занятии вместе находили ягоды.')).toBeVisible()
  const family = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  try {
    await family.goto('/school')
    await enter(family, first.login, first.password)
    await expect(family.getByRole('heading', { name: 'Придумайте свой пароль' })).toBeVisible()
    expect((await family.request.get('/api/session')).status()).toBe(401)
    await choose(family, first.password)
    await button(family, 'Сохранить и войти').click()
    await expect(family.getByRole('alert')).toContainText('отличаться')
    const own = randomUUID()
    await choose(family, own)
    await button(family, 'Сохранить и войти').click()
    await expect(button(family, 'Лена')).toBeVisible()
    for (const name of ['Соня', 'Даша', 'Мой класс', 'Добавить школу'])
      await expect(button(family, name)).toHaveCount(0)
    await expect(family.getByText('На занятии вместе находили ягоды.')).toHaveCount(0)
    await button(family, 'Никита').click()
    await expect(family.getByText('На занятии вместе находили ягоды.')).toBeVisible()
    await button(family, 'Выйти').click()
    await enter(family, first.login, first.password)
    await expect(family.getByRole('alert')).toContainText('Проверьте логин')
    await enter(family, first.login, own)
    await expect(button(family, 'Никита')).toBeVisible()
    await button(page, 'Мой класс').click()
    await page.locator('.roster-list summary').filter({ hasText: 'Лена' }).click()
    await button(page, 'Выдать новый пароль').click()
    await button(page, 'Подтвердить выдачу').click()
    const replaced = await credentials()
    expect(replaced.login === first.login && replaced.password !== first.password).toBe(true)
    expect((await family.request.get('/api/session')).status()).toBe(401)
    await family.reload()
    await enter(family, first.login, own)
    await expect(family.getByRole('alert')).toContainText('Проверьте логин')
    await enter(family, replaced.login, replaced.password)
    await expect(family.getByRole('heading', { name: 'Придумайте свой пароль' })).toBeVisible()
  } finally {
    await family.close()
  }
})
