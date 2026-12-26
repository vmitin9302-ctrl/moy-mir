import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
process.env.MM_TEST_DIR ??= 'school-test-' + randomUUID()
export default defineConfig({
  testDir: '.',
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5187', actionTimeout: 5000 },
  webServer: {
    cwd: resolve('.'),
    command: 'pnpm school',
    url: 'http://127.0.0.1:5187/school',
    env: { MM_TEST_DIR: process.env.MM_TEST_DIR },
  },
})
