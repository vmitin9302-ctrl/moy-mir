import { test, expect, type Page } from '@playwright/test'
import { createSchool } from './fixture'
import { enterSchool } from './supportFixture'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

test('ДЗ-1. Учитель уточняет задание, заменяет урок и отменяет выдачу для одного ребёнка', async ({
  page,
  browser,
  baseURL,
}, info) => {
  const invite = await createSchool('Ромашка', true)
  await enterSchool(page, await invite('camomile.teacher', 'teacher', '0,1'))
  await click(page, 'Назначить на дом')
  await click(page, 'Изменить задание')
  await page.getByLabel('Текст задания').fill('Сначала покажите яблоко')
  await click(page, 'Сохранить задание')
  await expect(page.getByText('Задание изменено', { exact: true })).toBeVisible()
  await click(page, 'Илья')
  await expect(page.getByText('Сначала покажите яблоко')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Назначить на дом' })).toBeEnabled()
  await click(page, 'Даша')
  const home = await browser.newPage({ baseURL })
  try {
    await enterSchool(home, await invite('camomile.parent', 'parent', '0,1'))
    await expect(home.locator('.lesson-plan .task-note')).toContainText('Сначала покажите яблоко')
    await expect(home.getByRole('button', { name: 'Изменить задание' })).toHaveCount(0)
    await expect(home.getByRole('button', { name: 'Отменить задание' })).toHaveCount(0)
    await click(page, 'Все уроки')
    const selected = await page.locator('[data-lesson="shapes"]').getAttribute('title')
    await page.locator('[data-lesson="shapes"]').click()
    await click(page, 'Изменить задание')
    const replace = page.getByRole('checkbox', { name: /Заменить урок на/ })
    await replace.check()
    await expect(page.getByLabel('Текст задания')).toHaveValue(selected!)
    await click(page, 'Все уроки')
    await page.locator('[data-lesson="counting"]').click()
    await expect(replace).not.toBeChecked()
    await expect(page.getByLabel('Текст задания')).toHaveValue('Сначала покажите яблоко')
    await replace.check()
    await page.getByLabel('Текст задания').fill('Посчитайте предметы')
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await page.locator('.task-editor').screenshot({ path: info.outputPath('assignment.png') })
    await click(page, 'Сохранить задание')
    await expect(page.locator('.diary')).toContainText('Посчитайте предметы')
    await home.reload()
    await expect(home.locator('.lesson-plan .task-note')).toContainText('Посчитайте предметы')
    await expect(home.locator('.tile .lesson-counting')).toBeVisible()
    await expect(home.getByText('Прежняя версия')).toHaveCount(2)
    await click(page, 'Отменить задание')
    await click(page, 'Оставить задание')
    await click(page, 'Отменить задание')
    await click(page, 'Подтвердить отмену')
    await expect(page.getByRole('button', { name: 'Назначить на дом' })).toBeEnabled()
    await click(home, 'Обновить')
    await expect(home.getByText('Задание отменено учителем')).toBeVisible()
    await expect(home.getByText('Начать дома')).toHaveCount(0)
    await click(home, 'Илья')
    await expect(home.getByText('Пока нет домашних заданий')).toBeVisible()
    await expect(home.getByText('Посчитайте предметы')).toHaveCount(0)
    await click(page, 'Назначить на дом')
    await expect(page.getByRole('button', { name: 'Изменить задание' })).toBeVisible()
    await click(home, 'Даша')
    await click(home, 'Обновить')
    await expect(home.getByText('Начать дома')).toBeVisible()
  } finally {
    await home.close()
  }
})

test('МР-1. Специалист меняет шаги, старые записи видны семье, устаревшая форма не сохраняется', async ({
  page,
  browser,
  baseURL,
}, info) => {
  const invite = await createSchool('Черёмуха', true)
  await enterSchool(page, await invite('cherry.speech', 'speech', '0,1'))
  await click(page, 'Ещё')
  await click(page, 'Индивидуальный маршрут')
  await page.locator('[name=title]').fill('Выбрать два плода')
  await page.locator('[name=steps]').fill('Яблоко\nГруша')
  await click(page, 'Добавить цель')
  await page.locator('[name=completed]').selectOption('2')
  await page.locator('[name=body]').fill('Нашли оба плода')
  await page.locator('[name=recommendation]').fill('Повторите вместе')
  await click(page, 'Сохранить оценку')
  await expect(page.getByText('Нашли оба плода')).toBeVisible()
  const home = await browser.newPage({ baseURL })
  try {
    await enterSchool(home, await invite('cherry.parent', 'parent'))
    await click(home, 'Ещё')
  await click(home, 'Индивидуальный маршрут')
    await home.getByLabel('Наблюдение дома').fill('Показали грушу дома')
    await click(home, 'Добавить наблюдение')
    await expect(home.getByText('Показали грушу дома')).toBeVisible()
    await expect(home.getByRole('button', { name: 'Изменить цель' })).toHaveCount(0)
    await home.getByLabel('Наблюдение дома').fill('Наблюдение по старой версии')
    await click(page, 'Изменить цель')
    await expect(page.locator('[name=title]')).toHaveValue('Выбрать два плода')
    await page.locator('[name=title]').fill('Назвать овощ')
    await page.locator('[name=steps]').fill('Морковь')
    await click(page, 'Сохранить цель')
    await expect(page.getByText('Новые шаги ещё не оценены')).toBeVisible()
    await expect(page.getByText('Показали грушу дома')).toBeVisible()
    await expect(page.getByText('Освоено 2 из 2')).toBeVisible()
    await click(home, 'Добавить наблюдение')
    await expect(home.getByRole('alert')).toContainText('Цель изменилась')
    await expect(home.getByLabel('Наблюдение дома')).toHaveValue('Наблюдение по старой версии')
    await click(home, 'Загрузить актуальную цель')
    await expect(home.getByRole('heading', { name: 'Назвать овощ' })).toBeVisible()
    await expect(home.getByLabel('Наблюдение дома')).toHaveValue('Наблюдение по старой версии')
    await expect(home.getByLabel('Черновик подходит к обновлённой цели')).not.toBeChecked()
    await home.getByText(/Прежние версии цели/).click()
    await expect(home.getByText('Выбрать два плода')).toBeVisible()
    await expect(home.getByText('Показали грушу дома')).toBeVisible()
    await expect(
      home.locator('.route-current article').filter({ hasText: 'Наблюдение по старой версии' }),
    ).toHaveCount(0)
    await home.setViewportSize({ width: 375, height: 812 })
    expect(await home.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await home.locator('.route-current').screenshot({ path: info.outputPath('goal.png') })
    await click(home, 'Отчёт')
    await expect(home.locator('.report-sheet')).toContainText('Освоено 2 из 2')
    await expect(home.locator('.report-sheet')).not.toContainText('Освоено 2 из 1')
    await expect(home.locator('.report-sheet')).toContainText('Показали грушу дома')
    await click(home, 'К маршруту')
    await home.getByLabel('Наблюдение дома').fill('Выбрали морковь')
    await home.getByLabel('Черновик подходит к обновлённой цели').check()
    await click(home, 'Добавить наблюдение')
    await expect(home.getByText('Выбрали морковь', { exact: true })).toBeVisible()
    await expect(home.getByLabel('Черновик подходит к обновлённой цели')).toHaveCount(0)
    await click(page, 'Илья')
    await expect(page.locator('[name=title]')).toHaveValue('')
    await expect(page.locator('.routes')).not.toContainText('Показали грушу дома')
    await click(page, 'Даша')
    await expect(page.getByRole('heading', { name: 'Назвать овощ' })).toBeVisible()
  } finally {
    await home.close()
  }
})

test('ДН-2. Двойная отправка и смена ученика во время чтения вложения ответа', async ({ page }) => {
  const invite = await createSchool('Вишнёвый сад', true)
  await enterSchool(page, await invite('orchard.teacher', 'teacher', '0,1'))
  await click(page, 'Назначить на дом')
  await click(page, 'Ответить')
  const box = page.locator('.diary form')
  await box.getByLabel('Текст ответа').fill('Только для первого дневника')
  await box.locator('input[type=file]').setInputFiles({
    name: 'Плоды.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Груша'),
  })
  await page.evaluate(() => {
    const arrayBuffer = File.prototype.arrayBuffer
    File.prototype.arrayBuffer = async function () {
      await new Promise((resolve) => window.addEventListener('continue-read', resolve, { once: true }))
      return arrayBuffer.call(this)
    }
  })
  const posts: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('/api/journal') && r.method() === 'POST') posts.push(r.postDataJSON().kind)
  })
  await box.evaluate((form: HTMLFormElement) => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect(box.getByRole('button', { name: 'Отправить ответ' })).toBeDisabled()
  await click(page, 'Илья')
  await page.evaluate(() => window.dispatchEvent(new Event('continue-read')))
  await click(page, 'Даша')
  await click(page, 'Обновить')
  await expect(page.locator('.diary')).not.toContainText('Только для первого дневника')
  expect(posts).toEqual([])
  await click(page, 'Ответить')
  await box.getByLabel('Текст ответа').fill('Новая попытка')
  await box.evaluate((form: HTMLFormElement) => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect(page.getByText('Новая попытка', { exact: true })).toBeVisible()
  expect(posts).toEqual(['reply'])
})

