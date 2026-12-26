// Run on a trusted maintenance host. pg_dump never receives credentials in argv.
// Save just the installation schema, excluding unrelated databases and test tenants.
import { Pool } from 'pg'
import { createHash, randomBytes } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, writeFile, readdir, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'

const command = promisify(execFile)
const dir = resolve(process.env.MM_BACKUP_DIR || '.local/backups')
const format = /^moy-mir-[0-9TZ-]+-[a-f0-9]{10}\.dump$/
const admin = new URL(
  process.env.MM_ADMIN_URL ||
    (await readFile(process.env.MM_ADMIN_FILE || '.local/postgres-admin.url', 'utf8')).trim(),
)
const binary = (tool) =>
  join(process.env.MM_PG_BIN || '', tool + (process.platform === 'win32' ? '.exe' : ''))
const main = new Pool({ connectionString: admin.href, max: 1, connectionTimeoutMillis: 7000 })
async function pg(tool, args, db = admin) {
  const env = {
    ...process.env,
    PGDATABASE: decodeURIComponent(db.pathname.slice(1)),
    PGHOST: db.hostname,
    PGPORT: db.port || '5432',
    PGUSER: decodeURIComponent(db.username),
    PGPASSWORD: decodeURIComponent(db.password),
  }
  for (const name of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey'])
    if (db.searchParams.has(name)) env['PG' + name.toUpperCase()] = db.searchParams.get(name)
  delete env.MM_ADMIN_URL
  await command(binary(tool), ['--no-password', ...args], {
    env,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  })
}
async function hash(path) {
  const h = createHash('sha256')
  for await (const chunk of createReadStream(path)) h.update(chunk)
  return h.digest('hex')
}
async function counts(db) {
  const tables = (
    await db.query("SELECT tablename FROM pg_tables WHERE schemaname='moy_mir' ORDER BY tablename")
  ).rows
  assert(tables.length >= 10)
  const result = {}
  for (const { tablename } of tables) {
    assert.match(tablename, /^[a-z_0-9]+$/)
    result[tablename] = (
      await db.query('SELECT count(*)::text AS n FROM moy_mir.' + tablename)
    ).rows[0].n
  }
  return result
}
async function backup() {
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const name =
    'moy-mir-' +
    new Date().toISOString().replace(/[:.]/g, '-') +
    '-' +
    randomBytes(5).toString('hex') +
    '.dump'
  const path = join(dir, name)
  const client = await main.connect()
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const snapshot = (await client.query('SELECT pg_export_snapshot() AS id')).rows[0].id
    const rows = await counts(client)
    await pg('pg_dump', [
      '--format=custom',
      '--schema=moy_mir',
      '--snapshot=' + snapshot,
      '--file=' + path + '.part',
    ])
    await pg('pg_restore', ['--list', path + '.part'])
    const meta = { sha256: await hash(path + '.part'), rows }
    await writeFile(path + '.json', JSON.stringify(meta), { flag: 'wx', mode: 0o600 })
    await rename(path + '.part', path)
    console.log('Архив создан', name, Object.keys(rows).length, 'таблиц')
    return name
  } finally {
    await client.query('ROLLBACK')
    client.release()
  }
}
async function verify(name, keepCopy = false) {
  assert.match(name, format)
  const path = join(dir, name),
    meta = JSON.parse(await readFile(path + '.json', 'utf8'))
  assert.equal(await hash(path), meta.sha256)
  const db = 'mm_restore_' + randomBytes(10).toString('hex')
  let preserved = false
  const target = new URL(admin)
  target.pathname = '/' + db
  // No server is ever started against the copy. Never allow an existing database name here.
  await main.query('CREATE DATABASE ' + db + ' TEMPLATE template0')
  const check = new Pool({ connectionString: target.href, connectionTimeoutMillis: 7000 })
  try {
    await pg('pg_restore', ['-d', db, '--single-transaction', '--exit-on-error', path], target)
    assert.deepEqual(await counts(check), meta.rows)
    const state = await check.query('SELECT max(version) AS revision FROM moy_mir.migrations')
    const client = await check.connect()
    try {
      await client.query('BEGIN')
      await client.query('SET LOCAL ROLE moy_mir_web')
      const result = await client.query(
        "SELECT row_security_active('moy_mir.entries') AS rls, (SELECT count(*) FROM moy_mir.entries) AS exposed",
      )
      assert.equal(result.rows[0].rls, true)
      assert.equal(Number(result.rows[0].exposed), 0)
      await client.query('ROLLBACK')
    } finally {
      client.release()
    }
    if (keepCopy) {
      // No session cookie issued before recovery is allowed to log into the clone.
      await check.query('DELETE FROM moy_mir.sessions')
      preserved = true
      console.log('MM_DB_NAME=' + db)
    }
    console.log(
      'Восстановление проверено',
      name,
      Object.keys(meta.rows).length,
      'таблиц, версия',
      state.rows[0].revision,
      'RLS активна',
    )
  } finally {
    await check.end()
    if (!preserved) await main.query('DROP DATABASE ' + db)
  }
}
async function retain() {
  const keep = Number(process.env.MM_BACKUP_KEEP || 30)
  assert(Number.isInteger(keep) && keep >= 3 && keep <= 10000)
  const items = (await readdir(dir))
    .filter((name) => format.test(name))
    .sort()
    .reverse()
  for (const name of items.slice(keep)) {
    await unlink(join(dir, name))
    await unlink(join(dir, name + '.json'))
  }
}
process.umask(0o077)
try {
  const action = process.argv[2] ?? 'backup'
  if (action === 'verify') await verify(process.argv[3])
  else if (action === 'restore-copy') await verify(process.argv[3], true)
  else if (action === 'probe') await verify(await backup())
  else if (action === 'backup') await backup()
  else if (action === 'schedule') {
    for (;;) {
      try {
        await verify(await backup())
        await retain()
        await writeFile(join(dir, '.verified'), new Date().toISOString(), { mode: 0o600 })
      } catch (e) {
        console.error('Сбой резервирования', e.code || 'check')
      }
      await new Promise((resolve) => setTimeout(resolve, 86400000))
    }
  } else throw Error('Команда не поддерживается')
} catch (e) {
  console.error(
    'Ошибка резервирования',
    e.code ?? 'check',
    e.cmd?.split(' ')[0]?.split(/[\\/]/).pop() ?? '',
  )
  process.exitCode = 1
} finally {
  await main.end()
}
