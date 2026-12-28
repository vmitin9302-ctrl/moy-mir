import { expect, test, type Page, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'
import { enterSchool } from './supportFixture'
import type { Entry } from '../../packages/contracts'

// These scenarios control the ordering of network responses. The service
// worker and genuine offline reloads have their own coverage in pilot.spec.ts.
test.use({ serviceWorkers: 'block' })

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = async (page: Page, ...names: string[]) => {
  for (const name of names) await button(page, name).click()
}
const inbox = (page: Page) => page.getByRole('button', { name: /^Сообщения/ }).click()
const pupil = (page: Page) => page.locator('.top .switch [aria-pressed=true], .top .one-pupil')
const file = { name: 'Шаги.txt', mimeType: 'text/plain', buffer: Buffer.from('Покажи синий круг') }
const invitePair = async (name: string) => {
  const invite = await createSchool(name, true)
  const teacher = await invite('ctx.' + randomUUID(), 'teacher', '0,1')
  const parent = await invite('ctx.' + randomUUID(), 'parent', '0,1')
  return { invite, parent, teacher }
}
async function expectOneSchool(page: Page) {
  await expect(page.locator('.family-bar')).toHaveCount(0)
  await expect(page.getByLabel('Школа ребёнка')).toHaveCount(0)
  await expect(page.getByText(/Добавить школу|Подключить школу|из другой школы/)).toHaveCount(0)
}
async function teacherAPI(request: APIRequestContext, page: Page, code: string) {
  const Origin = new URL(page.url()).origin
  const auth = await request.post('/api/activate', {
    headers: { Origin },
    data: { code, password: randomUUID() },
  })
  expect(auth.ok()).toBe(true)
  const { context, profile } = await auth.json()
  const headers = { Origin, 'X-Context': context, 'X-School': String(profile.schoolId) }
  return async (data?: object): Promise<Entry[]> => {
    const response = data
      ? await request.post('/api/journal', { headers, data })
      : await request.get('/api/journal', { headers })
    expect(response.ok()).toBe(true)
    return response.json()
  }
}

// Pause delivery after commit. The next interaction happens while the previous
// response is still in flight. A cancelled browser request is also a valid outcome.
async function hold(page: Page, api: string, status?: number) {
  let started!: () => void, release!: () => void, complete!: () => void
  const ready = new Promise<void>((resolve) => (started = resolve))
  const paused = new Promise<void>((resolve) => (release = resolve))
  const delivered = new Promise<void>((resolve) => (complete = resolve))
  await page.route(
    '**/api/' + api,
    async (route) => {
      const response = status ? undefined : await route.fetch()
      started()
      await paused
      try {
        await route.fulfill(status ? { status, json: {} } : { response })
      } finally {
        complete()
      }
    },
    { times: 1 },
  )
  return {
    ready,
    resume: async () => {
      release()
      await delivered
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
    },
  }
}

test('CTX-01 · черновики отдельно для собеседника и ребёнка в двух первых классах до выхода', async ({
  page,
}) => {
  const first = await invitePair('Тихий двор')
  await first.invite('ctx.' + randomUUID(), 'speech', '0,1')
  await movePupil('Тихий двор', 1)
  const password = randomUUID()
  await enterSchool(page, first.parent, password)
  await inbox(page)
  const peer = page.getByLabel('Собеседник')
  const text = page.getByLabel('Текст сообщения')
  await expect(peer.locator('option')).toHaveCount(2)
  await text.fill('Учителю Даши')
  await peer.selectOption({ index: 1 })
  await expect(text).toHaveValue('')
  await text.fill('Логопеду Даши')
  await peer.selectOption({ index: 0 })
  await expect(text).toHaveValue('Учителю Даши')
  await tap(page, 'Илья')
  await expect(text).toHaveValue('')
  await text.fill('Учителю Ильи')
  await tap(page, 'Даша')
  await expect(text).toHaveValue('Учителю Даши')
  await tap(page, 'Дневник')
  await expectOneSchool(page)
  await expect(pupil(page)).toContainText('1 А')
  await tap(page, 'Илья')
  await expect(pupil(page)).toContainText('1 Б')
  await inbox(page)
  await expect(text).toHaveValue('Учителю Ильи')
  await peer.selectOption({ index: 1 })
  await expect(text).toHaveValue('')
  await text.fill('Логопеду Ильи')
  await tap(page, 'Даша')
  await expect(text).toHaveValue('Учителю Даши')
  await peer.selectOption({ index: 1 })
  await expect(text).toHaveValue('Логопеду Даши')
  await tap(page, 'Илья')
  await expect(text).toHaveValue('Учителю Ильи')
  await peer.selectOption({ index: 1 })
  await expect(text).toHaveValue('Логопеду Ильи')
  const { login } = await (await page.request.get('/api/session')).json()
  await tap(page, 'Выйти')
  await page.getByLabel('Логин', { exact: true }).fill(login)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await tap(page, 'Войти')
  await inbox(page)
  await expect(text).toHaveValue('')
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    'Учителю',
  )
})