test('ДН-3. Старая вкладка не перезаписывает новую заметку и сохраняет черновик', async ({ page }) => {
  const invite = await createSchool('Луговые травы')
  await enterSchool(page, await invite('grass.teacher', 'teacher'))
  await page.getByLabel('Текст записи').fill('Нашли клевер')
  await click(page, 'Сохранить')
  await page.getByLabel('Поиск по записям').fill('клевер')
  await click(page, 'Изменить')
  await page.getByLabel('Исправленный текст').fill('Черновик первой вкладки')
  const other = await page.context().newPage()
  try {
    await other.goto(page.url())
    await click(other, 'Изменить')
    await other.getByLabel('Исправленный текст').fill('Уточнение из другой вкладки')
    await click(other, 'Сохранить изменения')
    await expect(other.getByText('Уточнение из другой вкладки', { exact: true })).toBeVisible()
    const result = page.waitForResponse('**/api/journal')
    await click(page, 'Сохранить изменения')
    expect((await result).status()).toBe(409)
    await expect(page.getByRole('alert')).toContainText('Запись уже изменена')
    await click(page, 'Обновить дневник')
    await expect(
      page.locator('.diary article > div').filter({ hasText: /^Уточнение из другой вкладки$/ }),
    ).toBeVisible()
    await expect(page.getByLabel('Исправленный текст')).toHaveValue('Черновик первой вкладки')
    await expect(page.getByRole('button', { name: 'Сохранить изменения' })).toBeDisabled()
    await click(page, 'Отмена')
    await expect(page.getByLabel('Поиск по записям')).toBeEnabled()
    await page.getByLabel('Поиск по записям').clear()
    await click(page, 'Изменить')
    await expect(page.getByLabel('Исправленный текст')).toHaveValue('Уточнение из другой вкладки')
  } finally {
    await other.close()
  }
})

