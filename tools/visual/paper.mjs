// Repaint the static sheets with the same functions as the interactive characters.
import { chromium } from '@playwright/test'
import { build } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import sharp from 'sharp'
import { toys } from '../../packages/contracts/scenery.ts'
import { heroes, worlds } from '../../content/lessons/library.ts'
const [bundle] = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/visual/storybook.ts', name: 'book', formats: ['iife'] } },
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.output[0].code })
  async function render(mode, id, w, h, action = 'idle', t = 1) {
    const frame = await page.evaluate(
      async ({ mode, id, w, h, action, t }) => {
        const { drawActor, pose } = window.book
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const c = canvas.getContext('2d')
        if (mode === 'cast') {
          c.translate(w / 2, h * 0.972)
          const k = Math.min(w / 343, h / (id === 'pryg' ? 377 : 355))
          c.scale(k, k)
          drawActor(c, id, pose(id, action, t, t, true))
        } else if (mode === 'islets') {
          c.scale(w / 280, h / 184)
          c.translate(140, 132)
          window.book.drawIslet(c, id)
        } else {
          const { paint } = window.book
          paint(c, mode, id, w, h)
        }
        return canvas.toDataURL()
      },
      { mode, id, w, h, action, t },
    )
    const file = 'art/paper/' + mode + '/' + id + (action === 'idle' ? '' : '-' + action) + '.webp'
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(
      file,
      await sharp(Buffer.from(frame.split(',')[1], 'base64'))
        .webp({ quality: 94, alphaQuality: 100 })
        .toBuffer(),
    )
  }
  for (const id of Object.keys(worlds)) await render('islets', id, 700, 460)
  if (!process.argv.includes('--islets')) {
    for (const id of Object.keys(heroes)) {
      await render('cast', id, 500, 530)
      for (const clip of ['wave', 'happy', 'think']) await render('cast', id, 440, 464, clip, 0.91)
    }
    for (const id of Object.keys(worlds)) await render('places', id, 1600, 800)
    for (const id of Object.keys(toys)) await render('toys', id, 360, 360)
    await render('cover', 'welcome', 1640, 900)
  }
} finally {
  await browser.close()
}
