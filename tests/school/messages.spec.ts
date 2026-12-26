import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

test('личная переписка, уведомления и выполнение нового задания', async ({ page }) => {
  const invite = await createSchool('Радуга')
  const teacher = await invite('rain.teacher', 'teacher')
  const family = await invite('rain.family', 'parent')
  const password = randomUUID()
  const click = async (...items: string[]) => {
    for (const name of items) await page.getByRole('button', { name, exact: true }).click()
  }
  const label = (name: string) => page.getByLabel(name, { exact: true })
  async function enter(code: string) {
    await click('Первый вход')
    await label('Код приглашения').fill(code)
    await label('Новый пароль').fill(password)
    await label('Повторите пароль').fill(password)
    await click('Активировать')
  }
  const inbox = () => page.getByRole('button', { name: /^Сообщения/ }).click()
  async function send(text: string) {
    await label('Текст сообщения').fill(text)
    await click('Отправить сообщение')
    await expect(page.locator('.mail-thread')).toContainText(text)
  }
  await page.goto('/school')
  await enter(teacher)
  await click('Животные', 'Назначить на дом')
  await expect(page.locator('article')).toContainText('Кто где живёт?')
  await inbox()
  await send('Обсудите с ребёнком, где живёт белка.')
  await click('Выйти')
  await enter(family)
  await expect(page.locator('.unread-pill')).toHaveText('2')
  await inbox()
  await expect(page.locator('.mail-thread')).toContainText('где живёт белка')
  await expect(page.locator('.mailbox aside')).toContainText('Кто где живёт?')
  await send('Спасибо! Возьмём на прогулку карточки.')
  await page.screenshot({ path: 'test-results/messages.png', fullPage: true })
  await click('Прочитать всё')
  await expect(page.locator('.unread-pill')).toHaveCount(0)
  await click('Дневник')
  await page.getByText('Начать дома').click()
  await click('Пруд', 'Дальше', 'Гнездо', 'Дальше', 'Дупло', 'Завершить')
  await label('Пароль взрослого').fill(password)
  await click('Вернуться в дневник')
  await expect(page.locator('article').first()).toContainText('Кто где живёт?')
  await click('Выйти')
  await label('Логин').fill('rain.teacher')
  await label('Пароль').fill(password)
  await click('Войти')
  await inbox()
  await expect(page.locator('.mail-thread')).toContainText('Возьмём на прогулку')
  await expect(page.getByText('Прочитано', { exact: true })).toBeVisible()
})