test('CTX-02 · потеря ответа и повтор отправки того же сообщения', async ({ page }) => {
  const { parent } = await invitePair('Роща у ручья')
  await enterSchool(page, parent)
  await inbox(page)
  const text = page.getByLabel('Текст сообщения')
  const phrase = 'Нашли синий круг'
  await text.fill(phrase)
  let committed = false
  await page.route(
    '**/api/messages',
    async (route) => {
      committed = (await route.fetch()).ok()
      await route.abort()
    },
    { times: 1 },
  )
  await tap(page, 'Отправить сообщение')
  await expect(page.locator('.mailbox [role=alert]')).toBeVisible()
  expect(committed).toBe(true)
  await expect(text).toHaveValue(phrase)
  await tap(page, 'Отправить сообщение')
  const sent = page.locator('.mail-thread article').filter({ hasText: phrase })
  await expect(sent).toHaveCount(1)
  await text.fill(phrase)
  await tap(page, 'Отправить сообщение')
  await expect(sent).toHaveCount(2)
})

test('CTX-03 · клик по текущему ученику сохраняет запись, смена убирает его файл', async ({ page }) => {
  const { teacher } = await invitePair('Весна на реке')
  await enterSchool(page, teacher)
  const text = page.getByLabel('Текст записи')
  const materials = page.locator('input[name=materials]')
  await text.fill('Внутреннее наблюдение')
  await page.locator('select[name=visibility]').selectOption('staff')
  await materials.setInputFiles(file)
  await tap(page, 'Даша')
  await expect(text).toHaveValue('Внутреннее наблюдение')
  await expect(materials).not.toHaveValue('')
  await tap(page, 'Илья')
  await expect(text).toHaveValue('')
  await expect(materials).toHaveValue('')
  await text.fill('Другое задание')
  await tap(page, 'Сохранить')
  await expect(page.locator('.diary article')).toContainText('Другое задание')
  await expect(page.locator('.diary .mm-download')).toHaveCount(0)
  await tap(page, 'Даша')
  await expect(page.locator('.diary article')).toHaveCount(0)
  await expect(text).toHaveValue('Внутреннее наблюдение')
  await expect(page.locator('select[name=visibility]')).toHaveValue('staff')
  await expect(materials).toHaveValue('')
  await expect(button(page, 'Сохранить')).toBeDisabled()
  await tap(page, 'Продолжить без файлов', 'Сохранить')
  await expect(page.locator('.diary article')).toContainText('Только сотрудники')
})

test('CTX-04 · скачивание старого вложения прекращается при переключении', async ({ page }) => {
  const { teacher } = await invitePair('За мостом')
  await enterSchool(page, teacher)
  await page.getByLabel('Текст записи').fill('Первое задание')
  await page.locator('input[name=materials]').setInputFiles(file)
  await tap(page, 'Сохранить')
  const delayed = await hold(page, 'attachment')
  const downloads: string[] = []
  page.on('download', (event) => downloads.push(event.suggestedFilename()))
  await page.getByRole('button', { name: /Скачать Шаги/ }).click()
  await delayed.ready
  await tap(page, 'Илья')
  await delayed.resume()
  await expect(page.locator('.diary .mm-download')).toHaveCount(0)
  await tap(page, 'Даша')
  expect(downloads).toEqual([])
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Скачать Шаги/ }).click()
  expect((await download).suggestedFilename()).toContain(file.name)
})

test('CTX-05 · старый ответ настроек не закрывает новый профиль', async ({ page }) => {
  const { parent } = await invitePair('Сирень и мак')
  await enterSchool(page, parent)
  await tap(page, 'Ещё', 'Настройки ребёнка')
  const large = page.getByLabel('Крупный текст')
  await large.check()
  const delayed = await hold(page, 'learning', 401)
  await tap(page, 'Сохранить настройки')
  await delayed.ready
  await tap(page, 'Илья')
  await expect(large).not.toBeChecked()
  await delayed.resume()
  await expect(pupil(page)).toContainText('Илья')
  await large.check()
  await tap(page, 'Сохранить настройки')
  await expect(page.locator('.learner')).toContainText('Настройки сохранены')
  await tap(page, 'Даша')
  await expect(large).not.toBeChecked()
  await tap(page, 'Илья')
  await expect(large).toBeChecked()
})

