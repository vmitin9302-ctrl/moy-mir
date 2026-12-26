import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Client } from 'pg'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { calendar } from '../../apps/api/calendar.ts'
import { schedule } from '../../apps/api/schedule.ts'
import { lessonDates } from '../../packages/contracts/calendar.ts'

test('Серия сохраняет шаг и количество при переходе через зимние каникулы', () => {
  const blocked = [{ from: '2026-12-31', to: '2027-01-21' }]
  assert.deepEqual(lessonDates('2026-12-31', 3, 2, blocked), ['2027-01-28', '2027-02-11', '2027-02-25'])
  assert.deepEqual(lessonDates('2026-12-31', 1, 1, blocked), [])
})

test('Календарь, ограничения директора и перенос группы в тестовой схеме PostgreSQL', async () => {
  const schema = 'cal_' + randomUUID().replaceAll('-', '')
  const db = new Client({
    connectionString:
      process.env.MM_ADMIN_URL || readFileSync('.local/postgres-admin.url', 'utf8').trim(),
  })
  await db.connect()
  try {
    await db.query('BEGIN')
    await db.query(
      'CREATE ROLE ' +
        schema +
        ' NOLOGIN; CREATE SCHEMA ' +
        schema +
        '; SET LOCAL search_path=' +
        schema +
        ',pg_catalog;',
    )
    for (const file of ['001_school', '002_admin', '009_schedule', '010_classbook', '011_calendar']) {
      await db.query(
        readFileSync('packages/database/' + file + '.sql', 'utf8')
          .replaceAll('@schema', schema)
          .replaceAll('@runtime', schema),
      )
      if (file === '001_school')
        await db.query(
          "INSERT INTO schools(name) VALUES ('A'), ('B'); INSERT INTO pupils VALUES (1,0),(1,1),(2,0)",
        )
    }
    await db.query(
      `INSERT INTO accounts(login,school,role) VALUES ('head',1,'director'),('teach',1,'teacher'),('family',1,'parent'),('other',2,'director');
    INSERT INTO membership(account,school,child) VALUES(2,1,0),(2,1,1),(3,1,0);
    SET LOCAL ROLE ` + schema,
    )
    const head = { role: 'director', id: 1, school: 1, children: [] }
    const teacher = { role: 'teacher', id: 2, school: 1, children: [0, 1] }
    const parent = { role: 'parent', id: 3, school: 1, children: [0] }
    const other = { role: 'director', id: 4, school: 2, children: [] }
    const add = { kind: 'add', type: 'vacation', name: 'Break', from: '2030-01-08', to: '2030-01-15' }
    const lesson = {
      kind: 'create',
      child: 0,
      title: 'Reading',
      room: '1',
      date: '2030-01-08',
      start: '10:00',
      minutes: 30,
    }
    assert.equal((await calendar(db, teacher, add)).status, 403)
    assert.equal((await calendar(db, head, { ...add, from: '2030-02-30' })).status, 400)
    const {
      value: [period],
    } = await calendar(db, head, add)
    assert.equal((await calendar(db, head, add)).status, 409)
    assert.deepEqual((await calendar(db, other)).value, [])
    assert.equal((await db.query('SELECT * FROM school_closures')).rowCount, 0)
    assert.equal((await calendar(db, other, { kind: 'remove', id: period.id })).status, 404)
    assert.deepEqual((await calendar(db, parent)).value, [period])
    assert.equal((await schedule(db, teacher, lesson)).status, 409)
    const series = await schedule(db, teacher, {
      ...lesson,
      date: '2030-01-01',
      count: 3,
      children: [0, 1],
    })
    assert.deepEqual(
      series.value.filter((x) => x.child === 0).map((x) => x.date),
      ['2030-01-01', '2030-01-22', '2030-01-29'],
    )
    const id = series.value[0].id
    assert.equal(
      (await schedule(db, teacher, { ...lesson, kind: 'edit', id, version: 1, following: true })).status,
      409,
    )
    assert.equal(
      (await calendar(db, head, { ...add, from: '2030-01-29', to: '2030-01-29' })).status,
      409,
    )
    assert.equal(
      (await calendar(db, other, { ...add, from: '2030-01-29', to: '2030-01-29' })).status,
      200,
    )
    assert.equal((await calendar(db, head, { kind: 'remove', id: period.id })).status, 200)
    assert.equal((await schedule(db, teacher, lesson)).status, 200)
  } finally {
    await db.query('ROLLBACK')
    await db.end()
  }
})
