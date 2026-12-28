import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { TOTP } from 'otpauth'
import { localDir, runtime } from '../../packages/database/connect.ts'

test('Раздельные настройки, проверка директором и запуск опубликованного урока', async ({ page }) => {
  if (!process.env.MM_TEST_DIR) throw Error('Нужна тестовая школа')
  const pool = runtime()
  let scope: string
  try {
    const rows = await pool.query(`INSERT INTO pupils(school,child,name,class_id)
   SELECT school, child+(SELECT max(child)+1 FROM pupils WHERE school=1), CASE WHEN child=0 THEN 'Катя' ELSE 'Коля' END,class_id
   FROM pupils WHERE school=1 AND child IN (0,1) RETURNING child`)
    expect(rows.rowCount).toBe(2)
    scope = rows.rows.map((r) => r.child).join(',')
  } finally {
    await pool.end()
  }
  const { manage } = await import('../../packages/database/manage.ts')
  const label = (name: string) => page.getByLabel(name, { exact: true })
  const click = async (...names: string[]) => {
    for (const name of names) await page.getByRole('button', { name, exact: true }).click()
  }
  const password = randomUUID()
  async function enter(code: string) {
    await click('Первый вход')
    await label('Код приглашения').fill(code)
    await label('Новый пароль').fill(password)
    await label('Повторите пароль').fill(password)
    await click('Активировать')
  }
  async function teacher(login: string) {
    await manage('create', login, 'Сосна', 'teacher', scope)
    await enter(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
  }
  await page.goto('/school')
  await teacher('catalog.author')
  await click('Ещё', 'Конструктор', 'Морская прогулка', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await click('Ещё', 'Библиотека школы', 'Отправить на проверку')
  await expect(page.locator('.lesson-catalog article')).toContainText('На проверке')
  await click('Выйти')
  const [, director] = JSON.parse(readFileSync(join(localDir(), 'admin-invitations.json'), 'utf8'))
  await enter(director.code)
  await page.getByText('Ввести ключ вручную').click()
  const secret = await page.locator('details code').innerText()
  await label('Одноразовый код').fill(new TOTP({ secret }).generate())
  await click('Подтвердить вход', 'Проверка уроков')
  await page.locator('.lesson-catalog summary').click()
  await expect(page.locator('.lesson-catalog')).toContainText('По → морю → плывёт → корабль')
  await click('Опубликовать в школе')
  await expect(page.locator('.lesson-catalog article')).toContainText('Опубликован')
  await page.screenshot({ path: 'test-results/catalog.png', fullPage: true })
  await click('Выйти')
  await teacher('catalog.reader')
  await click('Ещё', 'Настройки ребёнка')
  await label('Крупный текст').check()
  await page.getByRole('combobox', { name: 'Оформление' }).selectOption('contrast')
  await label('Крупные кнопки и управление снизу').check()
  await click('Сохранить настройки')
  await expect(page.locator('.learner')).toContainText('Настройки сохранены')
  await expect(page.locator('.learn-sample p').first()).toHaveCSS('color', 'rgb(255, 255, 255)')
  await page.screenshot({ path: 'test-results/learner.png', fullPage: true })
  const children = page.locator('.top .switch button')
  await children.nth(1).click()
  await expect(label('Крупный текст')).not.toBeChecked()
  await children.first().click()
  await expect(label('Крупный текст')).toBeChecked()
  await click('Ещё', 'Библиотека школы', 'Выбрать для занятия')
  await page.getByText('Открыть урок').click()
  await click('Начать урок')
  await expect(page.locator('.custom-lesson')).toHaveAttribute('data-theme', 'contrast')
  await expect(page.locator('.custom-lesson')).toHaveAttribute('data-board', 'true')
  await click('По', 'морю', 'плывёт', 'корабль', 'Завершить')
  await label('Пароль взрослого').fill(password)
  await click('Открыть кабинет')
  await expect(page.locator('article').first()).toContainText('Морская прогулка')
  const before = await page.locator('article').count()
  await click('Остров приключений')
  await expect(page.locator('.archipelago')).toHaveAttribute('data-theme', 'contrast')
  expect(await page.evaluate(async () => (await fetch('/api/session')).status)).toBe(401)
  await click('Весёлая ферма', 'Поможем Тоше собрать урожай')
  await expect(page.locator('.mm-lesson')).toHaveAttribute('data-theme', 'contrast')
  await click('Дальше', 'Красное яблоко', 'Пауза и настройки', 'Выйти из урока', 'Назад')
  await expect(page.locator('article')).toHaveCount(0)
  await label('Пароль взрослого').fill(password)
  await click('Открыть кабинет')
  await expect(page.locator('article')).toHaveCount(before)
})