test('CTX-06 · поздний ответ семьи не открывает кабинет после выхода, школа всегда одна', async ({
  page,
}) => {
  const first = await invitePair('Клюква')
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('/api/family')) requests.push(r.url())
  })
  await enterSchool(page, first.parent)
  await expect(pupil(page)).toContainText('Даша')
  await expectOneSchool(page)
  await tap(page, 'Илья', 'Аккаунт')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectOneSchool(page)
  await tap(page, 'Закрыть')
  await inbox(page)
  await tap(page, 'Настройки уведомлений')
  await page.getByLabel('Дневник и домашние задания').uncheck()
  const delayed = await hold(page, 'notifications')
  await tap(page, 'Сохранить настройки')
  await delayed.ready
  await tap(page, 'Выйти')
  await expect(button(page, 'Войти')).toBeVisible()
  await delayed.resume()
  await expect(button(page, 'Войти')).toBeVisible()
  await expect(page.locator('.hub')).toHaveCount(0)
  await expectOneSchool(page)
  expect(requests).toEqual([])
})

test('CTX-07 · подтверждённая сервером запись с вложением не дублируется при повторе', async ({
  page,
}) => {
  const { teacher } = await invitePair('Рябинка у реки')
  await enterSchool(page, teacher)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const text = page.getByLabel('Текст записи')
  await text.fill('Первая попытка')
  await page.locator('input[name=materials]').setInputFiles(file)
  let committed = false
  await page.route(
    '**/api/journal',
    async (route) => {
      committed = (await route.fetch()).ok()
      await route.abort()
    },
    { times: 1 },
  )
  await tap(page, 'Сохранить')
  await expect(page.getByText(/Дневник недоступен/)).toBeVisible()
  expect(committed).toBe(true)
  await expect(text).toHaveValue('Первая попытка')
  await tap(page, 'Сохранить')
  await expect(page.locator('.diary article')).toHaveCount(1)
  await expect(page.locator('.diary .mm-download')).toHaveCount(1)
  await expect(text).toHaveValue('')
  await tap(page, 'Илья')
  await expect(page.locator('.diary article')).toHaveCount(0)
})

const animalTask = { kind: 'task', child: 0, lesson: 'habitats', body: 'Кто где живёт?' }
const pending = (page: Page) =>
  page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('mm:pending:v1:')))
const finishAnimals = async (page: Page, password: string) => {
  await tap(page, 'Пруд', 'Дальше', 'Гнездо', 'Дальше', 'Дупло', 'Завершить')
  await page.getByLabel('Пароль взрослого').fill(password)
  await tap(page, 'Вернуться в дневник')
}

test('CTX-08 · заменённое во время урока задание не получает старый результат', async ({
  page,
  request,
}) => {
  const { teacher, parent } = await invitePair('Подснежник и ландыш')
  const password = randomUUID()
  await enterSchool(page, parent, password)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const teacherJournal = await teacherAPI(request, page, teacher)
  const [task] = await teacherJournal(animalTask)
  await tap(page, 'Обновить')
  await page.getByText('Начать дома').click()
  await expect(button(page, 'Пруд')).toBeVisible()
  const [next] = await teacherJournal({
    kind: 'task',
    child: 0,
    editId: task.id,
    taskAction: 'replace',
    lesson: 'shapes',
    body: 'Фигуры',
  })
  expect(next.id).not.toBe(task.id)
  const results: number[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('/api/journal') && r.method() === 'POST')
      results.push(r.postDataJSON().assignment)
  })
  await finishAnimals(page, password)
  await expect(page.getByRole('alert')).toContainText('Задание или версия урока изменились')
  await expect(page.locator('.diary article').first()).toContainText('Фигуры')
  await expect(page.getByText('Домашнее занятие сохранено')).toHaveCount(0)
  expect(results).toEqual([task.id])
  expect(await pending(page)).toEqual([])
  expect((await teacherJournal()).filter((e) => e.kind === 'result')).toEqual([])
  await teacherJournal({
    kind: 'task',
    child: 0,
    editId: next.id,
    taskAction: 'cancel',
    body: 'Задание отменено',
  })
  await tap(page, 'Обновить дневник')
  await expect(page.getByText('Задание отменено учителем')).toBeVisible()
  await expect(page.getByText('Начать дома')).toHaveCount(0)
})

