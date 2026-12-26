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
        'SELECT (SELECT count(*)::int FROM moy_mir.accounts) AS admins,(SELECT count(*)::int FROM moy_mir.pupils) AS pupils, (SELECT max(version) FROM moy_mir.migrations) AS version',
      )
    ).rows[0]
    assert.equal(result.admins, 1)
    assert.equal(result.pupils, 0)
    assert(result.version >= 22)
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
  const name = probe.match(/moy-mir-[0-9TZ-]+-[0-9a-f]+[.]dump/)[0]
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
  await publishRuntime(from, runtime, 'postgres', false)
  assert.deepEqual((await import('node:fs')).readdirSync(runtime).sort(), ['mfa.key', 'postgres.url'])
  console.log('Recovery database activated and switched back, RLS and runtime files verified')
} finally {
  run(tool('pg_ctl'), ['-D', pg, '-m', 'fast', '-w', 'stop'])
}
