import { preview } from 'vite'
import { schoolApi } from './school.ts'
import { runtime } from '../../packages/database/connect.ts'
process.env.MM_SCHOOL = '1'
if (process.env.MM_TEST_DIR) {
  const { manage } = await import('../../packages/database/manage.ts')
  await manage('setup')
}
const pool = runtime()
const check = await pool.query("SELECT row_security_active('entries') AS rls")
if (!check.rows[0].rls) throw Error('Требуется роль PostgreSQL с активной защитой строк')
const server = await preview({
  root: 'apps/web',
  preview: {
    host: '127.0.0.1',
    port: process.env.MM_TEST_DIR ? 5187 : 4174,
    strictPort: true,
    cors: false,
  },
  plugins: [
    {
      name: 'school-api',
      configurePreviewServer(server) {
        server.middlewares.use(schoolApi(pool))
      },
    },
  ],
})
server.printUrls()
