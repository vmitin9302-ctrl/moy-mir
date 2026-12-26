import { readFile } from 'node:fs/promises'

const admin = new URL('postgresql://postgres@database:5432/school')
const name = process.env.MM_DB_NAME || 'school'
if (!/^(school|mm_restore_[0-9a-f]{20})$/.test(name)) throw Error('Неверное имя базы')
admin.pathname = '/' + name
const password = (await readFile('/run/secrets/db_password', 'utf8')).trim()
if (password.length < 24)
  throw Error('Используйте отдельный случайный пароль PostgreSQL не короче 24 символов')
admin.password = password
process.env.MM_ADMIN_URL = admin.href
if (process.argv[2] === 'migrate') {
  const { manage } = await import('../../packages/database/manage.ts')
  await manage('setup')
  if (process.env.MM_PUSH_SUBJECT) await import('../../apps/api/setup-push.mjs')
  const { publishRuntime } = await import('./runtime-files.mjs')
  await publishRuntime('.local', '/runtime', name, !!process.env.MM_PUSH_SUBJECT)
  console.log(
    'Схема готова. Временное приглашение администратора доступно только в закрытом томе admin.',
  )
} else if (process.argv[2] === 'account') {
  const { manage } = await import('../../packages/database/manage.ts')
  await manage(...process.argv.slice(3))
} else {
  await import('./backup.mjs')
}
