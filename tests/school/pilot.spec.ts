import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createSchool } from './fixture'
import { enterSchool } from './supportFixture'

test('Сцена с предметом, класс, автономное завершение и повторный вход семьи', async ({
  page,
  context,
}) => {
  test.setTimeout(180000)
  const invite = await createSchool('Четыре сезона', true)
  const password = randomUUID(),
    login = 'family.' + randomUUID()
  const teacher = await invite('author.' + randomUUID(), 'teacher', '0,1')
  const parent = await invite(login, 'parent', '1')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const label = (name: string) =>
    ['Мир', 'Герой', 'Учебный предмет', 'Действие героя'].includes(name)
      ? page.getByRole('combobox', { name, exact: true })
      : page.getByLabel(name, { exact: true })
  const tap = async (...names: string[]) => {
    for (const name of names) await button(name).click()
  }
  const defects: string[] = []
  page.on('pageerror', (error) => defects.push(error.message))
  page.on('console', (m) => {
    if (/same key|invalid operation|Shader Error/i.test(m.text())) defects.push(m.text())
  })
  await page.setViewportSize({ width: 1366, height: 768 })
  await enterSchool(page, teacher, password)
  await tap('Ещё', 'Конструктор', 'На старт!')
  await expect(label('Мир').locator('option')).toHaveCount(12)
  await expect(label('Герой').locator('option')).toHaveCount(11)
  await label('Мир').selectOption('calm')
  await label('Герой').selectOption('ponya')
  await label('Действие героя').selectOption('point_right')
  await label('Реплика героя').fill('Посмотри, как плывёт кораблик')
  const pick = label('Учебный предмет')
  await expect(pick.locator('option')).toHaveCount(71)
  await pick.selectOption('ship')
  const map = page.locator('.set-map')
  await map.click({ position: { x: 65, y: 62 } })
  const x = Number(await label('По горизонтали').inputValue())
  await map.press('ArrowRight')
  await expect(label('По горизонтали')).toHaveValue(String(x + 1))
  await tap('Отменить изменение')
  await expect(label('По горизонтали')).toHaveValue(String(x))
  await tap('Повторить изменение', 'Сохранить урок')
  await expect(page.getByText('Урок сохранён.', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/pilot-builder.png', fullPage: true })
  await tap('Предпросмотр')
  const stage = page.locator('.script-stage')
  await expect(stage.locator('[data-world=calm][data-guide=ponya]')).toHaveAttribute(
    'data-live',
    'true',
    { timeout: 20000 },
  )
  await tap('3', '1', '2', '3')
  await expect(stage).toHaveCount(1)
  await expect(page.locator('.custom-lesson canvas')).toHaveCount(1)
  await page.screenshot({ path: 'test-results/pilot-preview.png' })
  await tap('Закрыть просмотр', 'Выбрать урок')
  await page.locator('.assign-class summary').click()
  await tap('Подтвердить назначение всему классу')
  await expect(page.locator('.lesson-plan [role=status]')).toContainText('назначено классу')
  await tap('Выйти')
  await enterSchool(page, parent, password)
  await page.getByText('Начать дома').click()
  await expect(page.getByText('Посмотри, как плывёт кораблик', { exact: true })).toBeVisible()
  await tap('1', '2', '3', 'Дальше', '2')
  await context.setOffline(true)
  await tap('Завершить')
  await expect(page.getByText(/Результат ожидает входа/)).toBeVisible()
  const pending = () =>
    page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('mm:pending:v1:')))
  expect(await pending()).toEqual([
    [expect.stringMatching(/^mm:pending:v1:[a-f0-9]{16}$/), expect.stringMatching(/^\[\d+\]$/)],
  ])
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Вход в школу' })).toBeVisible()
  const records = await page.evaluate(async () =>
    Promise.all(
      (await caches.keys()).map(async (key) =>
        (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname),
      ),
    ),
  )
  expect(records.flat().some((url) => url.startsWith('/api/'))).toBe(false)
  await context.setOffline(false)
  await label('Логин').fill(login)
  await label('Пароль').fill(password)
  await tap('Войти')
  await expect(page.getByText('Все задания выполнены')).toBeVisible()
  await expect.poll(pending).toEqual([])
  await expect(page.locator('article').filter({ hasText: 'после восстановления связи' })).toHaveCount(1)
  await page.reload()
  await expect(page.locator('article').filter({ hasText: 'после восстановления связи' })).toHaveCount(1)
  expect(defects).toEqual([])
})

test('Сервер выдаёт сборку и служебные проверки отдельно от школьного API', async ({ request }) => {
  for (const route of ['/healthz', '/readyz']) expect((await request.get(route)).status()).toBe(200)
  const shell = await request.get('/school')
  expect(shell.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(shell.headers()['cache-control']).toBe('no-store')
  expect((await request.get('/metrics')).status()).toBe(404)
  expect((await request.get('/apps/api/school.ts')).status()).toBe(404)
  expect(
    (
      await request.post('/api/login', { headers: { origin: 'https://other.invalid' }, data: {} })
    ).status(),
  ).toBe(403)
})

test('Школьный ярлык запускается без сети и открывает тренировку без входа', async ({
  page,
  context,
}) => {
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.start_url).toBe('/school')
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  const launch = await context.newPage()
  await launch.goto(manifest.start_url)
  await expect(launch.getByRole('heading', { name: 'Вход в школу' })).toBeVisible()
  await launch.getByRole('button', { name: 'Заниматься без входа' }).click()
  await launch.getByRole('button', { name: 'Остров приключений' }).click()
  await launch.getByRole('button', { name: 'Весёлая ферма' }).click()
  await launch.getByRole('button', { name: 'Поможем Тоше собрать урожай' }).click()
  await expect(launch.locator('.farm-world')).toHaveAttribute('data-live', 'true', { timeout: 20000 })
  await expect(launch).toHaveURL(/school#practice$/)
})
