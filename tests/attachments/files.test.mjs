import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Client } from 'pg'
import sharp from 'sharp'
import { attachment, prepareFiles } from '../../apps/api/attachments.ts'
import { diary } from '../../apps/api/diary.ts'

const note = {
  name: 'Упражнение.txt',
  mime: 'text/plain',
  base64: Buffer.from('Три яблока').toString('base64'),
}
test('Ограничения формата, размера и числа вложений', async () => {
  assert.deepEqual(await prepareFiles([]), [])
  for (const f of [
    { ...note, name: '../file.txt' },
    { ...note, name: 'open.exe.txt' },
    { ...note, mime: 'image/png' },
    { ...note, base64: '@@@' },
    { ...note, base64: Buffer.alloc(524289, 65).toString('base64') },
    { ...note, base64: Buffer.from('<html>').toString('base64') },
    {
      name: 'a.png',
      mime: 'image/png',
      base64: Buffer.from('89504e470d0a1a0a', 'hex').toString('base64'),
    },
  ])
    assert.equal(await prepareFiles([f]), undefined)
  assert.equal(await prepareFiles([note, note, note]), undefined)
  for (const format of ['jpeg', 'png']) {
    const image = await sharp({ create: { width: 5, height: 4, channels: 3, background: '#fff' } })
      .withMetadata()
      .toFormat(format)
      .toBuffer()
    const result = await prepareFiles([
      { name: 'a.' + format, mime: 'image/' + format, base64: image.toString('base64') },
    ])
    assert.equal(result.length, 1)
    const meta = await sharp(result[0].content).metadata()
    assert.equal(meta.format, format)
    assert.equal(meta.exif, undefined)
  }
})

test('Вложения наследуют видимость записи, школу и текущий доступ', async () => {
  const schema = 'test_files_' + randomUUID().replaceAll('-', '')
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
    for (const file of [
      '001_school',
      '002_admin',
      '003_diary',
      '004_mfa',
      '005_family',
      '006_routes',
      '007_attachments',
      '009_schedule',
      '010_classbook',
      '011_calendar',
      '013_messages',
      '014_lessons',
      '015_library',
      '016_notifications',
      '017_builder',
      '025_lifecycle',
    ]) {
      await db.query(
        readFileSync('packages/database/' + file + '.sql', 'utf8')
          .replaceAll('@schema', schema)
          .replaceAll('@runtime', schema),
      )
      if (file === '001_school')
        await db.query(
          "INSERT INTO schools(name) VALUES ('A'), ('B'); INSERT INTO pupils VALUES(1,0),(2,0)",
        )
    }
    await db.query(
      `INSERT INTO accounts(login,school,role) VALUES ('tea',1,'teacher'),('par',1,'parent'),('foreign',2,'parent'),('speech',1,'speech');
      INSERT INTO membership(account,school,child) VALUES (1,1,0),(2,1,0),(3,2,0),(4,1,0);
      SET LOCAL ROLE ` + schema,
    )
    const teacher = { id: 1, role: 'teacher', children: [0], school: 1 }
    const parent = { ...teacher, id: 2, role: 'parent' }
    const other = { ...parent, id: 3, school: 2 }
    const speech = { ...teacher, id: 4, role: 'speech' }
    const action = { child: 0, body: 'Счёт', kind: 'note', attachments: [note] }
    const posted = await diary(db, teacher, action)
    const [file] = posted.value[0].attachments
    assert.equal(file.name, note.name)
    assert.equal('base64' in file, false)
    assert.deepEqual((await attachment(db, parent, { id: file.id })).value, note)
    assert.equal((await attachment(db, other, { id: file.id })).status, 404)
    const staff = await diary(db, speech, { ...action, kind: 'tip', visibility: 'staff' })
    const id = staff.value[0].attachments[0].id
    assert.equal((await attachment(db, parent, { id })).status, 404)
    assert.equal((await attachment(db, teacher, { id })).status, 200)
    await db.query('UPDATE membership SET active=false WHERE account=2')
    assert.equal((await attachment(db, parent, { id: file.id })).status, 404)
    assert.equal((await db.query('SELECT * FROM diary_files')).rowCount, 0)
    assert.equal((await diary(db, teacher, { ...action, editId: posted.value[0].id })).status, 400)
  } finally {
    await db.query('ROLLBACK')
    await db.end()
  }
})
