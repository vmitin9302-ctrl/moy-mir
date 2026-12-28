import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

test('Обмен между двумя учителями одной школы', async ({ page }) => {
  const invite = await createSchool('Океан')
  const first = await invite('ocean.first', 'teacher')
  const second = await invite('ocean.second', 'teacher')
  const password = randomUUID()
  const label = (name: string) => page.getByLabel(name, { exact: true })
  const click = async (...items: string[]) => {
    for (const name of items) await page.getByRole('button', { name, exact: true }).click()
  }
  async function enter(code: string) {
    await click('Первый вход')
    await label('Код приглашения').fill(code)
    await label('Новый пароль').fill(password)
    await label('Повторите пароль').fill(password)
    await click('Активировать')
  }
  await page.goto('/school')
  await enter(first)
  await click('Ещё', 'Конструктор', 'Чей след?', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await click('Ещё', 'Библиотека школы')
  const panel = page.locator('.exchange')
  await panel.locator('summary').click()
  await label('Логин коллеги').fill('ocean.second')
  await click('Отправить копию')
  await expect(panel).toContainText('Урок отправлен.')
  await click('Выйти')
  await enter(second)
  await click('Ещё', 'Библиотека школы')
  await panel.locator('summary').click()
  await expect(panel).toContainText('ocean.first')
  await page.screenshot({ path: 'test-results/exchange.png', fullPage: true })
  await click('Взять в конструктор')
  await expect(panel).toContainText('Копия добавлена')
  await click('Ещё', 'Конструктор', 'Изменить')
  await expect(label('Название урока')).toHaveValue('Чей след?')
  await expect(label('Карточка 1')).not.toHaveValue('')
})
