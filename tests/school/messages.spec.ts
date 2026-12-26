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
  const { context, profile } = await (await page.request.get('/api/session')).json()
  const to = Number(await label('Собеседник').inputValue())
  for (let i = 1; i <= 21; i++) {
    const response = await page.request.post('/api/messages', {
      headers: {
        Origin: new URL(page.url()).origin,
        'X-Context': context,
        'X-School': String(profile.schoolId),
      },
      data: { kind: 'send', child: profile.children[0], to, body: 'Заметка для прогулки №' + i },
    })
    expect(response.ok()).toBe(true)
  }
  await click('Обновить сообщения')
  await expect(page.locator('.mail-thread article')).toHaveCount(20)
  await click('Старее')
  await expect(page.locator('.mail-thread')).toContainText('где живёт белка')
  await expect(page.getByText('Прочитано', { exact: true })).toBeVisible()
  await label('Только непрочитанные').check()
  await expect(page.locator('.mail-thread article')).toHaveCount(1)
  await expect(page.locator('.mail-thread')).toContainText('Возьмём на прогулку')
  await click('Сбросить')
  await label('Поиск в переписке').fill('ЖИВЕТ БЕЛКА')
  await click('Найти')
  await expect(page.locator('.mail-thread article')).toHaveCount(1)
  await expect(page.locator('.mail-thread')).toContainText('где живёт белка')
})
