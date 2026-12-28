// Exercise packaged web contents without pretending to run Android or iOS.
import { chromium, webkit, expect } from '@playwright/test'
import { withDemo } from './demo.mjs'
import { library, worlds } from '../../content/lessons/library.ts'
import { resolve, join } from 'node:path'
import { readFileSync, readdirSync, mkdtempSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const mode = process.argv[2] || 'webkit'
const url = 'https://appassets.androidplatform.net'
const dist = resolve(process.env.MM_DIST || 'apps/web/dist')
const out = resolve(process.env.MM_MOBILE_OUT || 'test-results')
async function review(browser, entry, assets) {
  const page = await browser.newPage({
    isMobile: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(15000)
  const errors = []
  if (assets)
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url())
      if (
        u.origin !== url ||
        !/^\/(assets\/)?[a-zA-Z0-9._-]*$/.test(u.pathname) ||
        u.pathname.includes('..')
      ) {
        errors.push('unexpected ' + u.pathname)
        return route.abort()
      }
      return route.fulfill({ path: join(assets, u.pathname === '/' ? 'index.html' : u.pathname) })
    })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (mode !== 'webkit' && r.url().includes('/api/')) errors.push('API')
  })
  const tap = async (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).tap()
  const shot = (key) => page.screenshot({ path: join(out, mode + '-' + key + '.png'), fullPage: true })
  const lesson = library.find((l) => l.id === 'story')
  await page.goto(entry)
  await tap('Остров приключений')
  await tap('Пауза и настройки')
  await tap('Карточки общения')
  await tap('Да')
  await shot('cards')
  await tap('Закрыть карточки')
  await tap('Продолжить')
  await tap(worlds[lesson.worldId])
  await tap(lesson.title)
  await expect(page.locator('.pilot-world img')).toHaveCount(3)
  await expect(page.locator('canvas')).toHaveCount(0)
  await tap('Помоги мне')
  await expect(page.locator('.pilot .pi-feedback[role="status"]')).not.toBeEmpty()
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
    await shot(width)
  }
  await tap('Пауза и настройки')
  await tap('Выйти из урока')
  await tap('Назад')
  await tap(/^Учитель/)
  await tap('Все уроки')
  await expect(page.locator('[data-lesson]')).toHaveCount(100)
  await tap('Свернуть')
  if (mode !== 'webkit') {
    await tap('Назначить на дом')
    await expect(page.getByText('Домашнее задание', { exact: true }).first()).toBeVisible()
    await page.reload()
    await tap(/^Родитель/)
    await expect(page.getByText('Начать дома')).toBeVisible()
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mm:training:v1')).length), 1)
  }
  assert.deepEqual(errors, [])
  console.log(mode, browser.version(), 'OK', lesson.id, 'AAC, 390x844, 844x390, 100 lessons')
}
if (mode === 'webkit') await withDemo(review, webkit, dist, Number(process.env.MM_MOBILE_PORT || 5199))
else {
  const root = resolve(process.argv[3])
  let server, assets, browser
  try {
    if (mode === 'apk') {
      // Only pass the locally built APK that has just passed apksigner verify.
      const dir = mkdtempSync(resolve('.local/android/verify-'))
      const jar = (...args) =>
        execFileSync('jar', args, { cwd: dir, windowsHide: true, encoding: 'utf8' })
      const files = jar('tf', root)
        .trim()
        .split(/\r?\n/)
        .filter((name) => name.startsWith('assets/') && !name.endsWith('/'))
      assert(files.every((f) => /^assets\/(assets\/)?[a-zA-Z0-9_.-]+$/.test(f) && !f.includes('..')))
      // A complete set of voice packs can exceed Windows' command-line limit.
      for (let i = 0; i < files.length; i += 100) jar('xf', root, ...files.slice(i, i + 100))
      assets = join(dir, 'assets')
      const expected = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) =>
        f.isFile(),
      )
      assert.equal(expected.length, files.length)
      for (const f of files)
        assert(readFileSync(join(dir, f)).equals(readFileSync(join(dist, f.slice(7)))), f)
      console.log(files.length, 'assets identical to build')
    } else if (mode === 'web') {
      server = spawn(process.execPath, ['start.mjs'], {
        cwd: root,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'inherit'],
      })
      await Promise.race([
        once(server.stdout, 'data'),
        once(server, 'exit').then(() => {
          throw Error('host')
        }),
      ])
    } else throw Error('Use webkit, apk or web')
    browser = await chromium.launch({ channel: 'chrome' })
    await review(browser, assets ? url + '/' : 'http://127.0.0.1:4180/', assets)
  } finally {
    await browser?.close()
    server?.kill()
  }
}
