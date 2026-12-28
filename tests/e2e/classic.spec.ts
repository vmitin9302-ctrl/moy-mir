import { test, expect, type Page } from '@playwright/test'
import { classic } from '../../content/lessons/library'
import { harvest } from '../../content/lessons/harvest'
import { symbols } from '../../content/lessons/adventures'
import { course } from '../../packages/lesson-engine/engine'
import { adventure } from '../../packages/lesson-engine/adventure'

function controls(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const click = async (...names: string[]) => {
    for (const name of names) await button(name).click()
  }
  return { button, click }
}

async function farm(page: Page, home: boolean) {
  const { click, button } = controls(page)
  const steps = course(harvest, home)
  const feedback = page.locator('.farm-prompt [role="status"]')
  for (const s of steps) {
    const stage = page.locator('.mm-stage')
    await expect(stage).toHaveAttribute('data-step', String(s.id))
    await expect(stage.locator('h1')).toHaveText(s.title)
    const next = s.kind === 'end' ? 'Завершить' : 'Дальше'
    await click('Помоги мне')
    await expect(feedback).toHaveText(s.hint)
    await click('Повторить задание')
    if ('items' in s) {
      await expect(button(next)).toBeDisabled()
      const fruit = (n: number) => page.locator('[data-fruit="' + n + '"]')
      if (s.kind === 'choose') {
        const right = s.items.indexOf(s.answer)
        await fruit((right + 1) % s.items.length).click()
        await expect(feedback).toContainText('Попробуем ещё раз. ' + s.hint)
        await expect(button(next)).toBeDisabled()
        await fruit(right).click()
        await click('Повторить задание')
        await expect(button(next)).toBeDisabled()
        await fruit(right).click()
      } else if (s.kind === 'count') {
        for (const i of [1, 0, 2]) {
          await fruit(i).click()
          await expect(fruit(i)).toBeDisabled()
        }
        await expect(page.locator('.mm-basket')).toContainText('3 из 3')
      } else if (s.kind === 'pair') {
        await click('Груша 1', 'Красное яблоко')
        await expect(feedback).toContainText('Попробуем ещё раз. ' + s.hint)
        await expect(button(next)).toBeDisabled()
        await click('Груша 3', 'Груша 1')
      } else if (s.kind === 'sort') {
        for (const group of s.answers) {
          await click(s.groups[1 - group])
          await expect(feedback).toContainText('Попробуем ещё раз. ' + s.hint)
          await expect(button(next)).toBeDisabled()
          await click(s.groups[group])
        }
      }
      await expect(feedback).toHaveText(s.praise)
    }
    await expect(button(next)).toBeEnabled()
    await click(next)
  }
}
async function journey(page: Page, id: string, home: boolean) {
  const { click, button } = controls(page)
  const steps = adventure(id, home)!.scenes
  const feedback = page.locator('.workshop-note [role="status"]')
  for (const [index, s] of steps.entries()) {
    const next = index === steps.length - 1 ? 'Завершить' : 'Дальше'
    await expect(page.locator('.workshop-note h1')).toHaveText(s.title)
    await expect(button(next)).toBeDisabled()
    await click('Помоги мне')
    await expect(feedback).toHaveText(s.hint)
    await click('Повторить задание')
    await expect(button(next)).toBeDisabled()
    // All three requests for support are valid. Other scenes use ordered answers.
    if (s.openChoice) await click(symbols[s.options[home ? 1 : 0]])
    else
      for (const answer of s.solution) {
        const other = s.options.find((option) => option !== answer)!
        await click(symbols[other])
        await expect(feedback).toHaveText('Попробуем ещё раз. ' + s.hint)
        await expect(button(next)).toBeDisabled()
        await click(symbols[answer])
      }
    await expect(feedback).toHaveText(s.praise)
    await expect(button(next)).toBeEnabled()
    if (index === 0) {
      await click('Повторить задание')
      await expect(button(next)).toBeDisabled()
      for (const answer of s.solution) await click(symbols[answer])
      await expect(feedback).toHaveText(s.praise)
    }
    await click(next)
  }
}
for (const lesson of classic) {
  test('Исходный курс · ' + lesson.id + ' · ' + lesson.title, async ({ page }, info) => {
    test.setTimeout(140000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (/Shader Error|WebGL: INVALID|two children with the same key/.test(m.text()))
        errors.push(m.text())
    })
    const { click } = controls(page)
    const role = async (name: string) =>
      page.getByRole('button', { name: new RegExp('^' + name) }).click()
    const diary = (label: string) => page.locator('article').filter({ hasText: label })
    async function play(home: boolean) {
      const player = page.locator('.mm-lesson')
      const original = lesson.id === 'harvest'
      const stage = page.locator(original ? '.farm-world' : '.adventure-stage')
      await expect(stage).toHaveAttribute('data-live', String(!home), { timeout: 30000 })
      if (home) {
        await expect(player).toHaveClass(/mm-quiet/)
        await expect(player.locator('canvas:visible')).toHaveCount(0)
      }
      await click('Пауза и настройки')
      await expect(page.getByLabel('Сложность')).toHaveValue('normal')
      if (home) await expect(page.getByLabel('Без анимации', { exact: true })).toBeChecked()
      await click('Продолжить')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      if (home) await page.screenshot({ path: info.outputPath('still.png'), fullPage: true })
      if (original) await farm(page, home)
      else await journey(page, lesson.id, home)
    }
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await role('Учитель')
    await click('Все уроки', lesson.label)
    await expect(page.locator('.tile')).toContainText(lesson.title)
    await page.getByText('Открыть урок').click()
    await click('Начать урок')
    await play(false)
    await click('Открыть кабинет')
    await expect(diary('Урок в классе')).toContainText(lesson.title)
    await expect(page.locator('textarea').first()).toHaveValue(lesson.sample)
    await click('Назначить на дом')
    await expect(diary('Домашнее задание')).toContainText(lesson.title)
    await click('Сменить роль')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await role('Родитель')
    await expect(page.locator('.tile')).toContainText(lesson.title)
    await page.setViewportSize({ width: 360, height: 800 })
    await page.getByText('Начать дома').click()
    await play(true)
    await page.getByRole('textbox').fill('42')
    await click('Вернуться в дневник')
    await expect(diary('Занятие дома · выполнено')).toContainText(lesson.title)
    await page.reload()
    await role('Учитель')
    for (const text of ['Урок в классе', 'Домашнее задание', 'Занятие дома · выполнено'])
      await expect(diary(text)).toContainText(lesson.title)
    expect(errors).toEqual([])
  })
}
