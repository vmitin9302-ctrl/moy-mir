import { test, expect } from '@playwright/test'
test('от классного урока до рекомендации', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const click = async (...names: string[]) => {
    for (const name of names) await page.getByRole('button', { name, exact: true }).click()
  }
  const role = async (name: string) => page.getByRole('button', { name: new RegExp('^' + name) }).click()
  const shots = async (id: string) => {
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1920, 1080],
      [3840, 2160],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => document.fonts.ready)
      if (id === 'lesson')
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        )
      await page.screenshot({ path: 'test-results/' + id + width + '.png', fullPage: true })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  }
  await page.goto('/')
  await shots('start')
  await role('Учитель')
  await shots('desk')
  await role('Весёлая ферма')
  await click('Начать урок', 'Лисёнок Лучик')
  await expect(page.getByRole('status')).toContainText('Лучик')
  await click('Дальше')
  await expect(page.locator('.farm-world')).toHaveAttribute('data-live', 'true', { timeout: 15000 })
  // Let the two-second entrance finish before comparing all six layouts.
  await page.waitForTimeout(2200)
  await shots('lesson')
  await click(
    'Красное яблоко',
    'Дальше',
    'Яблоко 1',
    'Яблоко 2',
    'Яблоко 3',
    'Дальше',
    'Фрукты',
    'Овощи',
    'Фрукты',
    'Овощи',
    'Дальше',
    'Груша 1',
    'Груша 3',
    'Дальше',
    'Пропустить',
    'Морковь',
    'Дальше',
    'Завершить',
  )
  await expect(page.getByText('Аня', { exact: true })).toHaveCount(0)
  await click('Открыть кабинет', 'Назначить на дом', 'Сохранить')
  await expect(page.locator('article')).toHaveCount(3)
  await click('Сменить роль')
  await role('Родитель')
  await click('Миша')
  await expect(page.locator('article')).toHaveCount(0)
  await click('Аня')
  await expect(page.locator('article')).toHaveCount(3)
  await role('Весёлая ферма')
  await click(
    'Дальше',
    'Красное яблоко',
    'Дальше',
    'Яблоко 1',
    'Яблоко 2',
    'Яблоко 3',
    'Дальше',
    'Груша 1',
    'Груша 3',
    'Дальше',
    'Морковь',
    'Дальше',
    'Завершить',
  )
  await page.getByRole('textbox').fill('42')
  await click('Вернуться в дневник', 'Сменить роль')
  await page.reload()
  await role('Учитель')
  await expect(page.getByText('Занятие дома · выполнено')).toBeVisible()
  await click('Сменить роль')
  await role('Дефектолог')
  await click('Вставить шаблон', 'Сохранить')
  await expect(page.locator('article')).toHaveCount(5)
  await click('Сменить роль')
  await role('Родитель')
  await expect(page.locator('article').first()).toContainText('двум мискам')
  expect(errors).toEqual([])
})