test('CTX-09 · очистка очереди не стирает новое завершение в другой вкладке', async ({
  page,
  request,
}) => {
  const { teacher, parent } = await invitePair('Каштановая аллея')
  await enterSchool(page, parent)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const teacherJournal = await teacherAPI(request, page, teacher)
  const [first] = await teacherJournal(animalTask)
  const [second] = await teacherJournal({ ...animalTask, child: 1 })
  const { profile } = await (await page.request.get('/api/session')).json()
  const key = 'mm:pending:v1:' + profile.preferenceScope
  const write = (ids: number[]) =>
    page.evaluate(({ key, ids }) => localStorage.setItem(key, JSON.stringify(ids)), { key, ids })
  await write([first.id])
  const flushed: number[] = []
  await page.route('**/api/journal', async (route) => {
    if (route.request().method() === 'POST') {
      const response = await route.fetch()
      flushed.push(route.request().postDataJSON().assignment)
      if (flushed.length === 1) await write([first.id, second.id])
      await route.fulfill({ response })
    } else await route.continue()
  })
  await tap(page, 'Обновить')
  await expect(page.locator('.diary article').first()).toContainText('после восстановления связи')
  expect(await pending(page)).toEqual([[key, JSON.stringify([second.id])]])
  await tap(page, 'Илья', 'Обновить')
  await expect(page.locator('.diary article').first()).toContainText('после восстановления связи')
  expect(await pending(page)).toEqual([])
  expect(flushed).toEqual([first.id, second.id])
  const saved = (await teacherJournal()).filter((e) => e.kind === 'result')
  expect(saved.map((e) => [e.assignment, e.child])).toEqual([
    [second.id, 1],
    [first.id, 0],
  ])
})

async function movePupil(school: string, child: number) {
  const { runtime } = await import('../../packages/database/connect.ts')
  const pool = runtime()
  try {
    const moved = await pool.query(
      `WITH target AS (
       INSERT INTO classes(school,name) SELECT id,'1 Б' FROM schools WHERE name=$1 RETURNING id,school
      ) UPDATE pupils p SET class_id=t.id FROM target t WHERE p.school=t.school AND child=$2`,
      [school, child],
    )
    expect(moved.rowCount).toBe(1)
  } finally {
    await pool.end()
  }
}

test('CTX-10 · выбор класса, двойное назначение, адресат и уведомление', async ({ page }) => {
  const school = 'Золотой лист'
  const { teacher, parent } = await invitePair(school)
  await movePupil(school, 1)
  await enterSchool(page, teacher)
  const classes = page.getByLabel('Выбрать класс')
  await classes.selectOption('1 Б')
  await expect(pupil(page)).toContainText('Илья')
  await expect(button(page, 'Даша')).toHaveCount(0)
  await tap(page, 'Все уроки', 'Животные')
  await page.locator('.assign-class summary').click()
  const held = await hold(page, 'journal')
  let posts = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/api/journal') && r.method() === 'POST') posts++
  })
  const send = button(page, 'Подтвердить назначение всему классу')
  await send.dblclick()
  await held.ready
  await expect(classes).toBeDisabled()
  await held.resume()
  await expect(page.locator('.lesson-plan [role=status]')).toContainText('классу 1 Б')
  expect(posts).toBe(1)
  await classes.selectOption('1 А')
  await expect(pupil(page)).toContainText('Даша')
  await expect(page.locator('.diary article')).toHaveCount(0)
  await page.locator('.assign-class summary').click()
  await expect(page.locator('.assign-class')).not.toContainText('классу 1 Б')
  await tap(page, 'Выйти')
  await expect(button(page, 'Войти')).toBeVisible()
  await enterSchool(page, parent)
  await expect(page.getByText('Пока нет домашних заданий')).toBeVisible()
  await inbox(page)
  await expect(page.locator('.mail-other')).toContainText('Илья (1)')
  await expect(page.locator('.mailbox aside article')).toHaveCount(0)
  await tap(page, 'Илья')
  await expect(page.locator('.mailbox aside article')).toContainText('Кто где живёт?')
  await tap(page, 'Прочитать всё')
  await expect(page.locator('.unread-pill')).toHaveCount(0)
})

