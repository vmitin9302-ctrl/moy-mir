import { randomBytes, createHash } from 'node:crypto'
import { existsSync, readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool, type PoolClient } from 'pg'
import { localDir, transaction } from './connect.ts'

const secret = () => randomBytes(32).toString('base64url')
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const dir = localDir()
const test = process.env.MM_TEST_DIR
const blank = !test && process.env.MM_SEED !== 'demo'
const schema = test ? 'mm_' + test.slice(12).replaceAll('-', '') : 'moy_mir'
const role = schema + '_web'
const urlFile = resolve(dir, 'postgres.url')
const adminFile = resolve(dir, 'admin-invitations.json')
const keyFile = resolve(dir, 'mfa.key')
const teacherFile = resolve(dir, 'teacher-invitation.json')
const invitesFile = resolve(dir, 'invitations.json')

async function seed(c: PoolClient) {
  const invites = []
  if (blank) {
    await c.query("INSERT INTO schools(name) VALUES('Моя школа')")
    return []
  }
  for (const [slug, school] of [['sosna', 'Сосна'], ...(test ? [['ryabina', 'Рябина']] : [])]) {
    const { id } = (await c.query('INSERT INTO schools(name) VALUES($1) RETURNING id', [school])).rows[0]
    await c.query('INSERT INTO pupils VALUES($1,0),($1,1)', [id])
    for (const [kind, children] of [
      ['teacher', [0, 1]],
      ['parent', [0]],
      ['parent', [1]],
      ['expert', [0]],
    ] as const) {
      const login = slug + '.' + kind + (kind === 'parent' ? children[0] + 1 : '')
      const code = secret()
      const result = await c.query(
        "INSERT INTO accounts(login,school,role,invite_hash,invite_until) VALUES($1,$2,$3,$4,now()+interval '24 hours') RETURNING id",
        [login, id, kind, digest(code)],
      )
      for (const child of children)
        await c.query('INSERT INTO membership VALUES($1,$2,$3)', [result.rows[0].id, id, child])
      invites.push({ login, school, role: kind, children, code })
    }
  }
  return invites
}
export async function manage(
  action: string,
  login?: string,
  school?: string,
  kind?: string,
  scope?: string,
) {
  mkdirSync(dir, { recursive: true })
  const admin = process.env.MM_ADMIN_URL || readFileSync('.local/postgres-admin.url', 'utf8').trim()
  const pool = new Pool({ connectionString: admin, connectionTimeoutMillis: 5000 })
  try {
    await transaction(pool, async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [schema])
      const exists = (await c.query('SELECT 1 FROM pg_namespace WHERE nspname=$1', [schema])).rowCount
      if (!exists && action !== 'setup') throw Error('Сначала выполните pnpm db:setup')
      if (!exists) {
        const url = new URL(admin)
        url.username = role
        url.password = secret()
        await c.query("SET LOCAL password_encryption='scram-sha-256'")
        await c.query(
          `CREATE ROLE ${role} LOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT PASSWORD '${url.password}'`,
        )
        await c.query('CREATE SCHEMA ' + schema)
        await c.query('ALTER ROLE ' + role + ' SET search_path = ' + schema + ',pg_catalog')
        writeFileSync(urlFile + '.pending', url.href, { mode: 0o600 })
      }
      await c.query('SET LOCAL search_path = ' + schema + ',pg_catalog')
      if (action === 'setup') {
        await c.query(
          'CREATE TABLE IF NOT EXISTS migrations (version integer PRIMARY KEY,applied timestamptz DEFAULT now())',
        )
        if (!(await c.query('SELECT 1 FROM migrations WHERE version=1')).rowCount) {
          const sql = readFileSync('packages/database/001_school.sql', 'utf8')
          await c.query(sql.replaceAll('@schema', schema).replaceAll('@runtime', role))
          const invites = await seed(c)
          writeFileSync(invitesFile + '.pending', JSON.stringify(invites, null, 2), { mode: 0o600 })
          await c.query('INSERT INTO migrations(version) VALUES(1)')
        }
        for (const file of [
          '002_admin',
          '003_diary',
          '004_mfa',
          '005_family',
          '006_routes',
          '007_attachments',
          '008_specialist',
          '009_schedule',
          '010_classbook',
          '011_calendar',
          '012_history',
          '013_messages',
          '014_lessons',
          '015_library',
          '016_notifications',
          '017_builder',
          '018_cards',
          '019_exchange',
          '020_curriculum',
          '021_support',
          '022_card_sets',
          '023_practice',
          '024_events',
          '025_lifecycle',
          '026_message_receipts',
          '027_first_grade',
        ]) {
          const version = Number(file.slice(0, 3))
          if ((await c.query('SELECT 1 FROM migrations WHERE version=$1', [version])).rowCount) continue
          const sql = readFileSync('packages/database/' + file + '.sql', 'utf8')
          await c.query(sql.replaceAll('@schema', schema).replaceAll('@runtime', role))
          if (version === 2 && blank && !exists) await c.query('DELETE FROM classes WHERE school=1')
          if (version === 4) {
            const records = []
            for (const [login, kind, school] of [
              ['platform.admin', 'admin', 1],
              ['sosna.director', 'director', 1],
              ['ryabina.director', 'director', 2],
            ]) {
              if ((blank && kind !== 'admin') || (!test && school === 2)) continue
              const code = secret()
              await c.query(
                "INSERT INTO accounts(login,role,school,invite_hash,invite_until) VALUES($1,$2,$3,$4,now()+interval '24 hours')",
                [login, kind, school, digest(code)],
              )
              records.push({ login, role: kind, code })
            }
            writeFileSync(adminFile + '.pending', JSON.stringify(records, null, 2), { mode: 0o600 })
            if (!existsSync(keyFile))
              writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: 'wx' })
          }
          if (version === 27 && blank && !exists) {
            const code = secret()
            await c.query(
              "INSERT INTO accounts(school,role,login,invite_hash,invite_until) VALUES(1,'teacher','teacher',$1,now()+interval '7 days')",
              [digest(code)],
            )
            writeFileSync(teacherFile + '.pending', JSON.stringify({ login: 'teacher', code }), {
              mode: 0o600,
            })
          }
          await c.query('INSERT INTO migrations(version) VALUES($1)', [version])
        }
        if (!existsSync(keyFile) || readFileSync(keyFile).length !== 32)
          throw Error('Восстановите mfa.key из защищённой копии')
      } else if (action === 'disable' && login) {
        const row = await c.query(
          'UPDATE accounts SET active=false,password_hash=NULL,invite_hash=NULL,invite_until=NULL WHERE login=$1 RETURNING id',
          [login],
        )
        if (!row.rowCount) throw Error('Неизвестный логин')
        await c.query('DELETE FROM sessions WHERE account=$1', [row.rows[0].id])
        await c.query("INSERT INTO audit(account,event) VALUES($1,'disable')", [row.rows[0].id])
      } else if (['create', 'invite', 'enable', 'reset-mfa'].includes(action) && login) {
        if (action === 'create') {
          if (
            !/^[a-z0-9][a-z0-9._-]{2,63}$/.test(login) ||
            !kind ||
            !['teacher', 'expert', 'speech', 'psychologist', 'tutor', 'parent'].includes(kind) ||
            !scope ||
            !/^\d+(,\d+)*$/.test(scope)
          )
            throw Error('Неверный профиль')
          const profile = await c.query(
            'INSERT INTO accounts(login,school,role) SELECT $1,id,$2 FROM schools WHERE name=$3 RETURNING id,school',
            [login, kind, school],
          )
          if (!profile.rowCount) throw Error('Неизвестная школа')
          for (const child of scope.split(','))
            await c.query('INSERT INTO membership VALUES($1,$2,$3)', [
              profile.rows[0].id,
              profile.rows[0].school,
              Number(child),
            ])
        }
        if (action === 'enable') {
          const result = await c.query('UPDATE accounts SET active=true WHERE login=$1 AND NOT active', [
            login,
          ])
          if (!result.rowCount) throw Error('Профиль не отключён')
        }
        if (action === 'reset-mfa')
          await c.query('UPDATE accounts SET totp_secret=NULL,totp_last=NULL WHERE login=$1', [login])
        const code = secret()
        const row = await c.query(
          "UPDATE accounts SET invite_hash=$1,invite_until=now()+interval '24 hours',password_hash=NULL,temporary_until=NULL WHERE login=$2 AND active RETURNING id",
          [digest(code), login],
        )
        if (!row.rowCount) throw Error('Неизвестный логин')
        await c.query('DELETE FROM sessions WHERE account=$1', [row.rows[0].id])
        await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [row.rows[0].id, action])
        writeFileSync(resolve(dir, 'reset.json.pending'), JSON.stringify({ login, code }, null, 2), {
          mode: 0o600,
        })
      } else throw Error('Укажите команду setup или invite и логин')
    })
    if (action === 'disable') return
    for (const path of action === 'setup'
      ? [urlFile, invitesFile, adminFile, teacherFile]
      : [resolve(dir, 'reset.json')]) {
      if (existsSync(path + '.pending')) renameSync(path + '.pending', path)
    }
  } finally {
    await pool.end()
  }
}
