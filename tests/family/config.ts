import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/family',
  workers: 1,
  timeout: 90000,
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5196', actionTimeout: 7500 },
  webServer: {
    command: 'pnpm exec vite preview apps/family --host 127.0.0.1 --port 5196 --strictPort',
    cwd: process.cwd(),
    url: 'http://127.0.0.1:5196',
  },
})