test('CTX-11 · результат ученика 1 Б сохраняется только по его заданию, задание 1 А остаётся открытым', async ({
  page,
  request,
}) => {
  const first = await invitePair('Северный ветер')
  await movePupil('Северный ветер', 1)
  const password = randomUUID()
  await enterSchool(page, first.parent, password)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const teacherJournal = await teacherAPI(request, page, first.teacher)
  const [sibling] = await teacherJournal({ ...animalTask, child: 0, body: 'Вопросы Даши' })
  const [task] = await teacherJournal({ ...animalTask, child: 1 })
  expect(task.id).not.toBe(sibling.id)
  await tap(page, 'Обновить')
  await expect(page.locator('.diary article')).toContainText('Вопросы Даши')
  await tap(page, 'Илья', 'Ещё', 'Настройки ребёнка')
  await page.getByRole('combobox', { name: 'Оформление' }).selectOption('contrast')
  await tap(page, 'Сохранить настройки')
  await expect(page.locator('.learner')).toContainText('Настройки сохранены')
  await tap(page, 'Дневник')
  await page.getByText('Начать дома').click()
  await expect(page.locator('.mm-lesson')).toHaveAttribute('data-theme', 'contrast')
  await finishAnimals(page, password)
  await expect(page.getByText('Домашнее занятие сохранено')).toBeVisible()
  await expect(pupil(page)).toContainText('Илья')
  const saved = (await teacherJournal()).filter((e) => e.kind === 'result')
  expect(saved.map((e) => [e.assignment, e.child])).toEqual([[task.id, 1]])
  await tap(page, 'Даша')
  await expect(page.locator('.diary article')).toHaveCount(1)
  await expect(page.locator('.diary article')).toContainText('Вопросы Даши')
  await expect(page.getByText('Начать дома')).toBeVisible()
  await tap(page, 'Ещё', 'Настройки ребёнка')
  await expect(page.getByRole('combobox', { name: 'Оформление' })).toHaveValue('normal')
  await tap(page, 'Илья')
  await expect(page.getByRole('combobox', { name: 'Оформление' })).toHaveValue('contrast')
  await tap(page, 'Дневник')
  await expect(page.getByText('Все задания выполнены')).toBeVisible()
  await expectOneSchool(page)
  expect(await pending(page)).toEqual([])
})

test('CTX-12 · во время загрузки другого диалога скрыты прежний текст и адресат', async ({ page }) => {
  const { invite, parent } = await invitePair('Весёлый парус')
  await invite('ctx.' + randomUUID(), 'speech', '0,1')
  await enterSchool(page, parent)
  await inbox(page)
  const peer = page.getByLabel('Собеседник')
  const text = page.getByLabel('Текст сообщения')
  await text.fill('Реплика для учителя')
  await tap(page, 'Отправить сообщение')
  await expect(page.locator('.mail-thread')).toContainText('Реплика для учителя')
  await text.fill('Только для учителя')
  const delayed = await hold(page, 'messages')
  await peer.selectOption({ index: 1 })
  await delayed.ready
  await expect(text).toBeDisabled()
  await expect(text).toHaveValue('')
  await expect(page.locator('.mail-thread')).not.toContainText('Реплика для учителя')
  await tap(page, 'Илья')
  await expect(text).toBeEnabled()
  await text.fill('Второй ученик')
  await delayed.resume()
  await expect(text).toHaveValue('Второй ученик')
  await expect(peer.locator('option:checked')).toContainText('Учитель')
  await tap(page, 'Даша')
  await expect(text).toHaveValue('Только для учителя')
})

test('CTX-13 · старый отказ библиотеки не закрывает обновлённый сеанс', async ({ page }) => {
  const { teacher } = await invitePair('Сосновая поляна')
  const password = randomUUID()
  await enterSchool(page, teacher, password)
  await tap(page, 'Ещё', 'Библиотека школы')
  await expect(button(page, 'Обновить список')).toBeEnabled()
  const delayed = await hold(page, 'catalog', 401)
  await tap(page, 'Обновить список')
  await delayed.ready
  await tap(page, 'Аккаунт')
  const newPassword = randomUUID()
  await page.getByLabel('Текущий пароль').fill(password)
  await page.getByLabel('Новый пароль').fill(newPassword)
  await page.getByLabel('Повторите пароль').fill(newPassword)
  await tap(page, 'Сменить пароль')
  await expect(page.getByText('Пароль изменён.')).toBeVisible()
  await tap(page, 'Закрыть')
  await expect(button(page, 'Обновить список')).toBeEnabled()
  await delayed.resume()
  await expect(button(page, 'Дневник')).toBeEnabled()
  await tap(page, 'Дневник', 'Обновить')
  await expect(button(page, 'Обновить')).toBeEnabled()
})

