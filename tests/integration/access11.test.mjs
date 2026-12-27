// Exercise normal HTTP and PostgreSQL authorization with disposable, fictional profiles.
// The two-school fixture is intentional: old records may still exist after upgrading.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOTP } from 'otpauth'
import { schoolApi } from '../../apps/api/school.ts'
import { runtime, transaction, localDir } from '../../packages/database/connect.ts'
import { programs } from '../../packages/contracts/specialist.ts'

process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
const { manage } = await import('../../packages/database/manage.ts')
const local = (name) => JSON.parse(readFileSync(join(localDir(), name + '.json'), 'utf8'))
const specialists = ['expert', 'speech', 'psychologist', 'tutor']
const staff = ['teacher', ...specialists]
const classroom = ['parent', ...staff]
const roles = ['admin', 'director', ...classroom]
const checklist = {
  session: roles,
  admin: ['admin', 'director'],
  calendar: ['director', ...classroom],
  catalog: ['director', 'teacher'],
  builder: ['teacher'],
  learning: ['teacher', 'parent'],
  notifications: ['parent'],
  specialist: specialists,
  roster: ['teacher'],
  journal: classroom,
  schedule: classroom,
  routes: classroom,
  unread: classroom,
  messages: classroom,
  cards: ['teacher', 'parent'],
  revisions: ['teacher'],
  exchange: ['teacher'],
  support: ['director', ...classroom],
  history: staff,
  attachment: classroom,
}
const protectedTables = [
  'entries',
  'roster_receipts',
  'diary_files',
  'diary_versions',
  'private_messages',
  'school_closures',
  'notification_reads',
  'notification_settings',
  'push_devices',
  'specialist_notes',
  'route_goals',
  'route_updates',
  'route_versions',
  'scheduled_lessons',
  'classbook_history',
  'lesson_drafts',
  'lesson_revisions',
  'lesson_shares',
  'learner_preferences',
  'personal_cards',
  'communication_sets',
  'exercise_reviews',
  'exercise_plans',
]

async function localApi(t, pool, site) {
  const service = schoolApi(pool, site)
  const server = createServer((req, res) => service(req, res, () => res.writeHead(404).end()))
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => new Promise((done) => server.close(done)))
  const base = 'http://127.0.0.1:' + server.address().port
  return async (actor, path, data, status = 200, extra = {}) => {
    const response = await fetch(base + '/api/' + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers: {
        origin: process.env.MM_ORIGIN || base,
        'Content-Type': 'application/json',
        ...actor?.headers,
        ...extra,
      },
      body: JSON.stringify(data),
    })
    assert.equal(response.status, status, (actor?.profile.role ?? 'visitor') + ' ' + path)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    if (status >= 400 || status === 202) assert(!response.headers.has('set-cookie'))
    const value = await response.json()
    if (status !== 200 || !['activate', 'mfa', 'login'].includes(path)) return value
    const cookie = response.headers.get('set-cookie')
    // Never include the value or a challenge in assertion diagnostics.
    for (const flag of ['HttpOnly', 'SameSite=Strict', 'Path=/api', 'Secure', 'Max-Age=3600'])
      assert.ok(cookie?.split('; ').includes(flag), flag)
    assert(
      !['password', 'password_hash', 'invite_hash', 'totp_secret', 'secret', 'ticket'].some(
        (k) => k in value,
      ),
    )
    return {
      profile: value.profile,
      headers: { Cookie: cookie.split(';')[0], 'X-Context': value.context },
    }
  }
}

