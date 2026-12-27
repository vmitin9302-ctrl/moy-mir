import { manage } from './manage.ts'
try {
  await manage(...process.argv.slice(2))
  console.log(
    process.argv[2] === 'setup'
      ? 'База готова. Первый вход учителя — .local/teacher-invitation.json. Служебные приглашения — .local/admin-invitations.json и .local/invitations.json'
      : process.argv[2] === 'disable'
        ? 'Профиль отключён. Сессии отозваны.'
        : 'Новый одноразовый код в .local/reset.json.',
  )
} catch (e) {
  console.error('Не удалось выполнить операцию PostgreSQL.', e.code ?? 'Проверьте параметры и логин.')
  process.exitCode = 1
}
