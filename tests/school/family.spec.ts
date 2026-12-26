import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { createSchool } from './fixture'

test('семья переключает школы, скачивает файл и дополняет маршрут', async ({ page }) => {
  const invite = await createSchool('Рассвет')
  const users = JSON.parse(
    readFileSync(resolve('.local', process.env.MM_TEST_DIR!, 'invitations.json'), 'utf8'),
  )
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const activate = async (code: string) => {
    await click('Первый вход')
    const password = randomUUID()
    await page.getByLabel('Код приглашения').fill(code)
    await page.getByLabel('Новый пароль').fill(password)
    await page.getByLabel('Повторите пароль').fill(password)
    await click('Активировать')
    await expect(page.getByRole('button', { name: 'Дневник', exact: true })).toBeEnabled()
  }
  await page.goto('/school')
  await activate(await invite('sun.teacher', 'teacher'))
  const buf = Buffer.from('Выберите карточку с яблоком')
  await page.getByLabel('Текст записи').fill('Карточки для игры')
  await page
    .locator('input[name=materials]')
    .setInputFiles({ name: 'Игра.txt', mimeType: 'text/plain', buffer: buf })
  await click('Сохранить')
  await expect(page.getByText('Карточки для игры', { exact: false })).toBeVisible()
  await click('Индивидуальный маршрут')
  await page.locator('[name=title]').fill('Выбрать фрукт по названию')
  await page.locator('[name=steps]').fill('Показать яблоко\nНайти грушу')
  await click('Добавить цель')
  await page.locator('[name=completed]').selectOption('1')
  await page.locator('[name=body]').fill('Нашла яблоко')
  await page.locator('[name=recommendation]').fill('Повторите игру с настоящими фруктами.')
  await click('Сохранить оценку')
  await expect(page.getByText('Нашла яблоко')).toBeVisible()
  await click('Выйти')
  await activate(users[5].code)
  await page.getByText('Добавить школу').click()
  await page.getByLabel('Код приглашения').fill(await invite('sun.family', 'parent'))
  await click('Подключить школу')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Скачать Игра/ }).click()
  expect(readFileSync(await (await download).path())).toEqual(buf)
  await page.screenshot({ path: 'test-results/family.png', fullPage: true })
  await click('Индивидуальный маршрут')
  await page.getByLabel('Наблюдение дома').fill('Нашла оба фрукта.')
  await click('Добавить наблюдение')
  await expect(page.getByText('Нашла оба фрукта.')).toBeVisible()
  await page.screenshot({ path: 'test-results/routes.png', fullPage: true })
  await page.setViewportSize({ width: 375, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByLabel('Школа ребёнка').selectOption('2')
  await expect(page.getByRole('button', { name: 'Аня' })).toBeVisible()
  await expect(page.getByText(/Скачать Игра/)).toHaveCount(0)
  await click('Индивидуальный маршрут')
  await expect(page.getByText(/Когда педагог/)).toBeVisible()
})