test('РС-1. Редактирование серии в старой вкладке не отменяет более позднюю правку', async ({
  page,
}) => {
  const invite = await createSchool('Сосновый бор')
  await enterSchool(page, await invite('pine.teacher', 'teacher'))
  await click(page, 'Расписание')
  await click(page, 'Добавить занятие')
  await page.getByLabel('Название занятия').fill('Два занятия')
  await page.getByLabel('Число занятий').fill('2')
  await click(page, 'Сохранить занятие')
  await expect(page.getByText('Занятие добавлено.')).toBeVisible()
  const fresh = await page.context().newPage()
  try {
    await fresh.goto(page.url())
    await click(fresh, 'Расписание')
    await click(fresh, 'Следующая неделя')
    await click(fresh, 'Изменить')
    await fresh.getByLabel('Название занятия').fill('Новое занятие во второй неделе')
    await click(fresh, 'Сохранить занятие')
    await expect(fresh.getByText('Занятие изменено.')).toBeVisible()
    await click(page, 'Отменить занятие')
    await page.getByLabel('Это и следующие занятия').check()
    await click(page, 'Да, отменить')
    await expect(page.getByRole('alert')).toContainText('Обновите расписание')
    await click(page, 'Закрыть')
    await click(page, 'Обновить расписание')
    await expect(page.getByText('Два занятия')).toBeVisible()
    await click(page, 'Следующая неделя')
    await expect(page.getByText('Новое занятие во второй неделе')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Изменить', exact: true })).toBeEnabled()
  } finally {
    await fresh.close()
  }
})

for (const desk of ['Расписание', 'Журнал']) {
  test('РС-2. ' + desk + ' игнорирует ответ старого профиля после переключения', async ({ page }) => {
    const invite = await createSchool('Кедр · ' + desk, true)
    await enterSchool(
      page,
      await invite(desk === 'Журнал' ? 'cedar.book' : 'cedar.plan', 'teacher', '0,1'),
    )
    await click(page, 'Расписание')
    await click(page, 'Добавить занятие')
    await page.getByLabel('Название занятия').fill('Наблюдаем за птицами')
    await page.getByLabel('Дата', { exact: true }).fill('2023-05-01')
    await click(page, 'Сохранить занятие')
    await expect(page.getByText('Занятие добавлено.')).toBeVisible()
    if (desk === 'Журнал') await click(page, desk)
    let release!: () => void
    const wait = new Promise<void>((resolve) => {
      release = resolve
    })
    let finish!: () => void
    const sent = new Promise<void>((resolve) => {
      finish = resolve
    })
    await page.route('**/api/schedule', async (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      await wait
      try {
        await route.fulfill({ status: 403, json: {} })
      } finally {
        finish()
      }
    })
    const captured = page.waitForRequest(
      (r) => r.url().endsWith('/api/schedule') && r.method() === 'POST',
    )
    await page.getByLabel('Посещаемость', { exact: true }).selectOption('present')
    await captured
    await click(page, 'Илья')
    await expect(page.getByRole('button', { name: 'Илья', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    release()
    await sent
    await click(page, 'Дневник')
    await expect(page.getByRole('heading', { name: /Дневник · Илья/ })).toBeVisible()
    await expect(page.getByText('Сеанс завершён')).toHaveCount(0)
  })
}
