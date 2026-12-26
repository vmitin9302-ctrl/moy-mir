import { randomUUID } from 'node:crypto'
import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5186', actionTimeout: 7000 },
  webServer: {
    env: { MM_TEST_DIR: 'school-test-' + randomUUID() },
    command: process.env.PREVIEW
      ? 'pnpm start --port 5186 --strictPort --bypass-lock'
      : 'pnpm dev --port 5186 --strictPort',
    url: 'http://127.0.0.1:5186',
  },
})
