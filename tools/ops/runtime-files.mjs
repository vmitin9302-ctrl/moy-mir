import { readFile, writeFile, chmod, rename, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import assert from 'node:assert/strict'

// Only project application credentials into the read-only server volume.
// Recovery changes the database name without replacing the bootstrap connection.
export async function publishRuntime(source, target, name, push) {
  const url = new URL(await readFile(resolve(source, 'postgres.url'), 'utf8'))
  assert.equal(url.username, 'moy_mir_web')
  url.pathname = '/' + name
  const pool = new Pool({ connectionString: url.href, connectionTimeoutMillis: 5000 })
  try {
    const row = (
      await pool.query(
        "SELECT current_database() AS db, row_security_active('entries') AS active, count(*)::int AS visible FROM entries",
      )
    ).rows[0]
    assert.deepEqual(row, { db: name, active: true, visible: 0 })
  } finally {
    await pool.end()
  }
  const files = [['mfa.key', await readFile(resolve(source, 'mfa.key'))]]
  if (push) files.push(['push.json', await readFile(resolve(source, 'push.json'))])
  else
    await unlink(resolve(target, 'push.json')).catch((error) => {
      if (error.code !== 'ENOENT') throw error
    })
  files.push(['postgres.url', url.href])
  for (const [file, data] of files) {
    const dest = resolve(target, file)
    await writeFile(dest + '.tmp', data, { mode: 0o600 })
    await chmod(dest + '.tmp', 0o600)
    await rename(dest + '.tmp', dest)
  }
}
