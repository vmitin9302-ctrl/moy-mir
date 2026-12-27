// Disposable, isolated rehearsal with a newly initialised *private* PostgreSQL cluster.
// Does not read or write the application's credentials or connect to its database.
import { randomBytes } from 'node:crypto'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { createServer } from 'node:net'
import { Pool } from 'pg'
import assert from 'node:assert/strict'
import { publishRuntime } from './runtime-files.mjs'
import { createSchoolHost } from '../../apps/api/static.mjs'

if (process.env.MM_TEST_DIR) throw Error('Run outside the school test worker')
const base = resolve('.local')
mkdirSync(base, { recursive: true })
const temp = mkdtempSync(join(base, 'rehearsal-'))
const pg = join(temp, 'pg')
const password = randomBytes(32).toString('hex')
const auth = join(temp, 'password')
writeFileSync(auth, password, { mode: 0o600, flag: 'wx' })
const bind = createServer()
await new Promise((r) => bind.listen(0, '127.0.0.1', r))
const port = bind.address().port
await new Promise((r) => bind.close(r))
const url = new URL('postgresql://postgres@127.0.0.1:' + port + '/postgres')
url.password = password
const env = {
  ...process.env,
  MM_ADMIN_URL: url.href,
  MM_SEED: 'blank',
  MM_BACKUP_DIR: join(temp, 'backup'),
}
const tool = (name) => join(env.MM_PG_BIN || '', name + (process.platform === 'win32' ? '.exe' : ''))
const run = (file, args) =>
  execFileSync(file, args, {
    env,
    cwd: temp,
    stdio: file === tool('pg_ctl') ? 'ignore' : 'pipe',
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120000,
  })
