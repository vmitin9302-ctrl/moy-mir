import { TOTP } from 'otpauth'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { schoolApi } from '../../apps/api/school.ts'
import { runtime, transaction, localDir } from '../../packages/database/connect.ts'

process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
const { manage } = await import('../../packages/database/manage.ts')
test('PostgreSQL: два учреждения, ограничение профилей и жизненный цикл сессий', async (t) => {
  await manage('setup')
  await manage('setup')
  const users = JSON.parse(readFileSync(join(localDir(), 'invitations.json'), 'utf8'))
  const pool = runtime()
  const handle = schoolApi(pool)
  const server = createServer((req, res) => handle(req, res, () => res.writeHead(404).end()))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    server.close()
    await pool.end()
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  async function request(path, headers = {}, body) {
    return fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  }
  const pw = randomUUID()
  async function activate(code) {
    const response = await request('activate', {}, { code, password: pw })
    assert.equal(response.status, 200)
    const { context } = await response.json()
    return { 'X-Context': context, Cookie: response.headers.get('set-cookie').split(';')[0] }
  }
  const journal = (user, body) => request('journal', user, body)
  const teacher = await activate(users[0].code)
  const parent = await activate(users[1].code)
  const second = await activate(users[4].code)
  const specialist = await activate(users[3].code)
  const task = { child: 0, kind: 'task', body: 'Ферма' }
  await t.test('отклоняет повторное приглашение, чужой контекст и подмену роли', async () => {
    assert.equal((await request('activate', {}, { code: users[0].code, password: pw })).status, 400)
    assert.equal((await journal({})).status, 401)
    assert.equal((await journal({ ...teacher, 'X-Context': parent['X-Context'] })).status, 403)
    assert.equal((await journal(teacher, { ...task, school: 'Рябина' })).status, 403)
    assert.equal((await journal(parent, { ...task, role: 'teacher' })).status, 403)
    assert.equal((await journal(parent, task)).status, 403)
    assert.equal((await journal(parent, { ...task, kind: 'reply', child: 1 })).status, 403)
    assert.equal((await journal({ ...teacher, origin: 'http://invalid.test' }, task)).status, 403)
  })
  await t.test('сериализация назначения, доступ по ребёнку и школе', async () => {
    const create = await Promise.all([journal(teacher, task), journal(teacher, task)])
    assert.deepEqual(create.map((x) => x.status).sort(), [200, 409])
    assert.equal((await journal(teacher, { ...task, child: 1 })).status, 200)
    assert.equal((await journal(specialist, { ...task, kind: 'tip' })).status, 200)
    assert.equal((await (await journal(parent)).json()).length, 2)
    assert.deepEqual(await (await journal(second)).json(), [])
  })
  await t.test(
    'RLS ограничивает выборку даже без фильтра SQL, контекст не остаётся в пуле',
    async () => {
      const read = async (login) =>
        transaction(pool, async (c) => {
          await c.query(
            "SELECT set_config('mm.account',(SELECT id::text FROM accounts WHERE login=$1),true)",
            [login],
          )
          return (await c.query('SELECT * FROM entries')).rowCount
        })
      assert.equal(await read(users[0].login), 3)
      assert.equal(await read(users[1].login), 2)
      assert.equal(await read(users[4].login), 0)
      assert.equal((await pool.query('SELECT * FROM entries')).rowCount, 0)
      await assert.rejects(
        pool.query("INSERT INTO entries(school,child,author,kind,body) VALUES(1,0,1,'note','Проверка')"),
        { code: '42501' },
      )
    },
  )
  await t.test('результат записывается один раз только по своему заданию', async () => {
    const list = await (await journal(teacher)).json()
    const result = {
      ...task,
      kind: 'result',
      assignment: list.find((e) => e.kind === 'task' && e.child === 0).id,
    }
    assert.equal(
      (await journal(parent, { ...result, assignment: list.find((e) => e.child === 1).id })).status,
      409,
    )
    assert.equal((await journal(parent, result)).status, 200)
    assert.equal((await journal(teacher, task)).status, 200)
    assert.equal((await journal(parent, result)).status, 200)
    const after = await (await journal(parent)).json()
    assert.equal(after[0].kind, 'task')
    assert.equal(after.filter((e) => e.kind === 'result').length, 1)
  })
  await t.test('перевыпуск приглашения отзывает пароль и сессию, код одноразовый', async () => {
    await manage('invite', users[1].login)
    assert.equal((await journal(parent)).status, 401)
    assert.equal((await request('login', {}, { login: users[1].login, password: pw })).status, 401)
    const { code } = JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8'))
    const restored = await activate(code)
    assert.equal((await journal(restored)).status, 200)
    assert.equal((await request('activate', {}, { code, password: pw })).status, 400)
    assert.equal((await request('logout', restored, {})).status, 200)
    assert.equal((await journal(restored)).status, 401)
  })
  await t.test('истёкшая сессия отклоняется', async () => {
    await pool.query(
      "INSERT INTO sessions(digest,account,expires) VALUES(encode(sha256(convert_to($1,'UTF8')),'hex'),1,now()-interval '1 hour')",
      ['a'.repeat(43)],
    )
    assert.equal((await request('session', { Cookie: 'mm_school=' + 'a'.repeat(43) })).status, 401)
  })

  await t.test('создание ограниченного профиля, отключение и повторная активация', async () => {
    await manage('create', 'new.teacher', 'Рябина', 'teacher', '1')
    const file = join(localDir(), 'reset.json')
    const uid = await activate(JSON.parse(readFileSync(file, 'utf8')).code)
    assert.equal((await journal(uid, task)).status, 403)
    assert.equal((await journal(uid, { ...task, child: 1 })).status, 200)
    await manage('disable', 'new.teacher')
    assert.equal((await journal(uid)).status, 401)
    await manage('enable', 'new.teacher')
    const active = await activate(JSON.parse(readFileSync(file, 'utf8')).code)
    assert.equal((await (await journal(active)).json()).length, 1)
  })

  await t.test('служебная переписка и история недоступны семье', async () => {
    const msg = {
      kind: 'note',
      child: 0,
      body: 'Внутренняя запись',
      category: 'communication',
      visibility: 'staff',
    }
    const [entry] = await (await journal(teacher, msg)).json()
    assert.equal(entry.visibility, 'staff')
    const [edited] = await (
      await journal(teacher, { ...msg, body: 'Поправка', editId: entry.id })
    ).json()
    assert.equal(edited.history[0].body, msg.body)
    assert.equal((await journal(specialist, { ...msg, kind: 'tip', editId: entry.id })).status, 403)
    const answer = { kind: 'reply', child: 0, replyTo: entry.id, body: 'Повторим' }
    assert.equal((await journal(specialist, answer)).status, 200)
    const family = await request('login', {}, { login: users[1].login, password: pw })
    const h = {
      'X-Context': (await family.json()).context,
      Cookie: family.headers.get('set-cookie').split(';')[0],
    }
    assert.equal((await journal(h, answer)).status, 403)
    assert.equal(
      (await (await journal(h)).json()).some((x) => x.id === entry.id || x.replyTo === entry.id),
      false,
    )
    await transaction(pool, async (c) => {
      await c.query("SELECT set_config('mm.account','2',true)")
      assert.equal(
        (await c.query('SELECT * FROM diary_versions WHERE entry=$1', [entry.id])).rowCount,
        0,
      )
    })
  })
  await t.test('подключение второго фактора после первого входа отзывает старую сессию', async () => {
    const first = await request('login', {}, { login: users[3].login, password: pw, enroll: true })
    assert.equal(first.status, 202)
    const { ticket, secret } = await first.json()
    const otp = new TOTP({ secret }).generate()
    assert.equal((await request('mfa', {}, { ticket, otp })).status, 200)
    assert.equal((await journal(specialist)).status, 401)
    assert.equal((await request('login', {}, { login: users[3].login, password: pw })).status, 202)
  })
  const privileged = JSON.parse(readFileSync(join(localDir(), 'admin-invitations.json'), 'utf8'))
  async function enroll(account) {
    const start = await request('activate', {}, { code: account.code, password: pw })
    assert.equal(start.status, 202)
    assert.equal(start.headers.has('set-cookie'), false)
    const { ticket, secret } = await start.json()
    const otp = new TOTP({ secret }).generate()
    assert.equal((await request('mfa', {}, { ticket, otp: 'invalid' })).status, 401)
    const r = await request('mfa', {}, { ticket, otp })
    assert.equal(r.status, 200)
    const session = await r.json()
    assert.equal(session.mfa, true)
    assert.equal(session.profile.pupils.length, 0)
    const h = { 'X-Context': session.context, Cookie: r.headers.get('set-cookie').split(';')[0] }
    assert.equal((await journal(h)).status, 403)
    return { h, secret, otp }
  }
  await t.test('обязательный второй фактор, одноразовость кода и полномочия директора', async () => {
    const root = await enroll(privileged[0])
    const director = await enroll(privileged[1])
    const start = await request('login', {}, { login: privileged[0].login, password: pw })
    assert.equal(start.status, 202)
    const next = await start.json()
    assert.equal(next.secret, undefined)
    assert.equal((await request('mfa', {}, { ticket: next.ticket, otp: root.otp })).status, 401)
    const nextOtp = new TOTP({ secret: root.secret }).generate({ timestamp: Date.now() + 30000 })
    assert.equal((await request('mfa', {}, { ticket: next.ticket, otp: nextOtp })).status, 200)
    assert.equal((await request('admin', teacher)).status, 403)
    const state = await (await request('admin', root.h)).json()
    assert.deepEqual(state.pupils, [])
    assert(state.events.some((e) => e.kind === 'activation'))
    assert(state.events.every((e) => Object.keys(e).sort().join(',') === 'kind,occurred'))
    assert.equal((await (await request('admin', director.h)).json()).events, undefined)
    assert.equal((await request('admin', director.h, { op: 'school', name: 'Тест' })).status, 403)
    assert.equal(
      (await request('admin', director.h, { op: 'class', id: 2, name: 'Не свой' })).status,
      403,
    )
    assert.equal((await request('admin', director.h, { op: 'class', name: '1 В' })).status, 200)
    assert.equal(
      (await request('admin', director.h, { op: 'pupil', child: 0, classId: 2, name: 'Не свой' }))
        .status,
      403,
    )
    const updated = await request('admin', director.h, {
      op: 'pupil',
      child: 0,
      classId: 1,
      name: 'Аня',
      archived: true,
    })
    assert.equal(updated.status, 200)
    assert.equal(
      (await (await journal(teacher)).json()).some((e) => e.child === 0),
      false,
    )
    assert.equal((await journal(teacher, task)).status, 403)
    assert.equal(
      (
        await request('admin', director.h, {
          op: 'pupil',
          child: 0,
          classId: 1,
          name: 'Аня',
          archived: false,
        })
      ).status,
      200,
    )
    assert.equal(
      (await (await journal(teacher)).json()).some((e) => e.child === 0),
      true,
    )
  })
})
