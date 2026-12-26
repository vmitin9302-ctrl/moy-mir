import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { chromium } from '@playwright/test'

// Never film an existing browser profile or an installation with school records.
export async function withDemo(run, engine = chromium, directory = 'apps/web/dist', port = 5199) {
  process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
  process.env.MM_SCHOOL = '0'
  const server = await preview({
    root: 'apps/web',
    build: { outDir: resolve(directory) },
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  try {
    const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
    try {
      await run(browser, 'http://127.0.0.1:' + port + '/')
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}