test('CTX-14 · выход немедленно скрывает данные даже при задержке подтверждения', async ({ page }) => {
  const { teacher } = await invitePair('Тёплый берег')
  await enterSchool(page, teacher)
  await page.getByLabel('Текст записи').fill('Пример служебного комментария')
  const delayed = await hold(page, 'logout')
  await tap(page, 'Выйти')
  await delayed.ready
  await expect(page.locator('.hub')).toHaveCount(0)
  await expect(page.getByLabel('Текст записи')).toHaveCount(0)
  await delayed.resume()
  await expect(button(page, 'Войти')).toBeVisible()
})

test('CTX-15 · перевод ученика во время назначения не меняет класс получателей', async ({ page }) => {
  const school = 'Три сосны'
  const { teacher, parent } = await invitePair(school)
  await enterSchool(page, teacher)
  await page.locator('.assign-class summary').click()
  await expect(page.locator('.assign-class')).toContainText('1 А')
  await movePupil(school, 0)
  const response = page.waitForResponse('**/api/journal')
  await tap(page, 'Подтвердить назначение всему классу')
  expect((await response).status()).toBe(409)
  await expect(page.locator('.lesson-plan [role=status]')).toContainText('никому не назначено')
  await tap(page, 'Выйти')
  await expect(button(page, 'Войти')).toBeVisible()
  await enterSchool(page, parent)
  await expect(button(page, 'Дневник')).toBeEnabled()
  await expect(page.locator('.diary article')).toHaveCount(0)
  await tap(page, 'Илья')
  await expect(page.locator('.diary article')).toHaveCount(0)
})

test('CTX-16 · ключ отправки не переносится в другой диалог или к другому ребёнку', async ({ page }) => {
  const { invite, parent } = await invitePair('Встреча друзей')
  await invite('ctx.' + randomUUID(), 'tutor', '0,1')
  await enterSchool(page, parent)
  await inbox(page)
  const contacts = page.getByLabel('Собеседник').locator('option')
  await expect(contacts).toHaveCount(2)
  const ids = await contacts.evaluateAll((list) =>
    list.map((o) => Number((o as HTMLOptionElement).value)),
  )
  const { context, profile } = await (await page.request.get('/api/session')).json()
  const headers = {
    Origin: new URL(page.url()).origin,
    'X-Context': context,
    'X-School': String(profile.schoolId),
  }
  const message = { kind: 'send', child: 0, to: ids[0], body: 'Играем в пары', requestId: randomUUID() }
  const send = (patch: object) =>
    page.request.post('/api/messages', { headers, data: { ...message, ...patch } })
  const sent = await Promise.all([send({}), send({})])
  for (const response of sent) {
    expect(response.status()).toBe(200)
    const data = await response.json()
    expect(data.messages).toHaveLength(1)
    expect(data.messages[0]).not.toHaveProperty('requestId')
  }
  expect((await send({ child: 1 })).status()).toBe(409)
  expect((await send({ to: ids[1] })).status()).toBe(409)
  expect((await send({ body: 'Другой текст' })).status()).toBe(409)
  expect((await send({ requestId: 'not-a-uuid' })).status()).toBe(400)
  await tap(page, 'Обновить сообщения')
  await expect(page.locator('.mail-thread article')).toHaveCount(1)
  await tap(page, 'Илья')
  await expect(page.locator('.mail-thread article')).toHaveCount(0)
})

