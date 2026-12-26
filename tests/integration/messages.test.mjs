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
    assert.deepEqual(await api('unread',home),{unread:1})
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
    assert.deepEqual(await api('unread',home),{unread:2})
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
  await t.test(
    'Связь между школами не объединяет переписку, отзыв назначений действует сразу',
    async () => {
      const linked = { ...home, 'X-School': '2' }
      await inbox(linked, undefined, 403)
      await api('family', home, { code: users[5].code })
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
})
