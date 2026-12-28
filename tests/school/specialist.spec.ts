import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'
import { recordTestDecision } from './supportFixture'

test('логопед сохраняет личное наблюдение и отдельно передаёт рекомендацию семье', async ({ page }) => {
  const invite = await createSchool('Лесная')
  await recordTestDecision(page, 'Лесная', 'Кто что делает?', 'speech')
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
  await click('Библиотека упражнений')
  const library = page.getByRole('dialog', { name: 'Библиотека упражнений' })
  await expect(library).toBeVisible()
  const checkCards = async () => {
    const cards = library.locator('.sp-catalog button')
    await expect(cards).toHaveCount(16)
    expect(
      await cards.evaluateAll((elements) =>
        elements.every(
          (card) =>
            card.scrollHeight <= card.clientHeight + 1 && card.scrollWidth <= card.clientWidth + 1,
        ),
      ),
    ).toBe(true)
    expect(await library.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth + 1)).toBe(true)
  }
  await checkCards()
  await page.screenshot({ path: 'test-results/library.png' })
  await page.setViewportSize({ width: 375, height: 800 })
  await checkCards()
  await page.setViewportSize({ width: 1280, height: 720 })
  await library.getByLabel('Фильтр по навыку').selectOption('phrase')
  await library.getByLabel('Поиск упражнений').fill('ЕЩЕ или хватит')
  await click('Ещё или хватит')
  await expect(page.getByLabel('Навык', { exact: true })).toHaveValue('phrase')
  await expect(page.getByLabel('Упражнение', { exact: true })).toHaveValue('more')
  await expect(page.getByRole('button', { name: 'Подготовить рекомендацию' })).toHaveCount(0)
  await expect(page.locator('.sp-family')).toContainText('До допуска школы')
  await expect(page.getByRole('button', { name: 'Назначить в маршрут' })).toHaveCount(0)
  await click('Библиотека упражнений')
  await click('Сбросить')
  await library.getByLabel('Поиск упражнений').fill('игрушка едет')
  await click('Кто что делает?')
  await expect(page.getByLabel('Упражнение', { exact: true })).toHaveValue('verb')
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

for (const [role, title] of [
  ['expert', 'дефектолога'],
  ['speech', 'логопеда'],
  ['psychologist', 'психолога'],
  ['tutor', 'тьютора'],
] as const) {
  test('Кабинет ' + title + ' · класс, практика и снимок с тестовыми данными', async ({ page }) => {
    const invite = await createSchool('Учебная · ' + title)
    const code = await invite(role + '.' + randomUUID(), role)
    const password = randomUUID()
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await page.goto('/school')
    await click('Первый вход')
    await page.getByLabel('Код приглашения').fill(code)
    await page.getByLabel('Новый пароль').fill(password)
    await page.getByLabel('Повторите пароль').fill(password)
    await click('Активировать')
    await expect(page.getByRole('heading', { name: 'Кабинет ' + title, exact: true })).toBeVisible()
    await expect(page.locator('.one-pupil')).toContainText('Даша 1 А')
    await click('Практика')
    await expect(page.locator('.sp-log')).toHaveAttribute('aria-busy', 'false')
    await expect(page.getByLabel('Навык', { exact: true })).toBeEnabled()
    await expect(page.locator('input[type=password]')).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'test-results/specialist-' + role + '.png', fullPage: true })
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await click('Выйти')
  })
}
