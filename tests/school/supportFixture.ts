import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOTP } from 'otpauth'

export async function enterSchool(page: Page, code: string, password = randomUUID()) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/school')
  await button('Первый вход').click()
  await page.getByLabel('Код приглашения').fill(code)
  await page.getByLabel('Новый пароль').fill(password)
  await page.getByLabel('Повторите пароль').fill(password)
  await button('Активировать').click()
}

export async function enterManagement(page: Page, school: string, role: 'director' | 'admin') {
  if (!/^school-test-[a-f0-9-]{36}$/.test(process.env.MM_TEST_DIR ?? ''))
    throw Error('Нужна отдельная тестовая школа')
  const login = 'desk.' + randomUUID()
  const { runtime, localDir } = await import('../../packages/database/connect.ts')
  const { manage } = await import('../../packages/database/manage.ts')
  const pool = runtime()
  try {
    await pool.query(
      'INSERT INTO accounts(login,school,role) SELECT $1,id,$2 FROM schools WHERE name=$3',
      [login, role, school],
    )
  } finally {
    await pool.end()
  }
  await manage('invite', login)
  const entry = JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8'))
  if (entry.login !== login) throw Error('Нужен код вымышленного руководителя')
  await enterSchool(page, entry.code)
  await page.getByText('Ввести ключ вручную').click()
  const secret = await page.locator('details code').innerText()
  await page.getByLabel('Одноразовый код').fill(new TOTP({ secret }).generate())
  await page.getByRole('button', { name: 'Подтвердить вход', exact: true }).click()
}

export async function recordTestDecision(
  page: Page,
  school: string,
  name: string,
  discipline: 'speech' | 'expert',
  screenshot = false,
) {
  await enterManagement(page, school, 'director')
  const button = (label: string) => page.getByRole('button', { name: label, exact: true })
  await button('Проверка упражнений').click()
  await page.getByRole('combobox', { name: 'Специалист', exact: true }).selectOption(discipline)
  await page.getByLabel('Поиск', { exact: true }).fill(name)
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  await page.getByLabel('Основание решения').fill('Тестовое заключение для проверки интерфейса')
  await page.getByLabel(/Подтверждаю положительное/).check()
  await button('Записать допуск').click()
  await expect(button('Отозвать допуск')).toBeVisible()
  if (screenshot) await page.screenshot({ path: 'test-results/support-review.png', fullPage: true })
  await button('Выйти').click()
  await expect(button('Войти')).toBeVisible()
}
