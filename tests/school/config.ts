import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
process.env.MM_TEST_DIR ??= 'school-test-' + randomUUID()
if (!/^school-test-[a-f0-9-]{36}$/.test(process.env.MM_TEST_DIR)) {
  throw new Error('Для школьных тестов нужен отдельный каталог school-test-<UUID>.')
}
export default defineConfig({
  workers: 1,
  testDir: '.',
  outputDir: resolve('test-results', 'school-run'),
  timeout: 90000,
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5187', actionTimeout: 8000 },
  webServer: {
    cwd: resolve('.'),
    command: 'pnpm school',
    url: 'http://127.0.0.1:5187/school',
    env: { MM_TEST_DIR: process.env.MM_TEST_DIR },
  },
})
