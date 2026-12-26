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
  "SELECT to_regclass('communication_sets') IS NOT NULL AND to_regclass('exercise_plans') IS NOT NULL AND to_regclass('scheduled_lessons') IS NOT NULL AND to_regclass('family_links') IS NOT NULL AND to_regclass('diary_versions') IS NOT NULL AND EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='accounts'::regclass AND attname='totp_secret') AND EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='scheduled_lessons'::regclass AND attname='grade') AND EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid='entries'::regclass AND attname='lesson') AND EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid='school_closures'::regclass AND attname='announced') AS ready",
)
if (!version.rows[0].ready) throw Error('Выполните pnpm db:setup')
const check = await pool.query(
  "SELECT bool_and(row_security_active(t::regclass)) AS rls FROM unnest(ARRAY['entries','diary_versions','route_goals','route_updates','diary_files','specialist_notes','scheduled_lessons','school_closures','classbook_history','private_messages','notification_reads','notification_settings','push_devices','lesson_drafts','learner_preferences','personal_cards','lesson_revisions','lesson_shares','exercise_plans','exercise_reviews','communication_sets']) t",
)
if (!check.rows[0].rls) throw Error('Требуется роль PostgreSQL с активной защитой строк')
const server = createSchoolHost(pool, schoolApi(pool))
const port = process.env.MM_TEST_DIR ? 5187 : Number(process.env.MM_PORT || 4174)
const host = process.env.MM_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1'
server.listen(port, host, () => {
  console.log('Школьный сервер, порт', port)
  startDelivery(pool)
})
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () => {
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 15000).unref()
  })
