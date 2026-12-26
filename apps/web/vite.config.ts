import { defineConfig } from 'vite'
import { schoolApi, accounts } from '../api/school.ts'
import { demo } from '../api/demo.ts'
import { offline } from '../../packages/offline/plugin.ts'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
function middleware() {
  const dir = resolve(
    process.cwd(),
    '.local',
    /^school-test-[a-f0-9-]{36}$/.test(process.env.MM_TEST_DIR ?? '') ? process.env.MM_TEST_DIR! : '',
  )
  mkdirSync(dir, { recursive: true })
  if (process.env.MM_SCHOOL === '1')
    return schoolApi(resolve(dir, 'schools.sqlite'), accounts(dir)).handle
  return demo(resolve(dir, 'journal.sqlite'))
}
export default defineConfig({
  server: {
    host: '127.0.0.1',
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] },
  },
  plugins: [
    offline(),
    {
      name: 'local-demo',
      configureServer(server) {
        server.middlewares.use(middleware())
      },
      configurePreviewServer(server) {
        server.middlewares.use(middleware())
      },
    },
  ],
})
