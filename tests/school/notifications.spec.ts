import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'

test('Обновление при возврате в кабинет скрывает текст до открытия сообщений', async ({
  page,
  request,
}) => {
  const invite = await createSchool('Листопад')
  const teacher = await invite('leaf.teacher', 'teacher')
  const parent = await invite('leaf.parent', 'parent')
  const password = randomUUID()
  await page.goto('/school')
  const Origin = new URL(page.url()).origin
  const auth = await request.post('/api/activate', {
    headers: { Origin },
    data: { code: teacher, password },
  })
  expect(auth.ok()).toBe(true)
  const { context, profile } = await auth.json()
  const headers = { Origin, 'X-Context': context, 'X-School': String(profile.schoolId) }
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Первый вход')
  await page.getByLabel('Код приглашения', { exact: true }).fill(parent)
  await page.getByLabel('Новый пароль', { exact: true }).fill(password)
  await page.getByLabel('Повторите пароль', { exact: true }).fill(password)
  const loaded = page.waitForResponse((r) => r.url().endsWith('/api/unread'))
  await click('Активировать')
  await (await loaded).finished()
  const data = { kind: 'note', child: 0, body: 'Личная рекомендация' }
  expect((await request.post('/api/journal', { headers, data })).ok()).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.locator('.notice-banner')).toContainText('Непрочитано 1')
  await expect(page.locator('.notice-banner')).not.toContainText(data.body)
  await click('Открыть сообщения')
  await expect(page.locator('.mailbox aside')).toContainText(data.body)
  await click('Прочитать всё')
  await expect(page.locator('.unread-pill')).toHaveCount(0)
})
