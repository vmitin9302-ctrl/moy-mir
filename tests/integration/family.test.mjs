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
test('PostgreSQL: семья, маршруты, файлы и специалисты', async (t) => {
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
  const teacher = await activate(users[4].code)
  const home = await activate(users[2].code)
  const foreign = { ...home, 'X-School': '2' }
  const link = { code: users[6].code }
  assert.equal((await journal(foreign)).status, 403)
  assert.equal((await request('family', teacher, link)).status, 404)
  assert.equal((await request('family', home, { code: users[7].code })).status, 404)
  const claim = await Promise.all([request('family', home, link), request('family', home, link)])
  assert.deepEqual(claim.map((x) => x.status).sort(), [404, 404])
  const remote = await activate(link.code)
  assert.equal((await request('activate', {}, { ...link, password: pw })).status, 400)
  const session = await (await request('session', home)).json()
  assert.equal(session.profile.schoolId, 1)
  assert(!('family' in session))
  assert.equal((await journal(foreign)).status, 403)
  assert.equal((await (await request('session', remote)).json()).profile.schoolId, 2)
  const timetable = (h, data) => request('schedule', h, data)
  await t.test('расписание защищено от пересечений у ребёнка и ведущего', async () => {
    await manage('create', 'second.staff', 'Рябина', 'speech', '1')
    const staff = await activate(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
    const lesson = {
      kind: 'create',
      child: 1,
      title: 'Осенний сад',
      room: '12',
      date: '2020-10-01',
      start: '10:00',
      minutes: 30,
    }
    for (const bad of [
      { minutes: 0 },
      { start: '23:59' },
      { date: '2020-02-30' },
      { title: ' ' },
      { mark: 'present' },
      { role: 'teacher' },
    ])
      assert.equal((await timetable(teacher, { ...lesson, ...bad })).status, 400)
    assert.equal((await timetable(remote, lesson)).status, 403)
    assert.equal((await timetable(staff, { ...lesson, child: 0 })).status, 403)
    const simultaneous = await Promise.all([timetable(teacher, lesson), timetable(staff, lesson)])
    assert.deepEqual(simultaneous.map((r) => r.status).sort(), [200, 409])
    const [owner, other] = simultaneous[0].ok ? [teacher, staff] : [staff, teacher]
    const [first] = await (await timetable(owner)).json()
    const target = { id: first.id, child: 1, version: 1 }
    assert.equal(first.mine, true)
    assert.equal((await timetable(other, { ...target, kind: 'cancel' })).status, 403)
    assert.equal((await timetable(teacher, { ...lesson, child: 0, start: '11:00' })).status, 200)
    assert.equal((await timetable(teacher, { ...lesson, start: '11:15' })).status, 409)
    assert.equal((await timetable(owner, { ...lesson, start: '10:30' })).status, 200)
    assert.equal(
      (await timetable(owner, { ...lesson, ...target, kind: 'edit', start: '10:15' })).status,
      409,
    )
    assert.equal(
      (await timetable(owner, { ...lesson, ...target, kind: 'edit', start: '09:30' })).status,
      200,
    )
    const mark = { ...target, kind: 'attendance', mark: 'present' }
    assert.equal((await timetable(owner, mark)).status, 409)
    mark.version = 2
    assert.equal((await timetable(remote, mark)).status, 403)
    assert.equal((await timetable(other, mark)).status, 403)
    assert.equal((await timetable(owner, { ...mark, mark: 'unknown' })).status, 400)
    assert.equal((await timetable(owner, mark)).status, 200)
    const fromHome = await (await timetable(remote)).json()
    assert.equal(fromHome.length, 2)
    assert.equal(fromHome[0].mine, false)
    assert.equal(fromHome[0].mark, 'present')
    assert.deepEqual(await (await timetable(home)).json(), [])
    assert.equal((await timetable(owner, { ...target, version: 3, kind: 'cancel' })).status, 409)
    assert.equal((await timetable(owner, { ...mark, version: 3, mark: null })).status, 200)
    assert.equal((await timetable(owner, { ...target, version: 4, kind: 'cancel' })).status, 200)
    assert.equal((await timetable(owner, { ...mark, version: 5 })).status, 409)
    assert.equal((await timetable(other, { ...lesson, start: '09:30' })).status, 200)
    const future = (await (await timetable(owner, { ...lesson, date: '2099-12-31' })).json()).at(-1)
    assert.equal((await timetable(owner, { ...mark, id: future.id, version: 1 })).status, 409)
    assert.equal((await pool.query('SELECT * FROM scheduled_lessons')).rowCount, 0)
    await transaction(pool, async (c) => {
      await c.query(
        "SELECT set_config('mm.account',(SELECT id::text FROM accounts WHERE login=$1),true)",
        [users[6].login],
      )
      assert.equal((await c.query("UPDATE scheduled_lessons SET mark='late'")).rowCount, 0)
    })
  })
  await t.test('групповые серии, журнал, изоляция и откат при конфликте', async () => {
    const fields = {
      child: 0,
      title: 'Весенний сад',
      subject: 'Чтение',
      room: '1',
      date: '2021-02-22',
      start: '10:00',
      minutes: 45,
    }
    const batch = { ...fields, kind: 'create', children: [0, 1], count: 3, interval: 2 }
    const rows = async (h = teacher) =>
      (await (await timetable(h)).json()).filter((r) => r.subject === fields.subject)
    const send = async (h, action, status = 200) =>
      assert.equal((await timetable(h, action)).status, status)
    for (const invalid of [
      { children: [] },
      { children: [0, 0] },
      { children: [1] },
      { count: 17 },
      { interval: 0 },
      { date: '2099-12-30' },
    ])
      await send(teacher, { ...batch, ...invalid }, 400)
    await send(teacher, { ...batch, children: [0, 2] }, 403)
    const expert = await activate(users[7].code)
    await send(expert, batch, 403)
    const previous = (await pool.query('SELECT class_id FROM pupils WHERE school=2 AND child=1')).rows[0]
      .class_id
    const otherClass = (
      await pool.query("INSERT INTO classes(school,name) VALUES(2,'1 Б') RETURNING id")
    ).rows[0].id
    await pool.query('UPDATE pupils SET class_id=$1 WHERE school=2 AND child=1', [otherClass])
    await send(teacher, batch, 403)
    await pool.query('UPDATE pupils SET class_id=$1 WHERE school=2 AND child=1', [previous])
    await send(teacher, batch)
    const group = await rows()
    assert.equal(group.length, 6)
    assert.equal(new Set(group.map((r) => r.series)).size, 1)
    assert.equal(new Set(group.map((r) => r.occurrence)).size, 3)
    assert.deepEqual(
      (await rows(remote)).map((r) => r.date),
      ['2021-02-22', '2021-03-08', '2021-03-22'],
    )
    assert.deepEqual((await rows(expert))[0].participants, [0])
    assert.equal((await rows(remote))[0].participants, undefined)
    assert.deepEqual(await rows(home), [])
    await send(expert, { ...fields, kind: 'create', date: '2021-02-15', count: 2 }, 409)
    assert.equal((await rows()).length, 6)
    const target = (r) => ({ id: r.id, child: r.child, version: r.version })
    const first = group.find((r) => r.child === 0)
    const second = group.find((r) => r.child === 1)
    const grade = { ...target(first), kind: 'grade', grade: '5', feedback: 'Самостоятельно' }
    await send(teacher, { ...grade, grade: '6' }, 400)
    await send(expert, grade, 403)
    await send(remote, { ...grade, ...target(second) }, 403)
    await send(teacher, grade)
    await send(teacher, grade, 409)
    await send(teacher, { ...target(first), version: 2, kind: 'attendance', mark: 'absent' }, 409)
    await send(teacher, { ...target(second), kind: 'cancel' }, 409)
    await send(teacher, {
      ...grade,
      ...target(second),
      grade: 'support',
      feedback: 'С опорой на картинку',
    })
    const family = await rows(remote)
    assert.equal(family[0].grade, 'support')
    assert.equal(JSON.stringify(family).includes(grade.feedback), false)
    const third = group.find((r) => r.position === 3 && r.child === 0)
    await pool.query('UPDATE pupils SET archived=true WHERE school=2 AND child=1')
    await send(teacher, { ...target(third), kind: 'cancel' }, 403)
    assert.deepEqual(await rows(remote), [])
    await pool.query('UPDATE pupils SET archived=false WHERE school=2 AND child=1')
    assert.equal(
      (await rows()).some((r) => r.cancelled),
      false,
    )
    await send(teacher, { ...grade, ...target(third), grade: null, feedback: 'Нужна подсказка' })
    await send(teacher, { ...target(third), version: 2, kind: 'grade', grade: null, feedback: '' })
    const revisions = await request('history', teacher, { id: third.id })
    assert.equal(revisions.status, 200)
    const changes = await revisions.json()
    assert.equal(changes.length, 2)
    assert.equal(changes[0].previous.feedback, 'Нужна подсказка')
    assert.equal(changes[0].result.feedback, '')
    assert.equal((await request('history', remote, { id: second.id })).status, 403)
    assert.equal((await request('history', expert, { id: second.id })).status, 404)
    assert.equal((await pool.query('SELECT * FROM classbook_history')).rowCount, 0)
    const later = group.find((r) => r.position === 2 && r.child === 1)
    await send(teacher, {
      ...fields,
      ...target(later),
      kind: 'edit',
      following: true,
      date: '2021-03-22',
    })
    const moved = (await rows()).filter((r) => r.position >= 2)
    assert.deepEqual(
      moved.map((r) => r.date),
      ['2021-03-22', '2021-03-22', '2021-04-05', '2021-04-05'],
    )
    await send(teacher, { ...target(moved[0]), kind: 'cancel', following: true })
    assert.equal((await rows()).filter((r) => r.cancelled).length, 4)
  })
  const material = {
    name: 'лист.txt',
    mime: 'text/plain',
    base64: Buffer.from('Задание').toString('base64'),
  }
  const note = { kind: 'note', child: 1, body: 'Карточка', attachments: [material] }
  const entries = await (await journal(teacher, note)).json()
  const id = entries[0].attachments[0].id
  assert.deepEqual(await (await journal(home)).json(), [])
  assert.equal((await request('attachment', home, { id })).status, 404)
  assert.deepEqual(await (await request('attachment', remote, { id })).json(), material)
  assert.equal((await journal(remote, { ...note, kind: 'reply' })).status, 200)
  assert.equal((await journal(remote, { ...note, child: 0, kind: 'reply' })).status, 403)
  const hidden = await (await journal(teacher, { ...note, visibility: 'staff' })).json()
  assert.equal((await request('attachment', remote, { id: hidden[0].attachments[0].id })).status, 404)
  const goal = {
    kind: 'goal',
    child: 1,
    title: 'Сортировка',
    steps: ['Выбрать', 'Разложить'],
    start: '2026-10-01',
    end: '2026-12-01',
  }
  const routes = (h, d) => request('routes', h, d)
  assert.equal((await routes(remote, goal)).status, 403)
  assert.equal((await routes(teacher, { ...goal, end: '2026-02-30' })).status, 400)
  const [target] = await (await routes(teacher, goal)).json()
  const observation = { kind: 'observation', child: 1, goal: target.id, body: 'Получилось' }
  assert.equal((await routes(home, observation)).status, 403)
  assert.equal((await routes(remote, observation)).status, 200)
  const review = { ...observation, kind: 'review', completed: 1, recommendation: 'Повторить' }
  assert.equal((await routes(teacher, { ...review, completed: 3 })).status, 400)
  assert.equal((await routes(teacher, review)).status, 200)
  assert.equal((await (await routes(remote)).json())[0].updates.length, 2)
  assert.deepEqual(await (await routes(home)).json(), [])
  const { programs } = await import('../../packages/contracts/specialist.ts')
  for (const role of ['speech', 'psychologist', 'tutor', 'expert']) {
    await manage('create', 'staff.' + role, 'Рябина', role, '1')
    const h = await activate(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
    const skill = programs[role][0]
    const record = {
      child: 1,
      skill: skill.id,
      exercise: skill.exercises[0].id,
      level: 'hint',
      note: 'Личная запись',
    }
    assert.deepEqual(await (await request('specialist', h)).json(), [])
    assert.equal((await request('specialist', h, { ...record, child: 0 })).status, 403)
    assert.equal((await (await request('specialist', h, record)).json())[0].note, record.note)
    assert.equal((await journal(h, { ...note, kind: 'tip' })).status, 200)
    assert.equal((await routes(h, review)).status, 200)
  }
  assert.equal((await request('specialist', remote)).status, 403)
  assert.equal((await request('specialist', teacher)).status, 403)
  await manage('invite', users[6].login)
  assert.equal((await timetable(remote)).status, 401)
  assert.equal((await journal(remote)).status, 401)
  assert.equal((await request('attachment', remote, { id })).status, 401)
  assert.equal((await request('attachment', foreign, { id })).status, 403)
  const renewed = JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8'))
  assert.equal((await request('family', home, { code: renewed.code })).status, 404)
  const own = await activate(renewed.code)
  assert.equal((await journal(own)).status, 200)
  await manage('invite', users[2].login)
  const reset = await activate(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
  assert.equal((await routes({ ...reset, 'X-School': '2' })).status, 403)
  assert.equal((await journal(remote)).status, 401)
})