test('Ожидаемые права восьми ролей на синтетической школе', async (t) => {
  await manage('setup')
  const pool = runtime()
  t.after(() => pool.end())
  // Check the HTTPS deployment's cookie flags locally. No DNS lookup or remote call.
  process.env.MM_ORIGIN = 'https://school.example.invalid'
  const api = await localApi(t, pool)
  const users = Object.create(null)
  const enroll = async (code, role) => {
    const confirm = role === 'admin' || role === 'director'
    const stage = await api(null, 'activate', { code, password: randomUUID() }, confirm ? 202 : 200)
    if (!confirm) return stage
    assert.ok(stage.ticket && stage.secret)
    await api(null, 'session', undefined, 401)
    return api(null, 'mfa', { ticket: stage.ticket, otp: new TOTP({ secret: stage.secret }).generate() })
  }
  const seeds = [...local('invitations'), ...local('admin-invitations')]
  const first = (login) => seeds.find((item) => item.login === login).code
  const invite = async (login, role) => {
    await manage('create', login, 'Сосна', role, '0')
    return enroll(local('reset').code, role)
  }
  users.admin = await enroll(first('platform.admin'), 'admin')
  users.director = await enroll(first('sosna.director'), 'director')
  users.parent = await enroll(first('sosna.parent1'), 'parent')
  users.teacher = await invite('assigned.teacher', 'teacher')
  for (const role of specialists) users[role] = await invite('assigned.' + role, role)
  const { admin, director, teacher, parent } = users
  const all = await enroll(first('sosna.teacher'), 'teacher')
  const other = await enroll(first('sosna.parent2'), 'parent')
  const remote = await enroll(first('ryabina.teacher'), 'teacher')

  const note = { kind: 'note', child: 0, body: 'Пример для семьи' }
  const text = {
    name: 'Материалы.txt',
    mime: 'text/plain',
    base64: Buffer.from('Смотрим на часы').toString('base64'),
  }
  const [family] = await api(teacher, 'journal', { ...note, attachments: [text] })
  const [internal] = await api(teacher, 'journal', {
    ...note,
    body: 'План команды',
    visibility: 'staff',
    attachments: [text],
  })
  const body = 'Уточнённый план команды'
  await api(teacher, 'journal', { ...note, editId: internal.id, body })
  await api(all, 'journal', { ...note, child: 1, body: 'Другой ученик' })
  await api(remote, 'journal', { ...note, body: 'Другая организация' })
  const event = {
    kind: 'create',
    child: 0,
    title: 'Математика',
    date: '2025-02-12',
    start: '09:00',
    minutes: 25,
    room: 'Первый',
  }
  const [lesson] = await api(teacher, 'schedule', event)
  const mark = { kind: 'attendance', child: 0, id: lesson.id, version: lesson.version, mark: 'present' }
  await api(teacher, 'schedule', mark)
  const draft = {
    title: 'Небо',
    scenes: [
      { question: 'Что летает?', options: ['Самолёт', 'Лодка'], hint: 'Есть крылья', correct: 0 },
    ],
  }
  const [item] = await api(teacher, 'builder', { kind: 'save', draft })
  const post = {
    revisions: { id: item.id },
    cards: { kind: 'list', child: 0 },
    exchange: { kind: 'list' },
    support: { kind: 'list', child: 0 },
    history: { id: lesson.id, child: 0 },
    attachment: { id: family.attachments[0].id },
  }

  for (const role of roles)
    await t.test('Матрица чтения · ' + role, async () => {
      const user = users[role]
      assert.equal(user.profile.role, role)
      assert.deepEqual(user.profile.children, classroom.includes(role) ? [0] : [])
      for (const [path, allowed] of Object.entries(checklist)) {
        const data = role === 'director' && path === 'support' ? { kind: 'list' } : post[path]
        const result = await api(user, path, data, allowed.includes(role) ? 200 : 403)
        if (!allowed.includes(role)) {
          assert.deepEqual(result, {})
          continue
        }
        if (path === 'admin') {
          if (role === 'admin') {
            assert.deepEqual(result.pupils, [])
            assert(result.accounts.every((a) => a.role === 'director'))
            assert(result.events.length > 0 && result.events.length <= 80)
            assert(result.events.every((e) => Object.keys(e).sort().join(' ') === 'kind occurred'))
          } else {
            assert.equal(result.events, undefined)
            assert(result.accounts.every((a) => a.school === director.profile.schoolId))
            assert(result.pupils.every((p) => p.school === director.profile.schoolId))
          }
        }
        if (path === 'roster') {
          assert.deepEqual(
            result.pupils.map((p) => p.child),
            [0],
          )
          assert(!('credentials' in result))
        }
        if (path === 'journal') {
          assert.deepEqual(
            result.map((e) => e.id),
            role === 'parent' ? [family.id] : [internal.id, family.id],
          )
          if (role !== 'parent') {
            assert.equal(result[0].body, body)
            assert.equal(result[0].history[0].body, 'План команды')
          }
        }
        if (path === 'schedule') {
          assert.equal(result.length, 1)
          assert.equal(result[0].mark, 'present')
          if (role === 'parent') assert(!('participants' in result[0]))
        }
        if (path === 'history') assert.equal(result[0].result.mark, 'present')
        if (path === 'attachment') assert.deepEqual(result, text)
      }
    })

  await t.test(
    'Родитель и сотрудники видят только свои назначения, включая файлы и версии',
    async () => {
      await api(null, 'journal', undefined, 401)
      await api(
        { profile: parent.profile, headers: { Cookie: parent.headers.Cookie } },
        'journal',
        undefined,
        403,
      )
      for (const user of [teacher, parent]) {
        await api(user, 'journal', undefined, 403, { 'X-School': String(remote.profile.schoolId) })
        await api(user, 'journal', { ...note, kind: user === parent ? 'reply' : 'note', child: 1 }, 403)
        await api(user, 'cards', { kind: 'list', child: 1 }, 403)
        await api(user, 'learning', { child: 1 }, 403)
        await api(user, 'messages', { kind: 'page', child: 1 }, 403)
      }
      assert.deepEqual(
        (await api(other, 'journal')).map((e) => e.body),
        ['Другой ученик'],
      )
      assert.deepEqual(
        (await api(remote, 'journal')).map((e) => e.body),
        ['Другая организация'],
      )
      for (const user of [parent, other, remote]) {
        await api(user, 'attachment', { id: internal.attachments[0].id }, 404)
      }
      await api(
        parent,
        'journal',
        { child: 0, kind: 'reply', body: 'Вопрос', replyTo: internal.id },
        403,
      )
      await api(other, 'attachment', post.attachment, 404)
      await api(remote, 'attachment', post.attachment, 404)
      await api(all, 'journal', { ...note, editId: family.id }, 403)
      await api(teacher, 'journal', { ...note, kind: 'task', classTask: true }, 403)
      await api(teacher, 'schedule', { ...event, child: 1 }, 403)
      await api(teacher, 'history', { ...post.history, child: 1 }, 403)
      const holiday = {
        kind: 'add',
        type: 'holiday',
        from: '2032-01-01',
        to: '2032-01-01',
        name: 'Первый день',
      }
      await api(director, 'calendar', holiday)
      assert.equal((await api(parent, 'calendar'))[0].name, holiday.name)
      assert.deepEqual(await api(remote, 'calendar'), [])
      await api(teacher, 'calendar', holiday, 403)
      await api(parent, 'schedule', event, 403)
      await api(all, 'schedule', { ...mark, version: 2, mark: 'late' }, 403)
      assert.equal((await api(parent, 'schedule'))[0].mark, 'present')
    },
  )

  await t.test(
    'Личные наблюдения каждого специалиста отделены от рекомендаций и общего маршрута',
    async () => {
      const goal = {
        kind: 'goal',
        child: 0,
        title: 'Ориентирование во времени',
        steps: ['Найти утро'],
        start: '2030-06-01',
        end: '2030-06-30',
      }
      const [created] = await api(users.expert, 'routes', goal)
      const revise = { ...goal, kind: 'revise', goal: created.id, version: 1, title: 'Утро и вечер' }
      await api(users.speech, 'routes', revise, 403)
      await api(users.expert, 'routes', revise)
      await api(parent, 'routes', goal, 403)
      await api(parent, 'routes', {
        kind: 'observation',
        child: 0,
        goal: created.id,
        version: 2,
        body: 'Утром завтракаем',
      })
      for (const role of specialists) {
        const actor = users[role]
        const skill = programs[role][0]
        const observation = {
          child: 0,
          skill: skill.id,
          exercise: skill.exercises[0].id,
          level: 'solo',
          note: 'Личные записи ' + role,
        }
        await api(actor, 'specialist', { ...observation, child: 1 }, 403)
        await api(actor, 'specialist', observation)
        await api(actor, 'journal', { child: 0, kind: 'tip', body: 'Семейная рекомендация ' + role })
        await api(actor, 'journal', note, 403)
        await api(actor, 'schedule', { ...mark, version: 2, mark: 'late' }, 403)
      }
      for (const role of specialists) {
        const result = await api(users[role], 'specialist')
        assert.deepEqual(
          result.map((item) => item.note),
          ['Личные записи ' + role],
        )
      }
      const visible = await api(parent, 'journal')
      assert.equal(visible.filter((e) => e.kind === 'tip').length, 4)
      assert(!JSON.stringify(visible).includes('Личные записи'))
      assert.deepEqual(await api(other, 'routes'), [])
      assert.deepEqual(await api(remote, 'routes'), [])
      const [shared] = await api(parent, 'routes')
      assert.equal(shared.title, revise.title)
      assert.equal(shared.versions[0].title, goal.title)
      assert.equal(shared.updates[0].body, 'Утром завтракаем')
    },
  )

  await t.test('Диалог принадлежит паре, уведомления исключают заметки команды', async () => {
    const { contacts } = await api(teacher, 'messages')
    assert(contacts.length && contacts.every((c) => c.child === 0 && c.role === 'parent'))
    const direct = { kind: 'send', child: 0, to: contacts[0].id, body: 'Личное сообщение' }
    await api(teacher, 'messages', direct)
    await api(parent, 'messages', direct, 403)
    for (const user of [other, remote, all, ...specialists.map((role) => users[role])]) {
      const inbox = await api(user, 'messages')
      assert.equal(inbox.messages.length, 0)
    }
    const inbox = await api(parent, 'messages')
    assert.equal(inbox.messages[0].body, direct.body)
    assert.equal(
      inbox.notifications.filter((n) => n.detail.startsWith('Семейная рекомендация')).length,
      4,
    )
    assert(inbox.notifications.every((n) => n.child === 0))
    for (const excluded of ['Личные записи', 'план команды', 'Другой ученик', 'Другая организация']) {
      assert(!JSON.stringify(inbox).toLowerCase().includes(excluded.toLowerCase()))
    }
    const notices = await api(parent, 'notifications')
    assert.deepEqual(
      notices.settings.map((item) => item.child),
      [0],
    )
    await api(parent, 'notifications', { ...notices.settings[0], child: 1, kind: 'settings' }, 403)
  })

  await t.test('RLS на 24 таблицах, пустой контекст пула и раздельные области видимости', async () => {
    const { rows } = await pool.query(
      `SELECT relname,relforcerowsecurity AS forced,row_security_active(oid) AS active
      FROM pg_class WHERE relnamespace=current_schema()::regnamespace AND relname=ANY($1::text[])`,
      [protectedTables],
    )
    assert.equal(rows.length, protectedTables.length)
    assert(rows.every((r) => r.active && r.forced))
    const access = (
      await pool.query(`SELECT row_security_active('classes') AS grades,
      has_table_privilege('family_links','SELECT') AS linked,
      has_table_privilege('family_links','INSERT') AS connect,
      has_column_privilege('schools','name','INSERT') AS create_school`)
    ).rows[0]
    assert.deepEqual(access, { grades: true, linked: false, connect: false, create_school: false })
    assert.deepEqual(
      (
        await pool.query(
          `SELECT rolsuper,rolbypassrls,has_table_privilege('audit','SELECT') AS readable FROM pg_roles WHERE rolname=current_user`,
        )
      ).rows,
      [{ rolsuper: false, rolbypassrls: false, readable: false }],
    )
    // Use only the static list above, never a relation name from a request.
    for (const name of protectedTables)
      assert.equal((await pool.query('SELECT FROM ' + name + ' LIMIT 1')).rowCount, 0, name)
    for (const [login, files, goals, versions, privateNotes, events] of [
      ['sosna.parent1', 1, 1, 1, 0, false],
      ['sosna.parent2', 0, 0, 0, 0, false],
      ['assigned.teacher', 2, 1, 1, 0, false],
      ['assigned.speech', 2, 1, 1, 1, false],
      ['ryabina.teacher', 0, 0, 0, 0, false],
      ['platform.admin', 0, 0, 0, 0, true],
      ['sosna.director', 0, 0, 0, 0, false],
    ])
      await transaction(pool, async (client) => {
        await client.query(
          "SELECT set_config('mm.account',id::text,true) FROM accounts WHERE login=$1",
          [login],
        )
        for (const [name, count] of Object.entries({
          diary_files: files,
          route_goals: goals,
          route_versions: versions,
          specialist_notes: privateNotes,
        }))
          assert.equal((await client.query('SELECT FROM ' + name)).rowCount, count, name)
        assert.equal(
          (await client.query('SELECT FROM platform_events LIMIT 1')).rowCount,
          Number(events),
        )
      })
    assert.equal((await pool.query('SELECT FROM platform_events')).rowCount, 0)
  })

  await t.test('Одна установка обслуживает одну школу даже при наличии старых данных', async (t) => {
    const installation = await localApi(t, pool, teacher.profile.schoolId)
    const legacy = await localApi(t, pool, remote.profile.schoolId)
    assert.deepEqual((await installation(parent, 'session')).profile.children, [0])
    assert.equal((await installation(parent, 'session')).family, undefined)
    await installation(remote, 'session', undefined, 401)
    await installation(remote, 'journal', undefined, 401)
    await installation(parent, 'journal', undefined, 403, {
      'X-School': String(remote.profile.schoolId),
    })
    await legacy(parent, 'session', undefined, 401)
    assert.deepEqual(
      (await legacy(remote, 'journal')).map((e) => e.body),
      ['Другая организация'],
    )
    // The same pool also serves an independent test instance. The site
    // configuration must not outlive its database transaction.
    assert.deepEqual((await api(teacher, 'session')).profile.children, [0])
  })

  await t.test('Выдача доступа семье не открывает её другим педагогам', async () => {
    const issue = {
      op: 'add',
      name: 'Ника',
      className: '1 Б',
      requestId: randomUUID(),
    }
    for (const role of roles.filter((role) => role !== 'teacher'))
      await api(users[role], 'roster', issue, 403)
    await api(teacher, 'roster', { ...issue, className: '2 Б' }, 400)
    const before = await api(admin, 'admin')
    assert.equal(before.schools.length, 1)
    assert(before.accounts.every((a) => a.school === admin.profile.schoolId))
    const created = await api(teacher, 'roster', issue)
    const added = created.pupils.find((p) => p.name === issue.name)
    assert(added?.family && added.login && added.login === created.credentials.login)
    assert(typeof created.credentials.password === 'string' && created.credentials.password.length >= 12)
    await api(teacher, 'roster', issue, 409)
    const roster = await api(teacher, 'roster')
    assert(!('credentials' in roster))
    assert.equal(roster.pupils.filter((p) => p.name === issue.name).length, 1)
    const colleague = await api(all, 'roster')
    assert(!colleague.pupils.some((p) => p.family === added.family || p.name === issue.name))
    assert(!colleague.classes.some((c) => c.name === issue.className))
    const issueAgain = { op: 'reissue', family: added.family, requestId: randomUUID() }
    for (const outsider of [all, remote, parent, users.speech])
      await api(outsider, 'roster', issueAgain, 403)
    await api(all, 'roster', { ...issue, requestId: randomUUID() }, 409)
    const sibling = {
      ...issue,
      name: 'Олеся',
      family: added.family,
      requestId: randomUUID(),
      className: '1 В',
    }
    await api(all, 'roster', sibling, 403)
    const extended = await api(teacher, 'roster', sibling)
    assert(!('credentials' in extended))
    assert.equal(extended.pupils.filter((p) => p.family === added.family).length, 2)
    assert.deepEqual((await api(parent, 'session')).profile.children, [0])
    const temporary = { login: created.credentials.login, password: created.credentials.password }
    await api(null, 'login', temporary, 428)
    const nextPassword = randomUUID()
    const stage = await api(null, 'login', { ...temporary, nextPassword, enroll: true }, 202)
    assert.ok(stage.secret && stage.ticket)
    const family = await api(null, 'mfa', {
      ticket: stage.ticket,
      otp: new TOTP({ secret: stage.secret }).generate(),
    })
    assert.equal(family.profile.role, 'parent')
    assert.deepEqual(
      family.profile.pupils.map((p) => p.className),
      ['1 Б', '1 В'],
    )
    assert.deepEqual(await api(family, 'journal'), [])
    await api(null, 'login', temporary, 401)
    const second = await api(null, 'login', { login: temporary.login, password: nextPassword }, 202)
    assert(second.ticket && !second.secret)
    assert.equal((await api(family, 'session')).mfa, true)
    const school = await api(director, 'admin')
    const issuer = school.accounts.find((a) => a.login === 'assigned.teacher')
    await api(director, 'admin', {
      op: 'account',
      id: issuer.id,
      children: [0, added.child],
      active: true,
    })
    await api(teacher, 'session', undefined, 401)
    // Same person and same school. Partial access to the siblings no longer
    // permits a new password or an additional child on this family's account.
    await manage('invite', 'assigned.teacher')
    const fresh = await enroll(local('reset').code, 'teacher')
    const after = await api(fresh, 'roster')
    assert(after.pupils.some((p) => p.child === added.child))
    assert(after.pupils.every((p) => !p.family && !p.login))
    await api(fresh, 'roster', issueAgain, 403)
    await api(fresh, 'roster', { ...sibling, name: 'Тим', requestId: randomUUID() }, 403)
    const events = await api(admin, 'admin')
    assert(events.events.some((e) => e.kind === 'roster'))
    assert(!JSON.stringify(events.events).includes(added.login))
    assert(!JSON.stringify(events.events).includes(created.credentials.password))
    for (const [login, count] of [
      ['assigned.teacher', 2],
      ['sosna.teacher', 0],
      ['sosna.parent1', 0],
    ])
      await transaction(pool, async (c) => {
        await c.query("SELECT set_config('mm.account',id::text,true) FROM accounts WHERE login=$1", [
          login,
        ])
        assert.equal((await c.query('SELECT FROM roster_receipts')).rowCount, count)
      })
  })

  await t.test('Отзыв последнего назначения исключает учителя из получателей урока', async () => {
    const author = await invite('exchange.author', 'teacher')
    const [source] = await api(author, 'builder', { kind: 'save', draft })
    const send = { kind: 'send', id: source.id, version: source.version, login: 'sosna.teacher' }
    await api(author, 'exchange', { ...send, login: 'ryabina.teacher' }, 409)
    const [sent] = await api(author, 'exchange', send)
    await api(author, 'exchange', { kind: 'revoke', id: sent.id })
    const roster = await api(director, 'admin')
    const peer = roster.accounts.find((account) => account.login === send.login)
    await api(director, 'admin', { op: 'account', id: peer.id, children: [], active: true })
    await api(all, 'session', undefined, 401)
    await api(author, 'exchange', send, 409)
    assert.deepEqual(await api(author, 'exchange', { kind: 'list' }), [])
  })

  await t.test('Перевыпуск пароля сохраняет второй фактор, отдельный сброс заменяет его', async () => {
    await manage('invite', 'sosna.director')
    await api(director, 'session', undefined, 401)
    const invitation = local('reset').code
    const stage = await api(null, 'activate', { code: invitation, password: randomUUID() }, 202)
    assert(stage.ticket && !stage.secret && !stage.uri)
    await manage('reset-mfa', 'sosna.director')
    await api(null, 'activate', { code: invitation, password: randomUUID() }, 400)
    const reset = await enroll(local('reset').code, 'director')
    await api(reset, 'admin')
    await api(reset, 'logout-all', {})
    await api(reset, 'session', undefined, 401)
  })
  assert.equal((await api(admin, 'session')).mfa, true)
})

test('Диагностика сбоя БД не содержит данных запроса или текста исключения', async (t) => {
  const marker = 'Вымышленная метка ' + randomUUID()
  const recorded = []
  t.mock.method(console, 'error', (...values) => recorded.push(values))
  const offline = await localApi(t, {
    connect: async () => {
      throw Object.assign(Error(marker), { code: '57P01' })
    },
  })
  const result = await offline(null, 'login', { login: marker, password: randomUUID() }, 503)
  assert.deepEqual(result, {})
  assert.deepEqual(recorded, [['PostgreSQL', '57P01']])
})
