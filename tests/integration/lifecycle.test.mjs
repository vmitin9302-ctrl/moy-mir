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

test('Версии заданий и маршрутов первого класса, изоляция от других школ', async (t) => {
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
  const request = (path, headers, data) =>
    fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
    })
  async function api(path, headers, data, status = 200) {
    const response = await request(path, headers, data)
    assert.equal(response.status, status, path + ' ' + (data?.kind ?? 'GET'))
    return response.json()
  }
  async function activate(code) {
    const response = await request('activate', {}, { code, password: randomUUID() })
    assert.equal(response.status, 200)
    return {
      Cookie: response.headers.get('set-cookie').split(';')[0],
      'X-Context': (await response.json()).context,
    }
  }
  const as = (login, check) =>
    transaction(pool, async (c) => {
      await c.query(
        "SELECT set_config('mm.account',(SELECT id::text FROM accounts WHERE login=$1),true)",
        [login],
      )
      return check(c)
    })
  const teacher = await activate(users[0].code)
  const home = await activate(users[1].code)
  const sibling = await activate(users[2].code)
  const expert = await activate(users[3].code)
  const remote = await activate(users[4].code)
  await manage('create', 'second.teacher', 'Сосна', 'teacher', '0,1')
  const colleague = await activate(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
  const journal = (...args) => api('journal', ...args)
  const routes = (...args) => api('routes', ...args)
  const task = { kind: 'task', child: 0, lesson: 'harvest', body: 'Выбрать яблоко' }
  const cancel = (editId) => ({ kind: 'task', child: 0, editId, taskAction: 'cancel' })
  const result = (assignment, lesson = 'harvest') => ({
    kind: 'result',
    child: 0,
    body: 'Получилось',
    lesson,
    assignment,
  })
  const board = {
    kind: 'school',
    classLesson: true,
    child: 0,
    expectedClass: '1 А',
    expectedChildren: [0, 1],
    body: 'Занятие класса «Фигуры». Индивидуальные результаты не оценивались.',
    lesson: 'shapes',
    requestId: randomUUID(),
  }

  await t.test('ДЗ-1. Изменение и отмена только своей активной выдачи для одного ученика', async () => {
    const batch = { ...task, classTask: true, requestId: randomUUID() }
    const first = (await journal(teacher, batch)).find((e) => e.child === 0)
    assert.equal((await journal(teacher, batch)).length, 2)
    const command = cancel(first.id)
    for (const actor of [home, colleague, expert, remote]) await journal(actor, command, 403)
    await journal(teacher, { ...command, child: 1 }, 403)
    await journal(teacher, { ...command, taskAction: 'unknown' }, 400)
    await journal(teacher, { ...command, taskAction: 'replace', body: 'Ошибка' }, 400)
    await journal(
      teacher,
      {
        ...command,
        taskAction: 'replace',
        lesson: 'custom',
        body: 'Нет версии',
        customId: 1,
        customVersion: 99,
      },
      409,
    )
    assert.equal((await journal(home))[0].cancelled, false)
    const change = { ...command, taskAction: 'revise', body: 'Начните с груши', requestId: randomUUID() }
    const [next] = await journal(teacher, change)
    assert.equal(next.replaces, first.id)
    assert.equal(next.lesson, 'harvest')
    assert.equal((await journal(teacher, change))[0].id, next.id)
    await journal(teacher, command, 409)
    await journal(home, result(first.id), 409)
    const [latest] = await journal(teacher, {
      ...cancel(next.id),
      taskAction: 'replace',
      lesson: 'shapes',
      body: 'Найти круг',
    })
    assert.equal(latest.lesson, 'shapes')
    await journal(home, result(next.id), 409)
    const updated = (await api('messages', home)).notifications
    assert.equal(updated.length, 1)
    assert.equal(updated[0].title, 'Домашнее задание изменено')
    await api('messages', home, { kind: 'readAll', child: 0 })
    await journal(teacher, cancel(latest.id))
    await journal(teacher, cancel(latest.id), 409)
    await journal(home, result(latest.id, 'shapes'), 409)
    const cancelled = await journal(home)
    assert.equal(cancelled.length, 3)
    assert.ok(cancelled.every((e) => e.cancelled && e.cancelledAt && !e.custom))
    const alert = (await api('messages', home)).notifications[0]
    assert.equal(alert.title, 'Домашнее задание отменено')
    assert.equal(alert.read, false)
    const [other] = await journal(sibling)
    assert.equal(other.cancelled, false)
    assert.equal(other.body, task.body)
    assert.deepEqual(await journal(remote), [])
    await assert.rejects(
      as(users[1].login, (c) =>
        c.query(
          `INSERT INTO entries(school,child,author,kind,body,lesson,assignment)
       SELECT school,0,id,'result','Запоздалый результат','shapes',$1 FROM accounts WHERE login=$2`,
          [latest.id, users[1].login],
        ),
      ),
      { code: '23514' },
    )
  })

  await t.test('ДЗ-2. Хранятся выданная версия авторского урока и прежние результаты', async () => {
    const draft = {
      title: 'Транспорт',
      scenes: [
        { question: 'Что летает?', options: ['Самолёт', 'Лодка'], hint: 'Есть крылья', correct: 0 },
      ],
    }
    const [{ id, version }] = await api('builder', teacher, { kind: 'save', draft })
    const [issued] = await journal(teacher, {
      ...task,
      lesson: 'custom',
      body: draft.title,
      customId: id,
      customVersion: version,
    })
    await api('builder', teacher, { kind: 'delete', id, version })
    const [revised] = await journal(teacher, {
      ...cancel(issued.id),
      taskAction: 'revise',
      body: 'Сравните два вида транспорта',
    })
    const [visible, superseded] = await journal(home)
    assert.deepEqual(visible.custom.scenes, draft.scenes)
    assert.equal(superseded.custom, null)
    const done = result(revised.id, 'custom')
    await journal(home, done)
    await journal(teacher, cancel(revised.id), 409)
    await journal(teacher, { ...cancel(revised.id), taskAction: 'revise', body: 'Позже' }, 409)
    const [newTask] = await journal(teacher, task)
    const history = await journal(home, done)
    assert.equal(history[0].id, newTask.id)
    assert.equal(history.filter((row) => row.assignment === revised.id).length, 1)
    assert.equal(history.find((row) => row.id === revised.id).custom, null)
    const race = await Promise.all([
      request('journal', teacher, cancel(newTask.id)),
      request('journal', home, result(newTask.id)),
    ])
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409])
    const after = await journal(home)
    assert.notEqual(
      after.find((e) => e.id === newTask.id).cancelled,
      after.some((e) => e.assignment === newTask.id),
    )
  })

  await t.test('ДН-1. Повторы записей, вложений, правок и ответов не дублируются', async () => {
    const file = { mime: 'text/plain', name: 'Игра.txt', base64: Buffer.from('Сад').toString('base64') }
    const note = { kind: 'note', child: 0, body: 'Парк', attachments: [file], requestId: randomUUID() }
    const results = await Promise.all([journal(teacher, note), journal(teacher, note)])
    const [entry] = results[0]
    assert.equal(results[1][0].id, entry.id)
    assert.equal(entry.attachments.length, 1)
    await journal(teacher, { ...note, body: 'Другое' }, 409)
    const edit = {
      kind: 'note',
      child: 0,
      body: 'Лес',
      editId: entry.id,
      requestId: randomUUID(),
      expectedRevision: 0,
    }
    await journal(teacher, edit)
    assert.equal((await journal(teacher, edit))[0].history.length, 1)
    await journal(teacher, { ...edit, body: 'Старый вариант', requestId: randomUUID() }, 409)
    const [current] = await journal(teacher)
    assert.equal(current.body, 'Лес')
    assert.equal(current.history.length, 1)
    const reply = { kind: 'reply', body: 'Дома', child: 0, replyTo: entry.id, requestId: randomUUID() }
    await journal(home, reply)
    assert.equal((await journal(home, reply)).filter((r) => r.replyTo === entry.id).length, 1)
    assert.ok(!(await journal(sibling)).some((r) => r.replyTo === entry.id))
  })

  await t.test('МР-1. Редакции цели, старые оценки и наблюдения изолированы по профилям', async () => {
    const fields = {
      title: 'Назвать два плода',
      steps: ['Груша', 'Яблоко'],
      start: '2026-01-01',
      end: '2026-01-31',
    }
    const create = { ...fields, child: 0, kind: 'goal', requestId: randomUUID() }
    const [g] = await routes(expert, create)
    assert.equal(g.mine, true)
    assert.equal((await routes(expert, create)).length, 1)
    const scope = { child: 0, goal: g.id, version: g.version }
    const observation = { ...scope, kind: 'observation', body: 'Нашли грушу', requestId: randomUUID() }
    await routes(home, observation)
    await routes(home, observation)
    const review = {
      ...scope,
      kind: 'review',
      body: 'Показал оба плода',
      completed: 2,
      recommendation: 'Повторить в саду',
      requestId: randomUUID(),
    }
    await routes(expert, review)
    await routes(expert, review)
    const edit = {
      ...fields,
      ...scope,
      kind: 'revise',
      title: 'Выбрать овощ',
      steps: ['Показать морковь'],
      end: '2026-02-10',
    }
    for (const actor of [home, remote, teacher, sibling]) await routes(actor, edit, 403)
    await routes(expert, { ...edit, child: 1 }, 403)
    await routes(expert, { ...edit, steps: [] }, 400)
    await routes(expert, { ...edit, start: '2027-01-01' }, 400)
    await routes(expert, { ...edit, version: undefined }, 400)
    const outcomes = await Promise.all([
      request('routes', expert, edit),
      request('routes', expert, edit),
    ])
    assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 409])
    await routes(home, { ...observation, requestId: randomUUID() }, 409)
    await routes(expert, { ...review, requestId: randomUUID(), version: undefined }, 409)
    const [current] = await routes(home)
    assert.equal(current.mine, false)
    assert.equal(current.id, g.id)
    assert.equal(current.title, edit.title)
    assert.equal(current.end, edit.end)
    assert.equal(current.version, 2)
    assert.deepEqual(current.versions[0].steps, fields.steps)
    assert.equal(current.versions[0].title, fields.title)
    assert.equal(current.updates.length, 2)
    assert.equal(current.updates[0].completed, 2)
    assert.equal(current.updates[0].total, 2)
    assert.equal(current.updates[1].body, observation.body)
    assert.ok(
      (await api('messages', home)).notifications.some((n) => n.title === 'Цель в маршруте изменена'),
    )
    assert.deepEqual(await routes(sibling), [])
    assert.deepEqual(await routes(remote), [])
    await routes(expert, { ...review, requestId: randomUUID(), version: 2 }, 400)
    const [last] = await routes(expert, { ...review, requestId: randomUUID(), version: 2, completed: 1 })
    assert.equal(last.updates[0].total, 1)
    assert.equal(last.updates[0].version, 2)
    assert.equal(last.updates[1].total, 2)
    for (const index of [0, 1, 2, 3, 4])
      await as(users[index].login, async (c) => {
        const count = (await c.query('SELECT FROM route_versions')).rowCount
        assert.equal(count, [0, 1, 3].includes(index) ? 1 : 0)
        if (index !== 3)
          assert.equal((await c.query("UPDATE route_goals SET title='Другая цель'")).rowCount, 0)
      })
    assert.equal((await pool.query('SELECT FROM route_versions')).rowCount, 0)
  })

  await t.test('МР-3. Повтор создания, оценки и наблюдения не дублирует историю маршрута', async () => {
    const create = {
      kind: 'goal',
      title: 'Выбрать цвет',
      child: 0,
      steps: ['Найти синий'],
      start: '2026-02-01',
      end: '2026-02-10',
      requestId: randomUUID(),
    }
    await Promise.all([routes(expert, create), routes(expert, create)])
    const found = (await routes(home)).filter((g) => g.title === create.title)
    assert.equal(found.length, 1)
    const [g] = found
    const target = { child: 0, goal: g.id, version: g.version }
    const review = {
      ...target,
      kind: 'review',
      body: 'Получилось',
      completed: 1,
      recommendation: 'Повторить по желанию',
      requestId: randomUUID(),
    }
    const observation = {
      ...target,
      kind: 'observation',
      body: 'Нашли синий мяч',
      requestId: randomUUID(),
    }
    await Promise.all([
      routes(expert, review),
      routes(expert, review),
      routes(home, observation),
      routes(home, observation),
    ])
    await routes(expert, { ...create, title: 'Другой цвет' }, 409)
    await routes(home, { ...observation, body: 'Другой предмет' }, 409)
    const updates = (await routes(home)).find((item) => item.id === g.id).updates
    assert.deepEqual(updates.map((u) => u.kind).sort(), ['observation', 'review'])
  })

  await t.test(
    'РС-1. Снимок серии проверяется до отмены, история относится к выбранному ученику',
    async () => {
      const fields = {
        child: 0,
        title: 'Посадка рассады',
        date: '2024-05-01',
        start: '10:15',
        room: '4',
        minutes: 30,
      }
      const series = await api('schedule', teacher, {
        ...fields,
        kind: 'create',
        count: 3,
        children: [0, 1],
        expectedClass: '1 А',
      })
      const [first, second, third] = series.filter((l) => l.child === 0)
      const versionOf = ({ id, version }) => ({ id, version })
      const command = {
        ...versionOf(first),
        kind: 'cancel',
        following: true,
        child: 0,
        followingVersions: [versionOf(second), versionOf(third)],
      }
      await api(
        'schedule',
        teacher,
        { ...command, followingVersions: [versionOf(third), versionOf(third)] },
        400,
      )
      await api('schedule', teacher, { ...command, followingVersions: [versionOf(third)] }, 409)
      await api('schedule', teacher, {
        ...fields,
        kind: 'edit',
        ...versionOf(second),
        title: 'Полив рассады',
        date: second.date,
      })
      await api('schedule', teacher, command, 409)
      const fresh = await api('schedule', teacher)
      assert.ok(fresh.every((l) => !l.cancelled))
      assert.equal(fresh.filter((l) => l.title === 'Полив рассады').length, 2)
      const changed = fresh.find((l) => l.id === second.id)
      const cancelled = await api('schedule', teacher, {
        ...command,
        followingVersions: [versionOf(changed), versionOf(third)],
      })
      assert.equal(cancelled.filter((l) => l.cancelled).length, 6)
      await api('history', teacher, { id: first.id, child: 1 }, 404)
      await api('history', home, { id: first.id, child: 0 }, 403)
      assert.deepEqual(await api('history', teacher, { id: first.id, child: 0 }), [])
    },
  )

  await t.test('КЛ-1. Занятие класса записывается всем ровно один раз или никому', async () => {
    const entries = async (actor) => (await journal(actor)).filter((e) => e.kind === 'school')
    await journal(home, board, 403)
    await journal(expert, board, 403)
    await journal(teacher, { ...board, expectedClass: undefined }, 400)
    await journal(teacher, { ...board, expectedChildren: [0, 0] }, 400)
    await journal(teacher, { ...board, expectedChildren: [0] }, 409)
    await journal(teacher, { ...board, expectedChildren: [0, 1, 2] }, 409)
    await journal(teacher, { ...board, classTask: true }, 403)
    await journal(teacher, { ...board, requestId: undefined }, 400)
    await journal(teacher, { ...board, customId: 1, customVersion: 999, lesson: 'custom' }, 409)
    const access = (active) =>
      pool.query(
        `UPDATE membership SET active=$1
       WHERE account=(SELECT id FROM accounts WHERE login=$2) AND school=1 AND child=1`,
        [active, users[0].login],
      )
    assert.equal((await access(false)).rowCount, 1)
    try {
      await journal(teacher, board, 403)
      assert.deepEqual(await entries(home), [])
      assert.deepEqual(await entries(sibling), [])
    } finally {
      await access(true)
    }
    await Promise.all([journal(teacher, board), journal(teacher, board)])
    assert.equal((await entries(teacher)).length, 2)
    for (const [actor, child] of [
      [home, 0],
      [sibling, 1],
    ]) {
      const rows = await entries(actor)
      assert.equal(rows.length, 1)
      assert.equal(rows[0].child, child)
      assert.equal(rows[0].body, board.body)
      assert.equal(rows[0].assignment, null)
    }
    assert.deepEqual(await entries(remote), [])
  })

  await t.test('ОБ-1. Обмен уроками ограничен учителями одной школы', async () => {
    const draft = {
      title: 'Листья первого класса',
      scenes: [{ question: 'Где лист дуба?', options: ['Дуб', 'Клён'], correct: 0, hint: 'Выбери дуб' }],
    }
    const [{ id, version }] = await api('builder', teacher, { kind: 'save', draft })
    const send = { kind: 'send', id, version, login: 'second.teacher' }
    await api('exchange', home, send, 403)
    await api('exchange', expert, send, 403)
    await api('exchange', teacher, { ...send, login: users[4].login }, 409)
    const [out] = await api('exchange', teacher, send)
    assert.equal(out.sent, true)
    assert.deepEqual(await api('exchange', remote, { kind: 'list' }), [])
    await as(users[4].login, async (c) => {
      assert.equal((await c.query('SELECT FROM lesson_shares')).rowCount, 0)
    })
    for (const kind of ['take', 'decline', 'revoke'])
      await api('exchange', remote, { kind, id: out.id }, 409)
    const [received] = await api('exchange', colleague, { kind: 'list' })
    assert.equal(received.title, draft.title)
    assert.equal(received.sent, false)
    assert.deepEqual(await api('exchange', colleague, { kind: 'take', id: received.id }), [])
    const [copy] = await api('builder', colleague)
    assert.equal(copy.title, draft.title)
    assert.deepEqual(await api('builder', remote), [])
  })

  await t.test(
    'ДЗ-3. После перевода ученика устаревший выбор класса никому не выдаёт задание',
    async () => {
      const other = (await pool.query("INSERT INTO classes(school,name) VALUES (1,'1 Б') RETURNING id"))
        .rows[0]
      await pool.query('UPDATE pupils SET class_id=$1 WHERE school=1 AND child=0', [other.id])
      const before = await journal(teacher)
      await journal(teacher, { ...task, classTask: true, expectedClass: '1 А' }, 409)
      await journal(teacher, { ...board, requestId: randomUUID() }, 409)
      await journal(teacher, { ...board, child: 1, requestId: randomUUID() }, 409)
      assert.deepEqual(await journal(teacher), before)
      const lesson = {
        kind: 'create',
        child: 0,
        children: [0, 1],
        expectedClass: '1 А',
        title: 'Новая группа',
        date: '2024-05-02',
        start: '10:15',
        room: '4',
        minutes: 30,
      }
      await api('schedule', teacher, lesson, 409)
      assert.equal((await api('schedule', teacher)).filter((l) => l.title === lesson.title).length, 0)
    },
  )
})
