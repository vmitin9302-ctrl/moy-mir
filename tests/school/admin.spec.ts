import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOTP } from 'otpauth'

test('от школы и двух факторов до нового ученика и дневника', async ({ page }) => {
  const [root] = JSON.parse(
    readFileSync(join('.local', process.env.MM_TEST_DIR!, 'admin-invitations.json'), 'utf8'),
  )
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const fill = (label: string, value: string) => page.getByLabel(label, { exact: true }).fill(value)
  const save = async () => {
    await click('Сохранить')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  async function activate(code: string, required: boolean) {
    await click('Первый вход')
    await fill('Код приглашения', code)
    const password = randomUUID()
    await fill('Новый пароль', password)
    await fill('Повторите пароль', password)
    await click('Активировать')
    if (required) {
      await page.getByText('Ввести ключ вручную').click()
      const secret = await page.locator('details code').innerText()
      expect((await page.request.get('/api/session')).status()).toBe(401)
      await fill('Одноразовый код', new TOTP({ secret }).generate())
      await click('Подтвердить вход')
    }
  }
  async function issue(login: string) {
    await fill('Логин', login)
    await click('Создать приглашение')
    const code = await page.locator('dialog code').innerText()
    await click('Готово')
    return code
  }
  await page.goto('/school')
  await activate(root.code, true)
  await click('Добавить школу')
  await fill('Название школы', 'Школа «Ромашка»')
  await save()
  await expect(page.getByText('Школа «Ромашка»', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/admin.png', fullPage: true })
  await click('Директора')
  await click('Пригласить директора')
  await page.getByLabel('Школа', { exact: true }).selectOption({ label: 'Школа «Ромашка»' })
  const director = await issue('flower.director')
  await click('Выйти')
  await activate(director, true)
  await click('Календарь')
  await fill('Название периода', 'Весенние каникулы')
  await page.getByLabel('Тип периода').selectOption('vacation')
  await fill('Первый день', '2031-03-24')
  await fill('Последний день', '2031-03-30')
  await click('Добавить период')
  await expect(page.getByText('Весенние каникулы')).toBeVisible()
  await page.screenshot({ path: 'test-results/calendar.png', fullPage: true })
  await click('Классы')
  await click('Добавить класс')
  await fill('Название класса', '1 Б')
  await save()
  await click('Ученики')
  await click('Добавить ученика')
  await fill('Имя ученика', 'Мира')
  await save()
  await expect(page.getByText('Мира', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/director.png', fullPage: true })
  await click('Пользователи')
  await click('Пригласить пользователя')
  await page.getByLabel('Мира', { exact: true }).check()
  const user = await issue('flower.teacher')
  await click('Выйти')
  await activate(user, false)
  await expect(page.getByRole('button', { name: 'Мира', exact: true })).toBeVisible()
  await fill('Текст записи', 'Получилось назвать предметы.')
  await click('Сохранить')
  await click('Изменить')
  await fill('Исправленный текст', 'Получилось назвать три предмета.')
  await click('Сохранить изменения')
  await expect(page.getByText('История изменений (1)')).toBeVisible()
  await click('Ответить')
  await fill('Текст ответа', 'На следующем уроке повторим счёт.')
  await click('Отправить ответ')
  await expect(page.locator('article')).toHaveCount(2)
  await page.screenshot({ path: 'test-results/journal.png', fullPage: true })
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