test('CTX-17 · сохранённый урок не создаёт лишней версии, черновик защищён при открытии острова', async ({
  page,
}) => {
  const { teacher } = await invitePair('Озёрный край')
  await enterSchool(page, teacher)
  await tap(page, 'Ещё', 'Конструктор', 'На старт!', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await expect(button(page, 'Сохранить урок')).toBeDisabled()
  await page.getByLabel('Название урока').fill('Другой заголовок')
  await expect(button(page, 'Сохранить урок')).toBeEnabled()
  page.once('dialog', (dialog) => void dialog.dismiss())
  await tap(page, 'Остров приключений')
  await expect(page.getByLabel('Название урока')).toHaveValue('Другой заголовок')
  await tap(page, 'Сохранить урок')
  await expect(page.locator('.builder')).toContainText('Редактирование · версия 2')
})

test('CTX-18 · ответ сохранённых настроек уведомлений применяется только к адресату', async ({
  page,
}) => {
  const { parent } = await invitePair('Песочная коса')
  await enterSchool(page, parent)
  await inbox(page)
  await tap(page, 'Настройки уведомлений')
  const diary = page.getByLabel('Дневник и домашние задания')
  await diary.uncheck()
  const delayed = await hold(page, 'notifications')
  await tap(page, 'Сохранить настройки')
  await delayed.ready
  await tap(page, 'Илья', 'Настройки уведомлений')
  await expect(diary).toBeChecked()
  await delayed.resume()
  await expect(diary).toBeChecked()
  await expect(page.locator('.mail-settings')).toContainText('Илья')
  await tap(page, 'Даша', 'Настройки уведомлений')
  await expect(diary).not.toBeChecked()
})

test('CTX-19 · сохранение другому ученику не забывает неподтверждённую запись', async ({ page }) => {
  const { teacher } = await invitePair('Лазурный ручей')
  await enterSchool(page, teacher)
  const text = page.getByLabel('Текст записи')
  await text.fill('Запись первой ученице')
  let committed = false
  await page.route(
    '**/api/journal',
    async (route) => {
      committed = (await route.fetch()).ok()
      await route.abort()
    },
    { times: 1 },
  )
  await tap(page, 'Сохранить')
  await expect(page.getByText(/Дневник недоступен/)).toBeVisible()
  expect(committed).toBe(true)
  await tap(page, 'Илья')
  await text.fill('Запись второму ученику')
  await tap(page, 'Сохранить')
  await expect(text).toHaveValue('')
  await tap(page, 'Даша')
  await expect(text).toHaveValue('Запись первой ученице')
  await tap(page, 'Сохранить')
  await expect(text).toHaveValue('')
  await page.reload()
  await expect(button(page, 'Дневник')).toBeEnabled()
  await expect(page.locator('.diary article')).toHaveCount(1)
  await expect(page.locator('.diary article')).toContainText('Запись первой ученице')
})

test('CTX-20 · шаблон наблюдения не содержит название урока другого ребёнка', async ({
  page,
  request,
}) => {
  const { teacher, parent } = await invitePair('Зелёная птица')
  const password = randomUUID()
  await enterSchool(page, parent, password)
  const journal = await teacherAPI(request, page, teacher)
  await journal(animalTask)
  await tap(page, 'Обновить')
  await page.getByText('Начать дома').click()
  await finishAnimals(page, password)
  await expect(page.getByText('Домашнее занятие сохранено')).toBeVisible()
  await tap(page, 'Илья', 'Вставить шаблон')
  const text = page.getByLabel('Текст записи')
  await expect(text).not.toHaveValue('')
  await expect(text).not.toHaveValue(/Кто где живёт/)
})

test('CTX-21 · у двух педагогов одного ученика разные точки продолжения урока', async ({ page }) => {
  const { teacher, invite } = await invitePair('Голубая почта')
  const other = await invite('ctx.' + randomUUID(), 'teacher', '0,1')
  async function start(code: string) {
    await enterSchool(page, code)
    await tap(page, 'Все уроки', 'Животные')
    await page.getByText('Открыть урок').click()
    await tap(page, 'Начать урок')
  }
  await start(teacher)
  const title = page.locator('.mm-lesson h1')
  await expect(title).toContainText('Где живёт рыбка')
  await tap(page, 'Пруд', 'Дальше')
  await expect(title).toContainText('Куда вернётся птенец')
  await tap(page, 'Пауза и настройки', 'Выйти из урока', 'Выйти без сохранения')
  await expect(button(page, 'Ко входу')).toBeVisible()
  await start(other)
  await expect(title).toContainText('Где живёт рыбка')
})

test('CTX-22 · отзыв доступа во время урока исключает отправку результата другому ребёнку', async ({
  page,
  request,
}) => {
  const { teacher, parent } = await invitePair('Первая тропа')
  const password = randomUUID()
  await enterSchool(page, parent, password)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const { login } = await (await page.request.get('/api/session')).json()
  const journal = await teacherAPI(request, page, teacher)
  await journal({ ...animalTask, child: 1 })
  await tap(page, 'Илья', 'Обновить')
  await page.getByText('Начать дома').click()
  await expect(button(page, 'Пруд')).toBeVisible()
  const { runtime } = await import('../../packages/database/connect.ts')
  const pool = runtime()
  try {
    const result = await pool.query(
      'UPDATE membership SET active=false WHERE child=1 AND account=(SELECT id FROM accounts WHERE login=$1)',
      [login],
    )
    expect(result.rowCount).toBe(1)
  } finally {
    await pool.end()
  }
  let posts = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/api/journal') && r.method() === 'POST') posts++
  })
  await finishAnimals(page, password)
  await expect(pupil(page)).toContainText('Даша')
  await expect(page.getByRole('alert')).toContainText('Доступ к ученику изменился')
  await expect(page.getByText('Домашнее занятие сохранено')).toHaveCount(0)
  await tap(page, 'Обновить дневник')
  await expect(button(page, 'Дневник')).toBeEnabled()
  expect(posts).toBe(0)
  expect(await pending(page)).toEqual([])
  expect((await journal()).filter((e) => e.kind === 'result')).toEqual([])
})

