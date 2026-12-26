import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
test('вход в школу и разделение дневников', async ({ page }) => {
  const keys = JSON.parse(
    readFileSync(resolve('.local', process.env.MM_TEST_DIR!, 'school-keys.json'), 'utf8'),
  )
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  async function login(index: number) {
    await page.getByLabel('Ключ доступа').fill(keys[index].key)
    await click('Войти')
    await expect(page.locator('.badge')).toContainText(keys[index].school)
  }
  await page.screenshot({ path: 'test-results/login.png' })
  await login(0)
  await click('Назначить на дом')
  await expect(page.locator('article')).toHaveCount(1)
  await click('Выйти')
  await login(1)
  await expect(page.getByRole('button', { name: 'Миша' })).toHaveCount(0)
  await expect(page.getByText('Начать дома')).toBeVisible()
  await page.getByText('Начать дома').click()
  await click('Пауза и настройки')
  await page.getByText('Крупный текст').check()
  await click('Выйти из урока')
  await page.getByRole('textbox').fill('42')
  await click('Вернуться в дневник')
  await page.getByText('Начать дома').click()
  await click('Пауза и настройки')
  await expect(page.getByText('Крупный текст').locator('input')).toBeChecked()
  await click('Выйти из урока')
  await page.getByRole('textbox').fill('42')
  await click('Вернуться в дневник')
  await click('Выйти')
  await login(2)
  await expect(page.getByText('Пока нет домашних заданий')).toBeVisible()
  await click('Выйти')
  await login(4)
  await expect(page.locator('article')).toHaveCount(0)
  await click('Выйти')
})
