import { generateVAPIDKeys, generateRequestDetails } from 'web-push'
import { writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { deliverUpdates } from '../../apps/api/notifications.ts'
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
test('Настройки семьи и доставка Web Push', async (t) => {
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
    other = await activate(2)
  const inbox = (who, body, status) => api('messages', who, body, status)
  const parentId = (await inbox(teacher)).contacts.find((c) => c.child === 0).id

  const vapidDetails = { ...generateVAPIDKeys(), subject: 'https://example.org' }
  writeFileSync(join(localDir(), 'push.json'), JSON.stringify(vapidDetails))
  const endpoint = 'https://fcm.googleapis.com/fcm/send/test-only'
  const subscription = {
    endpoint,
    keys: { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString('base64url') },
  }
  const change = (body, status) => api('notifications', home, body, status)
  const initial = await change()
  assert.equal(initial.publicKey, vapidDetails.publicKey)
  assert.equal(JSON.stringify(initial).includes(vapidDetails.privateKey), false)
  const prefs = { kind: 'settings', ...initial.settings[0] }
  await api('notifications', teacher, undefined, 403)
  await change({ ...prefs, child: 1 }, 403)
  await change({ ...prefs, diary: 'false' }, 400)
  for (const invalid of [
    'http://localhost/',
    'https://example.org/push',
    'https://fcm.googleapis.com.example.org/test',
  ]) {
    await change({ kind: 'subscribe', subscription: { ...subscription, endpoint: invalid } }, 400)
  }
  const subscribe = { kind: 'subscribe', subscription }
  await change(subscribe)
  assert.deepEqual((await change(subscribe)).devices, [endpoint])
  assert.deepEqual((await api('notifications', other)).devices, [])
  assert.equal((await pool.query('select * from push_devices')).rowCount, 0)
  const post = () =>
    api('journal', teacher, { kind: 'note', child: 0, body: 'Данные остаются в дневнике' })
  const chat = () => inbox(teacher, { kind: 'send', child: 0, to: parentId, body: 'Только для семьи' })
  let sent = 0
  const deliver = async (device) => {
    assert.deepEqual(device, subscription)
    const req = generateRequestDetails(device, 'update', { vapidDetails, TTL: 60 })
    assert.ok(req.body.length > 6)
    sent++
  }
  await change({ ...prefs, diary: false, messages: false })
  await post()
  await chat()
  assert.equal((await inbox(home)).unread, 1)
  await deliverUpdates(pool, deliver)
  assert.equal(sent, 0)
  await change(prefs)
  await post()
  await deliverUpdates(pool, deliver)
  await deliverUpdates(pool, deliver)
  assert.equal(sent, 1)
  await chat()
  await deliverUpdates(pool, deliver)
  assert.equal(sent, 2)
  await post()
  await deliverUpdates(pool, async () => {
    throw { statusCode: 410 }
  })
  assert.deepEqual((await change()).devices, [])
  await change(subscribe)
  await change({ kind: 'unsubscribe', endpoint })
  assert.deepEqual((await change()).devices, [])
  await change(subscribe)
  await api('logout', home, {})
  await post()
  await deliverUpdates(pool, deliver)
  assert.equal(sent, 2)
  await transaction(pool, async (c) => {
    await c.query("SET LOCAL mm.delivery='on'")
    assert.equal((await c.query('SELECT * FROM push_devices')).rowCount, 0)
  })
})
