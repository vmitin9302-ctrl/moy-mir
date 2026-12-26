import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5186', actionTimeout: 7000 },
  webServer: {
    command: process.env.PREVIEW
      ? 'pnpm start --port 5186 --strictPort'
      : 'pnpm dev --port 5186 --strictPort',
    url: 'http://127.0.0.1:5186',
  },
})
