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
  const remote = { ...home, 'X-School': '2' }
  const link = { code: users[6].code }
  assert.equal((await journal(remote)).status, 403)
  assert.equal((await request('family', teacher, link)).status, 403)
  assert.equal((await request('family', home, { code: users[7].code })).status, 400)
  const claim = await Promise.all([request('family', home, link), request('family', home, link)])
  assert.deepEqual(claim.map((x) => x.status).sort(), [200, 400])
  assert.equal((await request('activate', {}, { ...link, password: pw })).status, 400)
  const session = await (await request('session', home)).json()
  assert.equal(session.profile.schoolId, 1)
  assert.deepEqual(
    session.family.map((p) => [p.schoolId, p.children]),
    [[2, [1]]],
  )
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
  assert.equal((await journal(remote)).status, 403)
  assert.equal((await request('attachment', remote, { id })).status, 403)
  const renewed = JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8'))
  assert.equal((await request('family', home, { code: renewed.code })).status, 200)
  await manage('invite', users[2].login)
  const reset = await activate(JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8')).code)
  assert.equal((await routes({ ...reset, 'X-School': '2' })).status, 403)
  assert.equal((await journal(remote)).status, 401)
})
