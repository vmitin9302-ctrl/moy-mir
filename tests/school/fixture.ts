import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
export async function createSchool(school: string, withGroup = false) {
  const dir = process.env.MM_TEST_DIR
  if (!dir || !/^school-test-[a-f0-9-]{36}$/.test(dir)) throw Error('Нужна отдельная тестовая школа')
  const { manage } = await import('../../packages/database/manage.ts')
  const { Pool } = await import('pg')
  const { transaction } = await import('../../packages/database/connect.ts')
  // The application role cannot insert schools. Only the isolated test owner
  // can prepare an additional tenant to check separation of old records.
  const pool = new Pool({
    connectionString:
      process.env.MM_ADMIN_URL || readFileSync('.local/postgres-admin.url', 'utf8').trim(),
  })

  try {
    await transaction(pool, async (c) => {
      await c.query('SET LOCAL search_path=mm_' + dir.slice(12).replaceAll('-', '') + ',pg_catalog')
      const organization = await c.query('INSERT INTO schools(name) VALUES ($1) RETURNING id', [school])
      const id = organization.rows[0].id
      const group = await c.query('INSERT INTO classes(school,name) VALUES ($1,$2) RETURNING id', [
        id,
        '1 А',
      ])
      await c.query('INSERT INTO pupils(school,child,name,class_id) VALUES ($1,0,$2,$3)', [
        id,
        'Даша',
        group.rows[0].id,
      ])
      if (withGroup)
        await c.query('INSERT INTO pupils(school,child,name,class_id) VALUES ($1,1,$2,$3)', [
          id,
          'Илья',
          group.rows[0].id,
        ])
    })
  } finally {
    await pool.end()
  }
  return async (login: string, role: string, scope = '0') => {
    await manage('create', login, school, role, scope)
    const invite = JSON.parse(readFileSync(resolve('.local', dir, 'reset.json'), 'utf8'))
    if (invite.login !== login) throw Error('Приглашение относится к другому логину')
    return invite.code as string
  }
}