cpSync('packages/database', join(temp, 'packages/database'), { recursive: true })
const setup = () => run(process.execPath, ['packages/database/cli.mjs', 'setup'])
run(tool('initdb'), [
  '-D',
  pg,
  '-U',
  'postgres',
  '-E',
  'UTF8',
  '--locale=C',
  '-A',
  'scram-sha-256',
  '--pwfile=' + auth,
])
run(tool('pg_ctl'), [
  '-D',
  pg,
  '-o',
  '-h 127.0.0.1 -p ' + port,
  '-l',
  join(temp, 'postgres.log'),
  '-w',
  'start',
])
try {
  setup()
  setup()
  const db = new Pool({ connectionString: url.href })
  try {
    const result = (
      await db.query(
        `SELECT (SELECT count(*)::int FROM moy_mir.accounts WHERE role='admin') AS admins,(SELECT count(*)::int FROM moy_mir.accounts WHERE role='teacher') AS teachers,(SELECT count(*)::int FROM moy_mir.pupils) AS pupils, (SELECT max(version) FROM moy_mir.migrations) AS version`,
      )
    ).rows[0]
    assert.equal(result.admins, 1)
    assert.equal(result.pupils, 0)
    assert.equal(result.teachers, 1)
    assert(result.version >= 27)
    const invites = JSON.parse(readFileSync(join(temp, '.local/admin-invitations.json'), 'utf8'))
    assert.deepEqual(
      invites.map((i) => i.login),
      ['platform.admin'],
    )
    console.log('Fresh setup', result)
    const origin = (process.env.MM_ORIGIN = 'https://school.example.invalid')
    process.env.MM_MONITOR_TOKEN = randomBytes(32).toString('hex')
    const host = createSchoolHost(db, (_, res) => res.writeHead(418).end())
    await new Promise((r) => host.listen(0, '127.0.0.1', r))
    try {
      const endpoint = 'http://127.0.0.1:' + host.address().port
      assert.equal((await fetch(endpoint + '/readyz')).status, 200)
      assert.equal((await fetch(endpoint + '/school')).status, 403)
      const { get } = await import('node:http')
      const check = (path, headers = {}) =>
        new Promise((ok, fail) => {
          get(endpoint + path, { headers: { Host: new URL(origin).host, ...headers } }, (r) => {
            r.resume()
            ok(r.statusCode)
          }).on('error', fail)
        })
      assert.equal(await check('/school'), 200)
      assert.equal(await check('/metrics'), 404)
      assert.equal(
        await check('/metrics', { Authorization: 'Bearer ' + process.env.MM_MONITOR_TOKEN }),
        200,
      )
      console.log('Host allowlist, readiness, metrics OK')
    } finally {
      await new Promise((r) => host.close(r))
    }
  } finally {
    await db.end()
  }
  const probe = run(process.execPath, [resolve('tools/ops/backup.mjs'), 'probe']).trim()
  console.log(probe)
  // Add records only to this rehearsal cluster after the blank install check.
  const marker = Buffer.from('Вложение · ' + randomBytes(128).toString('hex'), 'utf8')
  const original = new Pool({ connectionString: url.href, max: 1 })
  try {
    await original.query('SET search_path TO moy_mir,public')
    const school = (
      await original.query("INSERT INTO schools(name) VALUES('Проба восстановления') RETURNING id")
    ).rows[0].id
    const group = (
      await original.query("INSERT INTO classes(school,name) VALUES($1,'1 А') RETURNING id", [school])
    ).rows[0].id
    await original.query("INSERT INTO pupils(school,child,name,class_id) VALUES($1,0,'Тест',$2)", [
      school,
      group,
    ])
    const teacher = (
      await original.query(
        "INSERT INTO accounts(school,login,role) VALUES($1,'restore.test','teacher') RETURNING id",
        [school],
      )
    ).rows[0].id
    await original.query('INSERT INTO membership(account,school,child) VALUES($1,$2,0)', [
      teacher,
      school,
    ])
    const entry = (
      await original.query(
        "INSERT INTO entries(school,child,author,kind,body) VALUES($1,0,$2,'note','Копия до изменения') RETURNING id",
        [school, teacher],
      )
    ).rows[0].id
    await original.query(
      "INSERT INTO diary_files(entry,slot,name,mime,content) VALUES($1,1,'probe.txt','text/plain',$2)",
      [entry, marker],
    )
    await original.query(
      "INSERT INTO sessions(digest,account,expires,verified) VALUES($1,$2,now()+interval '1 hour',true)",
      [randomBytes(32).toString('hex'), teacher],
    )
  } finally {
    await original.end()
  }
  const populated = run(process.execPath, [resolve('tools/ops/backup.mjs'), 'backup']).trim()
  const name = populated.match(/moy-mir-[0-9TZ-]+-[0-9a-f]+[.]dump/)[0]
  // A separate corrupted copy must be refused. The original dump remains intact.
  const broken = name.replace(/[0-9a-f]{10}\.dump$/, () => randomBytes(5).toString('hex') + '.dump')
  const archive = join(env.MM_BACKUP_DIR, name)
  const damaged = join(env.MM_BACKUP_DIR, broken)
  const buf = readFileSync(archive)
  buf[buf.length - 1] ^= 1
  writeFileSync(damaged, buf, { flag: 'wx' })
  writeFileSync(damaged + '.json', readFileSync(archive + '.json'), { flag: 'wx' })
  assert.throws(
    () => run(process.execPath, [resolve('tools/ops/backup.mjs'), 'verify', broken]),
    (e) => e.status === 1 && e.stderr.includes('ERR_ASSERTION'),
  )
  const live = new Pool({ connectionString: url.href })
  try {
    await live.query("UPDATE moy_mir.entries SET body='Изменено после копирования'")
  } finally {
    await live.end()
  }
  const restored = run(process.execPath, [resolve('tools/ops/backup.mjs'), 'restore-copy', name])
  const copy = restored.match(/MM_DB_NAME=(mm_restore_[0-9a-f]{20})/)[1]
  const from = join(temp, '.local'),
    runtime = join(temp, 'runtime')
  mkdirSync(runtime)
  writeFileSync(join(from, 'push.json'), '{}')
  await publishRuntime(from, runtime, copy, true)
  assert.deepEqual((await import('node:fs')).readdirSync(runtime).sort(), [
    'mfa.key',
    'postgres.url',
    'push.json',
  ])
  assert.equal(new URL(readFileSync(join(runtime, 'postgres.url'), 'utf8')).pathname, '/' + copy)
  async function readBack(dbName, message, sessions) {
    const restricted = new Pool({
      connectionString: readFileSync(join(runtime, 'postgres.url'), 'utf8'),
    })
    const client = await restricted.connect()
    try {
      const {
        rows: [state],
      } = await client.query(
        'SELECT current_database() AS db, (SELECT count(*)::int FROM sessions) AS sessions,(SELECT count(*)::int FROM diary_files) AS files',
      )
      assert.deepEqual(state, { db: dbName, sessions, files: 0 })
      await client.query('BEGIN')
      await client.query(
        "SELECT set_config('mm.account',id::text,true) FROM accounts WHERE login='restore.test'",
      )
      const { rows } = await client.query(
        'SELECT body,content FROM entries JOIN diary_files ON diary_files.entry=entries.id',
      )
      assert.deepEqual(rows, [{ body: message, content: marker }])
      await client.query('ROLLBACK')
    } finally {
      client.release()
      await restricted.end()
    }
  }
  await readBack(copy, 'Копия до изменения', 0)
  await publishRuntime(from, runtime, 'postgres', false)
  await readBack('postgres', 'Изменено после копирования', 1)
  console.log('Damaged copy rejected, file bytes matched and recovered sessions revoked')
  assert.deepEqual((await import('node:fs')).readdirSync(runtime).sort(), ['mfa.key', 'postgres.url'])
  console.log('Recovery database activated and switched back, RLS and runtime files verified')
} finally {
  run(tool('pg_ctl'), ['-D', pg, '-m', 'fast', '-w', 'stop'])
}
