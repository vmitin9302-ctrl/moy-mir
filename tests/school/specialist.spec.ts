import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

test('логопед сохраняет личное наблюдение и отдельно передаёт рекомендацию семье', async ({ page }) => {
  const invite = await createSchool('Лесная')
  const code = await invite('speech.' + randomUUID(), 'speech')
  const password = randomUUID()
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/school')
  await click('Первый вход')
  await page.getByLabel('Код приглашения').fill(code)
  await page.getByLabel('Новый пароль').fill(password)
  await page.getByLabel('Повторите пароль').fill(password)
  await click('Активировать')
  await click('Практика')
  await expect(page.getByLabel('Навык', { exact: true })).toHaveValue('vocabulary')
  await page.getByLabel('Упражнение', { exact: true }).selectOption('verb')
  await page.getByLabel('Как получилось').selectOption('hint')
  const note = 'После показа выбрала карточку с движением.'
  await page.getByLabel('Личное наблюдение').fill(note)
  await click('Сохранить наблюдение')
  await expect(page.getByText('Наблюдение сохранено')).toBeVisible()
  const [observations] = await Promise.all([
    page.waitForResponse('**/api/specialist'),
    click('Обновить наблюдения'),
  ])
  expect(observations.status()).toBe(200)
  expect(await observations.json()).toContainEqual(
    expect.objectContaining({
      child: 0,
      skill: 'vocabulary',
      exercise: 'verb',
      level: 'hint',
      note,
    }),
  )
  await expect(page.locator('.sp-log')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.sp-log article').first()).toContainText(note)
  await page.screenshot({ path: 'test-results/specialist.png', fullPage: true })
  await click('Подготовить рекомендацию')
  const field = page.getByLabel('Текст записи')
  await expect(field).toHaveValue(/как игрушка едет/)
  await expect(field).not.toHaveValue(new RegExp(note))
  await click('Сохранить')
  await expect(page.locator('article').filter({ hasText: 'как игрушка едет' }).first()).toBeVisible()
  await expect(page.locator('article').filter({ hasText: note })).toHaveCount(0)
  await click('Выйти')
})
