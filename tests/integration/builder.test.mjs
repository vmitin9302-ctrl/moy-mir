import sharp from 'sharp'
import { builder } from '../../apps/api/builder.ts'
import { standard } from '../../packages/contracts/learning.ts'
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
test('Конструктор, проверка школы и профили обучения', async (t) => {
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

  const draft = {
    title: 'Транспорт',
    scenes: [
      { question: 'Что летает?', options: ['Самолёт', 'Лодка'], hint: 'Есть крылья', correct: 0 },
    ],
  }
  const save = { kind: 'save', draft }
  await api('builder', home, undefined, 403)
  await api('builder', expert, save, 403)
  await api('builder', teacher, { kind: 'save', draft: { ...draft, scenes: [] } }, 400)
  await api(
    'builder',
    teacher,
    { kind: 'save', draft: { ...draft, scenes: [{ ...draft.scenes[0], correct: 2 }] } },
    400,
  )
  const [first] = await api('builder', teacher, save)
  const { id, version } = first
  assert.equal(version, 1)
  assert.deepEqual(await api('builder', remote), [])
  await api('builder', remote, { ...save, id, version }, 409)
  await api('catalog', teacher, { kind: 'approve', id, version }, 403)
  const review = (action) =>
    transaction(pool, async (c) => {
      const director = (
        await c.query("SELECT id,school,role FROM accounts WHERE login='sosna.director'")
      ).rows[0]
      return (await builder(c, director, true, action)).value
    })
  assert.deepEqual(await review(), [])
  await api('catalog', teacher, { kind: 'submit', id, version })
  await api('builder', teacher, { ...save, id, version }, 409)
  assert.equal((await review())[0].state, 'pending')
  assert.deepEqual(await review({ kind: 'return', id, version: 2 }), [])
  await api('catalog', teacher, { kind: 'submit', id, version: 3 })
  assert.equal((await review({ kind: 'approve', id, version: 4 }))[0].state, 'published')
  assert.deepEqual(await api('catalog', remote), [])
  const assign = {
    kind: 'task',
    child: 0,
    body: draft.title,
    lesson: 'custom',
    customId: id,
    customVersion: 5,
  }
  await api('journal', remote, assign, 409)
  const [entry] = await api('journal', teacher, assign)
  assert.equal(entry.custom.title, draft.title)
  await api('builder', teacher, { kind: 'delete', id, version: 5 })
  assert.equal((await api('journal', home))[0].custom.version, 5)
  assert.deepEqual(await api('journal', other), [])
  assert.deepEqual(await api('learning', home), [])
  const prefs = { child: 0, version: 0, settings: { ...standard, theme: 'contrast', large: true } }
  await api('learning', other, prefs, 403)
  await api('learning', home, { ...prefs, settings: { ...standard, volume: 5 } }, 400)
  assert.equal((await api('learning', home, prefs))[0].settings.large, true)
  await api('learning', home, prefs, 409)
  assert.deepEqual(await api('learning', teacher), [])
  const list = { kind: 'list', child: 0 }
  const photo = (
    await sharp({ create: { width: 600, height: 380, channels: 3, background: '#18c5c5' } })
      .jpeg()
      .toBuffer()
  ).toString('base64')
  const card = {
    kind: 'save',
    child: 0,
    phrase: 'Хочу воды',
    photo,
    pcm: Buffer.alloc(3200).toString('base64'),
  }
  await api('cards', other, list, 403)
  await api('cards', expert, list, 403)
  await api('cards', home, { ...card, pcm: 'AQ==' }, 400)
  await api('cards', home, { ...card, photo: 'AQ==' }, 400)
  const [saved] = await api('cards', home, card)
  assert.equal(saved.pcm, card.pcm)
  assert.equal((await sharp(Buffer.from(saved.photo, 'base64')).metadata()).width, 512)
  assert.deepEqual(await api('cards', teacher, list), [])
  const update = { ...card, ...saved, phrase: 'Дай воды' }
  await api('cards', home, update)
  await api('cards', home, update, 409)
  await api('cards', home, { ...update, kind: 'delete' }, 409)
  assert.equal((await pool.query('SELECT * FROM personal_cards')).rowCount, 0)
  const { id: lesson } = (await api('builder', teacher, save))[0]
  await api('builder', teacher, {
    ...save,
    id: lesson,
    version: 1,
    draft: { ...draft, title: 'Техника' },
  })
  const history = { id: lesson }
  assert.deepEqual(await api('revisions', remote, history), [])
  assert.equal((await api('revisions', teacher, history))[0].version, 1)
  const restore = { ...history, kind: 'restore', source: 1, version: 2 }
  await api('builder', remote, restore, 409)
  const [restored] = await api('builder', teacher, restore)
  assert.equal(restored.version, 3)
  assert.equal(restored.title, draft.title)
  await api('builder', teacher, restore, 409)
  assert.equal((await api('revisions', teacher, history))[0].draft.title, 'Техника')
  await manage('create', 'second.teacher', 'Сосна', 'teacher', '1')
  const { code } = JSON.parse(readFileSync(join(localDir(), 'reset.json'), 'utf8'))
  const peer = await api('activate', {}, { code, password: randomUUID() })
  const scene = {
    ...draft.scenes[0],
    photo,
    alt: 'Образец',
    pcm: Buffer.alloc(480000).toString('base64'),
    mode: 'drag',
    targets: ['Небо', 'Река'],
  }
  const upload = (s) => ({ kind: 'save', draft: { ...draft, scenes: [s] } })
  await api('builder', teacher, upload({ ...scene, photo: 'AQ==' }), 400)
  await api('builder', teacher, upload({ ...scene, pcm: 'AQ==' }), 400)
  const [media] = await api('builder', teacher, upload(scene))
  const send = { kind: 'send', id: media.id, version: media.version, login: 'second.teacher' }
  await api('exchange', home, send, 403)
  await api('exchange', teacher, { ...send, login: users[4].login }, 409)
  await api('exchange', teacher, { ...send, login: users[1].login }, 409)
  await api('exchange', teacher, { ...send, version: 2 }, 409)
  const [out] = await api('exchange', teacher, send)
  await api('exchange', teacher, send, 409)
  assert.deepEqual(await api('exchange', remote, { kind: 'list' }), [])
  assert.equal((await pool.query('SELECT * FROM lesson_shares')).rowCount, 0)
  await api('exchange', peer, { kind: 'revoke', id: out.id }, 409)
  await api('exchange', teacher, { kind: 'revoke', id: out.id })
  await api('exchange', peer, { kind: 'take', id: out.id }, 409)
  const [again] = await api('exchange', teacher, send)
  await api('exchange', peer, { kind: 'decline', id: again.id })
  const [shared] = await api('exchange', teacher, send)
  const take = { kind: 'take', id: shared.id }
  await api('exchange', remote, take, 409)
  await api('exchange', teacher, take, 409)
  await api('builder', teacher, { kind: 'delete', id: media.id, version: 1 })
  assert.deepEqual(await api('exchange', peer, take), [])
  await api('exchange', peer, take, 409)
  const [copy] = await api('builder', peer)
  assert.notEqual(copy.id, media.id)
  assert.deepEqual(copy.scenes, media.scenes)
  const [task] = await api('journal', peer, { ...assign, child: 1, customId: copy.id, customVersion: 1 })
  assert.deepEqual(task.custom.scenes, media.scenes)
  assert.deepEqual((await api('journal', other))[0].custom.scenes, media.scenes)
  await api('family', home, { code: users[5].code }, 404)
  await api('learning', { ...home, 'X-School': '2' }, undefined, 403)
  await api('cards', { ...home, 'X-School': '2' }, list, 403)
  const separate = await activate(5)
  assert.deepEqual(await api('learning', separate), [])
  assert.deepEqual(await api('cards', separate, list), [])
  assert.deepEqual(await api('cards', home, { ...update, kind: 'delete', version: 2 }), [])
  assert.equal((await pool.query('SELECT * FROM learner_preferences')).rowCount, 0)
})
