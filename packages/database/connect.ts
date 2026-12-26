import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool, type PoolClient } from 'pg'

export function localDir() {
  const test = process.env.MM_TEST_DIR
  if (test && !/^school-test-[a-f0-9-]{36}$/.test(test)) throw Error('Invalid test directory')
  return resolve('.local', test ?? '')
}
export function runtime() {
  const url = process.env.MM_TEST_DIR ? undefined : process.env.MM_DATABASE_URL
  const pool = new Pool({
    connectionString: url || readFileSync(resolve(localDir(), 'postgres.url'), 'utf8').trim(),
    max: 8,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10000,
  })
  pool.on('error', () => console.error('PostgreSQL: соединение прервано'))
  return pool
}
export async function transaction<T>(pool: Pool, run: (c: PoolClient) => Promise<T>) {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const result = await run(c)
    await c.query('COMMIT')
    return result
  } catch (e) {
    await c.query('ROLLBACK')
    throw e
  } finally {
    c.release()
  }
}