test('CTX-23 · смена раздела отменяет ответы истории урока и обмена', async ({ page }) => {
  const { teacher } = await invitePair('Тихая пристань')
  await enterSchool(page, teacher)
  await tap(page, 'Ещё', 'Конструктор', 'На старт!', 'Сохранить урок')
  const history = await hold(page, 'revisions', 401)
  await page.locator('.revision-panel summary').first().click()
  await history.ready
  await tap(page, 'Ещё', 'Библиотека школы')
  await history.resume()
  await page.locator('.exchange summary').click()
  await expect(button(page, 'Обновить обмен')).toBeEnabled()
  const exchange = await hold(page, 'exchange', 401)
  await tap(page, 'Обновить обмен')
  await exchange.ready
  await tap(page, 'Дневник')
  await exchange.resume()
  await expect(button(page, 'Дневник')).toHaveAttribute('aria-pressed', 'true')
})

test('CTX-24 · возврат в оставленную вкладку после выхода в соседней', async ({ page, context }) => {
  const { teacher } = await invitePair('Радужный мост')
  await enterSchool(page, teacher)
  await expect(button(page, 'Дневник')).toBeEnabled()
  const tab = await context.newPage()
  await tab.goto('/school')
  await tap(tab, 'Выйти')
  await expect(button(tab, 'Войти')).toBeVisible()
  await page.bringToFront()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('heading', { name: 'Сеанс завершён' })).toBeVisible()
  await expect(page.locator('.hub')).toHaveCount(0)
})

for (const changed of [false, true]) {
  const name = changed
    ? 'CTX-26 · изменение состава во время урока отменяет запись всему классу'
    : 'CTX-25 · групповой урок без личных данных с общей записью каждому ученику'
  test(name, async ({ page }) => {
    const school = changed ? 'Лесная школа' : 'Синий мостик'
    const { teacher } = await invitePair(school)
    const password = randomUUID()
    await enterSchool(page, teacher, password)
    await tap(page, 'Все уроки', 'Животные')
    await page.getByText('Открыть урок').click()
    await page.locator('.class-lesson summary').click()
    await expect(page.locator('.class-lesson')).toContainText('Даша, Илья')
    const body = await page.locator('.class-lesson blockquote').innerText()
    expect(body).toContain('Кто где живёт?')
    expect(body).not.toMatch(/Даша|Илья/)
    const personal: string[] = []
    page.on('request', (r) => {
      const path = new URL(r.url()).pathname
      if (['/api/cards', '/api/learning'].includes(path)) personal.push(path)
    })
    await tap(page, 'Начать для всего класса')
    await expect(button(page, 'Пруд')).toBeVisible()
    expect(personal).toEqual([])
    await expect(page.locator('body')).not.toContainText('Даша')
    await expect(page.locator('body')).not.toContainText('Илья')
    expect((await page.request.get('/api/session')).status()).toBe(401)
    if (changed) await movePupil(school, 1)
    await tap(
      page,
      'Пруд',
      'Дальше',
      'Гнездо',
      'Дальше',
      'Дупло',
      'Дальше',
      'Пруд',
      'Дупло',
      'Гнездо',
      'Завершить',
    )
    await page.getByLabel('Пароль взрослого').fill(password)
    const posted = page.waitForResponse(
      (r) => r.url().endsWith('/api/journal') && r.request().method() === 'POST',
    )
    await tap(page, 'Открыть кабинет')
    const response = await posted
    expect(response.request().postDataJSON()).toMatchObject({
      kind: 'school',
      body,
      classLesson: true,
      expectedClass: '1 А',
      expectedChildren: [0, 1],
    })
    expect(response.status()).toBe(changed ? 409 : 200)
    if (changed) await expect(page.getByRole('alert')).toContainText('не добавлена ни одному ученику')
    else await expect(page.getByText('Запись об уроке добавлена в дневники класса 1 А.')).toBeVisible()
    for (const child of ['Даша', 'Илья']) {
      await tap(page, child)
      await expect(page.locator('.diary article')).toHaveCount(changed ? 0 : 1)
      if (!changed) await expect(page.locator('.diary article')).toContainText(body)
    }
  })
}
