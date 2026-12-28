// Standalone review of the real blank-school bootstrap. Uses a fresh disposable
// PostgreSQL data directory, never .local/postgres-admin.url from the project.
import { randomBytes, randomUUID } from 'node:crypto'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  unlinkSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import { join, resolve, dirname, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { chromium, expect } from '@playwright/test'
import { Pool } from 'pg'
import assert from 'node:assert/strict'
import { schoolApi } from '../apps/api/school.ts'
import { createSchoolHost } from '../apps/api/static.mjs'
import { runtime, transaction } from '../packages/database/connect.ts'
import { admin as desk } from '../apps/api/admin.ts'
import { roster } from '../apps/api/roster.ts'

const dist = resolve(process.env.MM_DIST || 'apps/web/dist')
const root = realpathSync(resolve(process.env.MM_ACCEPT_ROOT || tmpdir()))
const working = mkdtempSync(join(root, 'accept11-'))
const pg = join(working, 'cluster')
const password = join(working, 'init-password')
const login = randomBytes(28).toString('hex')
writeFileSync(password, login, { flag: 'wx', mode: 0o600 })
const bind = createServer()
await new Promise((r) => bind.listen(0, '127.0.0.1', r))
const port = bind.address().port
await new Promise((r) => bind.close(r))
const admin = new URL('postgresql://postgres@127.0.0.1:' + port + '/postgres')
admin.password = login
const bin = resolve(process.env.MM_PG_BIN || '')
function run(name, ...args) {
  const file = process.env.MM_PG_BIN
    ? join(bin, name + (process.platform === 'win32' ? '.exe' : ''))
    : name
  execFileSync(file, args, { windowsHide: true, cwd: working, timeout: 90000, stdio: 'ignore' })
}
for (const name of ['MM_TEST_DIR', 'MM_DATABASE_URL', 'MM_ORIGIN', 'MM_SCHOOL_ID'])
  delete process.env[name]
process.env.MM_ADMIN_URL = admin.href
process.env.MM_SEED = 'blank'
const before = process.cwd()
cpSync('packages/database', join(working, 'packages/database'), { recursive: true })
process.chdir(working)
run(
  'initdb',
  '-D',
  pg,
  '-E',
  'UTF8',
  '--locale=C',
  '-A',
  'scram-sha-256',
  '-U',
  'postgres',
  '--pwfile=' + password,
)
unlinkSync(password)
run(
  'pg_ctl',
  'start',
  '-w',
  '-D',
  pg,
  '-o',
  '-p ' + port + ' -h 127.0.0.1',
  '-l',
  join(working, 'postgres.log'),
)
let db, pool, host, browser, step
const mark = (s) => {
  step = s
  console.log(step)
}
try {
  mark('Новая школа без данных')
  const { manage } = await import('../packages/database/manage.ts')
  await manage('setup')
  const once = readFileSync('.local/teacher-invitation.json', 'utf8')
  await manage('setup')
  assert(readFileSync('.local/teacher-invitation.json', 'utf8') === once)
  const invite = JSON.parse(once)
  assert.equal(invite.login, 'teacher')
  db = new Pool({ connectionString: admin.href })
  const counts = (
    await db.query(`SELECT (SELECT count(*)::int FROM moy_mir.pupils) pupils,
    (SELECT count(*)::int FROM moy_mir.classes) classes,
    (SELECT count(*)::int FROM moy_mir.schools) schools,
    (SELECT count(*)::int FROM moy_mir.accounts WHERE role IN ('director','parent')) others`)
  ).rows[0]
  assert.deepEqual(counts, { pupils: 0, classes: 0, schools: 1, others: 0 })
  pool = runtime()
  host = createSchoolHost(pool, schoolApi(pool), dist)
  await new Promise((r) => host.listen(0, '127.0.0.1', r))
  const origin = 'http://127.0.0.1:' + host.address().port
  const url = origin + '/school'
  browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  const open = async (width, height) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true })
    const p = await context.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.name))
    p.on('response', (r) => {
      if (r.status() >= 500) errors.push(r.status() + ' ' + new URL(r.url()).pathname)
    })
    return p
  }
  const layout = async (p, name) => {
    await p.evaluate(() => document.fonts.ready)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
    if (process.env.MM_ACCEPT_SHOTS) {
      const shots = resolve(process.env.MM_ACCEPT_SHOTS)
      mkdirSync(shots, { recursive: true })
      await p.screenshot({
        path: join(shots, name + '.png'),
        mask: [
          p.locator(
            '[data-credential],input[type=password],option, .roster-list small,.roster-ticket, .roster-signin',
          ),
        ],
      })
    }
  }
  const btn = (p, name) => p.getByRole('button', { name, exact: true })
  const label = (p, name) => p.getByLabel(name, { exact: true })
  const tap = async (p, ...names) => {
    for (const name of names) await btn(p, name).tap()
  }
  const choose = async (p, secret) => {
    await label(p, 'Новый пароль').fill(secret)
    await label(p, 'Повторите пароль').fill(secret)
  }
  const teacher = await open(1280, 800)
  await teacher.goto(url + '#teacher=' + invite.code)
  await expect(teacher.getByRole('heading', { name: 'Начать работу учителю' })).toBeVisible()
  assert(teacher.url() === url)
  const tp = randomUUID()
  await layout(teacher, 'teacher-start')
  await choose(teacher, tp)
  await tap(teacher, 'Перейти к классу')
  await expect(label(teacher, 'Имя ребёнка')).toBeEditable()
  await expect(label(teacher, 'Класс')).toHaveValue('1 А')
  await layout(teacher, 'new-class')
  mark('Выдача доступа в первый класс')
  await label(teacher, 'Имя ребёнка').fill('Рита')
  await tap(teacher, 'Добавить ученика')
  const parentLogin = await teacher.locator('[data-credential="login"]').innerText()
  const password = await teacher.locator('[data-credential="password"]').innerText()
  await tap(teacher, 'Закрыть', 'В кабинет')
  await expect(teacher.locator('.one-pupil')).toContainText('Рита')
  await layout(teacher, 'teacher')
  await tap(teacher, 'Назначить на дом')
  await expect(btn(teacher, 'Изменить задание')).toBeVisible()
  await tap(teacher, 'Ещё', 'Индивидуальный маршрут')
  await teacher.locator('[name=title]').fill('Узнать фрукт')
  await teacher.locator('[name=steps]').fill('Показать яблоко\nНайти пару')
  await tap(teacher, 'Добавить цель')
  await teacher.locator('[name=completed]').selectOption('1')
  await teacher.locator('[name=body]').fill('Распознано яблоко')
  await teacher.locator('[name=recommendation]').fill('Сравните два яблока')
  await tap(teacher, 'Сохранить оценку')
  await expect(teacher.getByText('Распознано яблоко')).toBeVisible()
  mark('Первый вход семьи в отдельной мобильной сессии')
  const home = await open(360, 800)
  await home.goto(url)
  await label(home, 'Логин').fill(parentLogin)
  await label(home, 'Пароль').fill(password)
  await tap(home, 'Войти')
  await expect(home.getByRole('heading', { name: 'Придумайте свой пароль' })).toBeVisible()
  assert.equal((await home.request.get(origin + '/api/session')).status(), 401)
  const hp = randomUUID()
  await choose(home, hp)
  await tap(home, 'Сохранить и войти')
  await expect(home.locator('.one-pupil')).toContainText('Рита')
  await expect(btn(home, 'Мой класс')).toHaveCount(0)
  for (const p of [home, teacher]) {
    const session = await (await p.request.get(origin + '/api/session')).json()
    const headers = { 'X-Context': session.context, 'X-School': '1' }
    assert.equal(
      (await p.request.get(origin + '/api/roster', { headers })).status(),
      p === home ? 403 : 200,
    )
    assert.equal((await p.request.get(origin + '/api/admin', { headers })).status(), 403)
  }
  await layout(home, 'family')
  await tap(home, 'Ещё', 'Индивидуальный маршрут')
  await expect(home.getByText('Сравните два яблока')).toBeVisible()
  await label(home, 'Наблюдение дома').fill('Нашли пару')
  await tap(home, 'Добавить наблюдение')
  await expect(home.getByText('Нашли пару')).toBeVisible()
  await tap(home, 'Дневник')
  const other = await home.context().newPage()
  await other.goto(url)
  await expect(other.locator('.one-pupil')).toContainText('Рита')
  await tap(other, 'Ещё', 'Индивидуальный маршрут')
  await expect(other.getByText('Нашли пару')).toBeVisible()
  await home.bringToFront()
  const start = async () => {
    await home.getByText('Начать дома').tap()
    await home.locator('.farm-world[data-live=true]').waitFor()
    assert.equal((await home.request.get(origin + '/api/session')).status(), 401)
  }
  const finish = () =>
    tap(
      home,
      'Дальше',
      'Красное яблоко',
      'Дальше',
      'Яблоко 2',
      'Яблоко 3',
      'Яблоко 1',
      'Дальше',
      'Груша 3',
      'Груша 1',
      'Дальше',
      'Морковь',
      'Дальше',
      'Завершить',
    )
  mark('ACC20-01 · Соседняя вкладка закрывает доступ к дневнику при запуске урока')
  await start()
  await layout(home, 'farm')
  await expect(other.getByText('Нашли пару')).toHaveCount(0)
  await expect(other.locator('.one-pupil')).toHaveCount(0)
  await other.close()
  await finish()
  await label(home, 'Пароль взрослого').fill(hp)
  await tap(home, 'Вернуться в дневник')
  await expect(home.getByText('Занятие дома · выполнено')).toBeVisible()
  await teacher.reload()
  await expect(teacher.getByText('Занятие дома · выполнено')).toBeVisible()
  await tap(teacher, 'Ещё', 'Индивидуальный маршрут')
  await expect(teacher.getByText('Нашли пару')).toBeVisible()
  mark('ACC20-04 · Перевыпуск пароля, пока ребёнок на занятии')
  await tap(teacher, 'Дневник', 'Назначить на дом')
  await expect(btn(teacher, 'Изменить задание')).toBeVisible()
  await home.reload()
  await start()
  await tap(teacher, 'Мой класс')
  await teacher.locator('.roster-list summary').filter({ hasText: 'Рита' }).tap()
  await tap(teacher, 'Выдать новый пароль', 'Подтвердить выдачу')
  const renewal = await teacher.locator('[data-credential="password"]').innerText()
  await tap(teacher, 'Закрыть', 'В кабинет')
  await finish()
  await label(home, 'Пароль взрослого').fill(renewal)
  const responsePromise = home.waitForResponse((r) => r.url() === origin + '/api/login')
  await tap(home, 'Вернуться в дневник')
  assert.equal((await responsePromise).status(), 428)
  await expect(home.getByRole('heading', { name: 'Придумайте свой пароль' })).toBeVisible()
  assert.equal((await home.request.get(origin + '/api/session')).status(), 401)
  await choose(home, randomUUID())
  await tap(home, 'Сохранить и войти')
  await expect(home.getByText('Занятие дома · выполнено')).toHaveCount(2)
  await teacher.reload()
  await expect(teacher.getByText('Занятие дома · выполнено')).toHaveCount(2)
  const rows = await db.query(
    "SELECT school,child,kind FROM moy_mir.entries WHERE kind IN ('task','result') ORDER BY id",
  )
  const pair = [
    { school: 1, child: 0, kind: 'task' },
    { school: 1, child: 0, kind: 'result' },
  ]
  assert.deepEqual(rows.rows, [...pair, ...pair])
  const audit = JSON.stringify((await db.query('SELECT * FROM moy_mir.audit')).rows)
  assert(!audit.includes(password) && !audit.includes(renewal))
  assert.deepEqual(errors, [])
  mark('ACC20-02 · Сохранность записей старших классов в обновлённой школе')
  // The owner inserts synthetic historical rows unavailable through the UI.
  // The normal application role then performs the actual access and roster changes.
  const director = (
    await db.query(
      "INSERT INTO moy_mir.accounts(login,school,role) VALUES ('test.director',1,'director') RETURNING id,school,role",
    )
  ).rows[0]
  const staff = (await db.query("SELECT id,school,role FROM moy_mir.accounts WHERE login='teacher'"))
    .rows[0]
  await db.query("INSERT INTO moy_mir.classes(school,name) VALUES(1,'2 В')")
  await db.query(
    "INSERT INTO moy_mir.pupils(school,child,name,class_id) SELECT 1,1,'Вера',id FROM moy_mir.classes WHERE name='2 В'",
  )
  await db.query('INSERT INTO moy_mir.membership(account,school,child) VALUES($1,1,1)', [staff.id])
  await transaction(pool, async (c) => {
    const state = await desk(c, director)
    const item = state.value.accounts.find((a) => a.login === 'teacher')
    assert.deepEqual(item.children, [0])
    assert.deepEqual(
      state.value.pupils.map((p) => p.child),
      [0],
    )
    const change = await desk(c, director, {
      op: 'account',
      id: item.id,
      active: true,
      children: item.children,
    })
    assert.equal(change.status, 200)
  })
  const saved = await db.query(
    'SELECT active FROM moy_mir.membership WHERE account=$1 AND school=1 AND child=1',
    [staff.id],
  )
  assert.equal(saved.rows[0].active, true)
  mark('ACC20-03 · Старое название первого класса')
  await db.query("UPDATE moy_mir.classes SET name='1А' WHERE name='1 А'")
  const response = await transaction(pool, (c) =>
    roster(c, staff, { op: 'add', className: '1 А', name: 'Андрей', requestId: randomUUID() }),
  )
  assert.equal(response.status, 200)
  assert.equal(response.value.classes.length, 1)
  assert.deepEqual(response.value.pupils.map((p) => p.name).sort(), ['Андрей', 'Рита'])
  assert(response.value.pupils.every((p) => p.classId === response.value.classes[0].id))
  mark('OK')
} catch (error) {
  // Never print test passwords, page DOM, database connection strings or invitations.
  console.error(
    'Остановка проверки',
    step,
    error.name,
    error.stack?.split('\n').find((s) => s.includes('accept11.mjs')),
  )
  process.exitCode = 1
} finally {
  await browser?.close()
  if (host) await new Promise((r) => host.close(r))
  await pool?.end()
  await db?.end()
  run('pg_ctl', 'stop', '-D', pg, '-w', '-m', 'fast')
  process.chdir(before)
  if (dirname(realpathSync(working)) === root && /^accept11-[\w-]{6}$/.test(basename(working)))
    rmSync(working, { recursive: true, maxRetries: 5 })
}
