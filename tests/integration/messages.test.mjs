import { library } from '../../content/lessons/library.ts'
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
test('Переписка и уведомления отдельного ученика', async (t) => {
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
  const api = async (path, headers, body, status = 200) => {
    const r = await fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
    assert.equal(r.status, status, path)
    const data = await r.json()
    if (path === 'activate')
      return { Cookie: r.headers.get('set-cookie').split(';')[0], 'X-Context': data.context }
    return data
  }
  const activate = (i) => api('activate', {}, { code: users[i].code, password: randomUUID() })
  const teacher = await activate(0),
    home = await activate(1),
    other = await activate(2),
    expert = await activate(3),
    remote = await activate(4)
  const inbox = (who, body, status) => api('messages', who, body, status)
  const parentId = (await inbox(teacher)).contacts.find((c) => c.child === 0).id
  const teacherId = (await inbox(home)).contacts.find((c) => c.role === 'teacher').id
  const message = { kind: 'send', child: 0, to: parentId, body: 'Что повторить?' }
  await t.test('Только назначенные собеседники, без доступа третьих лиц', async () => {
    await inbox(teacher, { ...message, body: ' ' }, 400)
    await inbox(teacher, { ...message, sender: parentId }, 400)
    await inbox(teacher, { ...message, to: teacherId }, 403)
    await inbox(remote, message, 403)
    await inbox(teacher, { ...message, child: 1 }, 403)
    const sent = await inbox(teacher, message)
    assert.equal(sent.unread, 0)
    assert.equal(sent.messages[0].read, false)
    const fresh = await inbox(home)
    assert.equal(fresh.unread, 1)
    assert.deepEqual(await api('unread', home), { unread: 1 })
    assert.equal(fresh.byChild[0], 1)
    assert.equal(JSON.stringify(fresh).includes(users[0].login), false)
    for (const third of [other, expert, remote]) assert.deepEqual((await inbox(third)).messages, [])
    const receipt = { kind: 'read', child: 0, ids: ['m:' + fresh.messages[0].id] }
    await inbox(expert, receipt, 403)
    await inbox(teacher, receipt, 403)
    assert.equal((await inbox(home, receipt)).unread, 0)
    assert.equal((await inbox(teacher)).messages[0].read, true)
    await inbox(home, { ...message, to: teacherId, body: 'Спасибо!' })
    assert.equal((await inbox(teacher)).unread, 1)
    assert.equal((await pool.query('SELECT * FROM private_messages')).rowCount, 0)
    await transaction(pool, async (c) => {
      await c.query(
        "SELECT set_config('mm.account',(SELECT id::text FROM accounts WHERE login=$1),true)",
        [users[3].login],
      )
      assert.equal((await c.query('SELECT * FROM private_messages')).rowCount, 0)
      assert.equal((await c.query('UPDATE private_messages SET seen=true')).rowCount, 0)
    })
  })
  await t.test('Семья получает только общие записи, изменения и оценки', async () => {
    const post = { kind: 'note', child: 0, body: 'Успехи' }
    await api('journal', teacher, { ...post, visibility: 'staff' })
    assert.equal((await inbox(home)).unread, 0)
    const [entry] = await api('journal', teacher, post)
    const [first] = (await inbox(home)).notifications
    assert.equal(first.detail, post.body)
    assert.equal((await inbox(home, { kind: 'read', child: 0, ids: [first.id] })).unread, 0)
    await api('journal', teacher, { ...post, editId: entry.id, body: 'Уточнение' })
    assert.equal((await inbox(home)).notifications[0].detail, 'Уточнение')
    const [lesson] = await api('schedule', teacher, {
      kind: 'create',
      child: 0,
      title: 'Лес',
      room: '1',
      date: '2022-05-11',
      start: '10:00',
      minutes: 30,
    })
    assert.equal((await inbox(home)).unread, 2)
    assert.deepEqual(await api('unread', home), { unread: 2 })
    await api('schedule', teacher, {
      kind: 'grade',
      id: lesson.id,
      version: lesson.version,
      child: 0,
      grade: 'support',
      feedback: '',
    })
    assert.ok((await inbox(home)).notifications.some((n) => n.title === 'Результат занятия'))
    assert.equal((await inbox(other)).unread, 0)
  })
  await t.test('Семья видит календарь своей школы и назначенные уроки', async () => {
    await transaction(pool, async (c) => {
      const director = (await c.query("SELECT id FROM accounts WHERE login='sosna.director'")).rows[0]
      await c.query("SELECT set_config('mm.account',$1,true)", [String(director.id)])
      await c.query(
        "INSERT INTO school_closures(school,category,name,first_day,last_day) VALUES(1,'holiday','Праздник школы','2030-10-10','2030-10-10')",
      )
    })
    const holiday = (await inbox(home)).notifications.find((n) => n.title === 'Праздник')
    assert.equal(holiday.detail, 'Праздник школы · 10.10.2030')
    assert.equal(
      (await inbox(home, { kind: 'read', child: 0, ids: [holiday.id] })).notifications.find(
        (n) => n.id === holiday.id,
      ).read,
      true,
    )
    assert.ok(!(await inbox(remote)).notifications.length)
    const mandatory = [
      'letters',
      'counting',
      'emotions',
      'routine',
      'compare',
      'travel',
      'market',
      'seasons',
      'palette',
      'reef',
    ]
    const ids = library.map((l) => l.id)
    assert.equal(new Set(ids).size, 100)
    assert(mandatory.every((id) => ids.includes(id)))
    for (const lesson of ids) {
      const [entry] = await api('journal', teacher, { kind: 'task', child: 0, body: 'Урок', lesson })
      assert.equal(entry.lesson, lesson)
      const [completed] = await api('journal', home, {
        kind: 'result',
        child: 0,
        body: 'Готово',
        assignment: entry.id,
        lesson,
      })
      assert.equal(completed.assignment, entry.id)
      assert.equal(completed.lesson, lesson)
    }
  })
  await t.test(
    'Класс получает урок целиком, конфликт второго ученика отменяет первое назначение',
    async () => {
      const batch = { kind: 'task', lesson: 'shapes', body: 'Задание классу', child: 0, classTask: true }
      await api('journal', home, batch, 403)
      const [held] = await api('journal', teacher, {
        kind: 'task',
        lesson: 'harvest',
        body: 'Другое',
        child: 1,
      })
      await api('journal', teacher, batch, 409)
      assert(!(await api('journal', home)).some((row) => row.body === batch.body))
      await api('journal', other, {
        kind: 'result',
        lesson: 'harvest',
        child: 1,
        body: 'Готово',
        assignment: held.id,
      })
      const rows = await api('journal', teacher, batch)
      assert.deepEqual(
        rows
          .filter((row) => row.body === batch.body)
          .map((row) => row.child)
          .sort(),
        [0, 1],
      )
      for (const [child, parent] of [home, other].entries()) {
        const [task] = await api('journal', parent)
        assert.equal(task.lesson, 'shapes')
        await api('journal', parent, {
          kind: 'result',
          lesson: 'shapes',
          child,
          body: 'Готово',
          assignment: task.id,
        })
      }
    },
  )
  await t.test(
    'Школы изолированы, переписка каждой семьи доступна по своему логину, отзыв назначений действует сразу',
    async () => {
      const foreign = { ...home, 'X-School': '2' }
      await inbox(foreign, undefined, 403)
      await api('family', home, { code: users[5].code }, 404)
      await inbox(foreign, undefined, 403)
      const linked = await activate(5)
      assert.deepEqual((await inbox(linked)).messages, [])
      const peer = (await inbox(linked)).contacts.find((c) => c.role === 'teacher')
      await inbox(linked, { ...message, to: peer.id })
      assert.equal((await inbox(remote)).messages.length, 1)
      assert.equal((await inbox(home)).messages.length, 2)
      await pool.query('UPDATE membership SET active=false WHERE account=$1', [parentId])
      assert.deepEqual((await inbox(teacher)).messages, [])
      assert.deepEqual((await inbox(home)).notifications, [])
      await inbox(teacher, message, 403)
    },
  )
  await t.test('Длинная переписка, устойчивые страницы и поиск по старым сообщениям', async () => {
    // The preceding calendar scenario may leave a school-wide notification.
    assert.equal((await inbox(other, { kind: 'readAll', child: 1 })).unread, 0)
    const secondId = (await inbox(teacher)).contacts.find((c) => c.child === 1).id
    await transaction(pool, async (c) => {
      await c.query("SELECT set_config('mm.account',$1,true)", [String(teacherId)])
      await c.query(
        `INSERT INTO private_messages(school,child,sender,recipient,body)
        SELECT 1,1,$1,$2,CASE WHEN n=1 THEN 'Ёлка 100%' ELSE 'Письмо '||n END
        FROM generate_series(1,45) n`,
        [teacherId, secondId],
      )
    })
    const request = { kind: 'page', child: 1, peer: teacherId }
    await inbox(other, { ...request, before: -1 }, 400)
    await inbox(other, { ...request, peer: parentId }, 403)
    const first = await inbox(other, request)
    assert.equal(first.messages.length, 20)
    assert.equal(first.more, true)
    assert.equal(first.unread, 45)
    await inbox(teacher, { kind: 'send', child: 1, to: secondId, body: 'Новое письмо' })
    const second = await inbox(other, { ...request, before: first.messages.at(-1).id })
    const last = await inbox(other, { ...request, before: second.messages.at(-1).id })
    assert.equal(last.more, false)
    assert.equal(last.messages.length, 5)
    assert.equal(
      new Set([...first.messages, ...second.messages, ...last.messages].map((m) => m.id)).size,
      45,
    )
    const old = await inbox(other, { ...request, query: 'елКА 100%' })
    assert.equal(old.messages.length, 1)
    const id = old.messages[0].id
    await inbox(other, { kind: 'read', child: 1, ids: ['m:' + id] })
    const filtered = await inbox(other, { ...request, query: '%', unreadOnly: true })
    assert.equal(filtered.messages.length, 0)
    assert.equal(filtered.unread, 45)
    assert.equal(
      (await inbox(teacher, { ...request, peer: secondId, query: 'ёлка' })).messages[0].read,
      true,
    )
    assert.equal((await inbox(other, { kind: 'readAll', child: 1 })).unread, 0)
    assert.equal((await inbox(other, { ...request, unreadOnly: true })).messages.length, 0)
  })
})
