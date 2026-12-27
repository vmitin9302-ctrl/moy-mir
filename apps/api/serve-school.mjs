import { fileURLToPath } from 'node:url'
import { startDelivery } from './notifications.ts'
import { createSchoolHost } from './static.mjs'
import { schoolApi } from './school.ts'
import { runtime } from '../../packages/database/connect.ts'
process.env.MM_SCHOOL = '1'
if (process.env.MM_TEST_DIR) {
  const { manage } = await import('../../packages/database/manage.ts')
  await manage('setup')
}
const pool = runtime()
const version = await pool.query(
  `SELECT to_regclass('platform_events') IS NOT NULL
     AND to_regclass('route_versions') IS NOT NULL
     AND to_regclass('communication_sets') IS NOT NULL
     AND to_regclass('roster_receipts') IS NOT NULL
     AND to_regclass('diary_versions') IS NOT NULL
     AND NOT EXISTS (
       SELECT FROM (VALUES
         ('exercise_plans','assistance'), ('exercise_plans','response'), ('exercise_plans','pace'),
         ('accounts','totp_secret'), ('accounts','temporary_until'), ('scheduled_lessons','grade'), ('school_closures','announced'),
         ('entries','lesson'), ('entries','cancelled_at'), ('route_goals','version'),
         ('private_messages','request_id')
       ) required(relation,attribute)
       WHERE NOT EXISTS (
         SELECT FROM pg_attribute
         WHERE attrelid=to_regclass(required.relation) AND attname=required.attribute AND NOT attisdropped
       )
     ) AS ready`,
)
if (!version.rows[0].ready) throw Error('Выполните pnpm db:setup')
const check = await pool.query(
  "SELECT bool_and(row_security_active(t::regclass)) AS rls FROM unnest(ARRAY['classes','roster_receipts','entries','diary_versions','route_goals','route_versions','route_updates','diary_files','specialist_notes','scheduled_lessons','school_closures','classbook_history','private_messages','notification_reads','notification_settings','push_devices','lesson_drafts','learner_preferences','personal_cards','lesson_revisions','lesson_shares','exercise_plans','exercise_reviews','communication_sets']) t",
)
if (!check.rows[0].rls) throw Error('Требуется роль PostgreSQL с активной защитой строк')
const server = createSchoolHost(
  pool,
  schoolApi(pool),
  fileURLToPath(new URL('../web/dist/', import.meta.url)),
)
const port = process.env.MM_TEST_DIR ? 5187 : Number(process.env.MM_PORT || 4174)
const host = process.env.MM_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1'
let stopDelivery,
  closing = false
server.listen(port, host, () => {
  console.log('Школьный сервер, порт', port)
  if (!closing) {
    stopDelivery = startDelivery(pool)
    process.send?.({ type: 'ready', port })
  }
})
function shutdown() {
  if (closing) return
  closing = true
  const drained = stopDelivery?.()
  server.close(async () => {
    await drained
    await pool.end()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 15000).unref()
}
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, shutdown)
if (process.send) {
  process.once('disconnect', shutdown)
  process.on('message', (message) => {
    if (message?.type === 'shutdown') shutdown()
  })
}
