import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { createSchool } from './fixture'
import { enterSchool } from './supportFixture'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const note = (page: Page) => page.getByLabel('Текст записи')
const diary = (page: Page) => page.locator('.diary')
const click = (page: Page, name: string) => button(page, name).click()
const inbox = (page: Page) => page.getByRole('button', { name: /^Сообщения/ }).click()

test('Дневник · от рекомендации до ответа семьи без раскрытия рабочих записей', async ({
  page: teacher,
  browser,
  baseURL,
}, info) => {
  const invite = await createSchool('Солнечная поляна', true)
  async function enter(page: Page, role: string) {
    await enterSchool(page, await invite('desk.' + randomUUID(), role, '0,1'))
    await expect(note(page)).toBeEnabled()
  }
  async function save(page: Page, value: string) {
    await note(page).fill(value)
    await click(page, 'Сохранить')
    await expect(diary(page)).toContainText(value)
  }
  async function capture(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({
      path: info.outputPath(name + '.png'),
      fullPage: true,
      animations: 'disabled',
    })
  }
  const expert = await browser.newPage({ baseURL })
  const family = await browser.newPage({ baseURL })
  const psychologist = await browser.newPage({ baseURL })
  const confidential = 'Запись в личном журнале психолога'
  const staff = 'На следующем занятии дадим время на выбор карточки.'
  const advice = 'Положите рядом яблоко и грушу. Предложите выбрать один фрукт словом или жестом.'
  const answer = 'Даша показала на грушу и повторила название.'
  const draft = 'Запланируем игру с фруктами.'
  try {
    await enter(teacher, 'teacher')
    await click(teacher, 'Назначить на дом')
    await expect(diary(teacher)).toContainText('Домашнее задание')
    await enter(psychologist, 'psychologist')
    await click(psychologist, 'Практика')
    await psychologist.getByLabel('Личное наблюдение').fill(confidential)
    await click(psychologist, 'Сохранить наблюдение')
    await expect(psychologist.locator('.sp-log')).toContainText(confidential)
    await click(psychologist, 'Дневник')
    await psychologist.getByLabel('Видимость').selectOption('staff')
    await save(psychologist, staff)
    await enter(expert, 'expert')
    await expect(diary(expert)).toContainText(staff)
    await expect(diary(expert)).not.toContainText(confidential)
    await save(expert, advice)
    await enter(family, 'parent')
    await expect(diary(family)).toContainText(advice)
    await expect(diary(family)).not.toContainText(staff)
    await expect(diary(family)).not.toContainText(confidential)
    await note(family).fill('Дома повторили счёт.')
    await inbox(family)
    const notice = family.locator('.mailbox aside article').filter({ hasText: advice })
    await expect(notice).toBeVisible()
    await expect(family.locator('.mailbox')).not.toContainText(staff)
    await notice.getByRole('button', { name: 'Рекомендация специалиста' }).click()
    await expect(diary(family).locator('article').filter({ hasText: advice })).toBeFocused()
    await expect(note(family)).toHaveValue('Дома повторили счёт.')
    await capture(family, 'family')
    const thread = diary(family).locator('.diary-thread').filter({ hasText: advice })
    await thread.getByRole('button', { name: 'Ответить' }).click()
    await thread.getByLabel('Текст ответа').fill(answer)
    await thread
      .locator('input[type=file]')
      .setInputFiles({ name: 'Игра.txt', mimeType: 'text/plain', buffer: Buffer.from('Груша') })
    await click(family, 'Отправить ответ')
    await expect(thread).toContainText(answer)
    await expect(thread.getByRole('button', { name: 'Ответить' })).toHaveCount(1)
    await expect(thread.locator('.mm-download')).toHaveCount(1)
    await click(family, 'Илья')
    await expect(note(family)).toHaveValue('')
    await expect(diary(family).locator('article')).toHaveCount(0)
    await expect(family.getByText('Начать дома')).toHaveCount(0)
    await click(family, 'Даша')
    await expect(note(family)).toHaveValue('Дома повторили счёт.')
    await note(teacher).fill(draft)
    await teacher.getByLabel('Видимость').selectOption('staff')
    await teacher
      .locator('input[name=materials]')
      .setInputFiles({ name: 'План.txt', mimeType: 'text/plain', buffer: Buffer.from('План') })
    await inbox(teacher)
    await click(teacher, 'Дневник')
    await expect(diary(teacher)).toContainText(answer)
    await expect(note(teacher)).toHaveValue(draft)
    await expect(teacher.getByLabel('Видимость')).toHaveValue('staff')
    await expect(button(teacher, 'Сохранить')).toBeDisabled()
    await click(teacher, 'Продолжить без файлов')
    await note(teacher).fill('')
    for (const [page, name] of [
      [teacher, 'teacher'],
      [expert, 'expert'],
      [psychologist, 'psychologist'],
    ] as const) {
      await click(page, 'Обновить')
      const shared = diary(page).locator('.diary-thread').filter({ hasText: advice })
      await expect(shared).toContainText(answer)
      await expect(shared.locator('.mm-download')).toHaveCount(1)
      await expect(diary(page)).not.toContainText(confidential)
      await capture(page, name)
      await click(page, 'Илья')
      await expect(diary(page).locator('article')).toHaveCount(0)
    }
  } finally {
    await Promise.all([expert.close(), family.close(), psychologist.close()])
  }
})

test('Выбор ученика · большой список, поиск по классу, клавиатура и черновик', async ({ page }) => {
  const invite = await createSchool('Первый класс на опушке', true)
  await enterSchool(page, await invite('list.' + randomUUID(), 'teacher', '0,1'))
  await click(page, 'Мой класс')
  for (const name of ['Лёва', 'Вера', 'Роман', 'Ольга']) {
    await page.getByLabel('Имя ребёнка').fill(name)
    await page.getByLabel('Класс', { exact: true }).fill(name === 'Роман' ? '1 Б' : '1 А')
    await click(page, 'Добавить ученика')
    await click(page, 'Закрыть')
  }
  await page.locator('.roster-list summary').filter({ hasText: 'Вера' }).click()
  await click(page, 'Открыть дневник')
  await note(page).fill('Черновик Веры')
  await page.setViewportSize({ width: 360, height: 800 })
  const picker = page.getByRole('button', { name: /^Выбрать ученика/ })
  await expect(picker).toContainText('Вера')
  await expect(page.locator('.top button:visible')).toHaveCount(0)
  await picker.click()
  await page.getByLabel('Выбрать класс').selectOption('1 Б')
  await expect(page.locator('.pupil-results button')).toHaveCount(1)
  await expect(page.locator('.pupil-results')).toContainText('Роман')
  await page.getByLabel('Выбрать класс').selectOption('')
  await page.getByLabel('Поиск по ученику или классу').fill('лева')
  await expect(page.locator('.pupil-results button')).toHaveCount(1)
  await page.getByRole('button', { name: /Лёва/ }).click()
  await expect(picker).toContainText('Лёва')
  await expect(note(page)).toHaveValue('')
  await picker.focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Поиск по ученику или классу').fill('Вера')
  await page.keyboard.press('Escape')
  await expect(picker).toBeFocused()
  await expect(page.locator('.pupil-results')).toBeHidden()
  await picker.click()
  await page.getByRole('button', { name: /Вера/ }).click()
  await expect(note(page)).toHaveValue('Черновик Веры')
  await click(page, 'Ещё')
  await expect(button(page, 'Конструктор')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(button(page, 'Ещё')).toBeFocused()
})
