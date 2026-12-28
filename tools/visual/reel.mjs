// Silent film of the actual 2D puppets. Render one frame per clock tick regardless of the display rate.
import { chromium } from '@playwright/test'
import { build } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { heroes } from '../../content/lessons/library.ts'
const output = process.argv[2] || 'test-results/paper-reel'
mkdirSync(output, { recursive: true })
const scenes = [
  ['farm', 'luchik', 'tosha'],
  ['letters', 'sonya', 'plyusha'],
  ['space', 'pryg', 'bip'],
  ['sea', 'murchik', 'shurshik'],
  ['forest', 'iskorka', 'ponya'],
]
const frames = 300
const [bundle] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'packages/character-system/vignette.ts', name: 'paper', formats: ['iife'] },
  },
})
const data = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64')
const font = data(
  'node_modules/@fontsource-variable/nunito/files/nunito-cyrillic-wght-normal.woff2',
  'font/woff2',
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.output[0].code })
  await page.evaluate(
    async ({ font, heroes }) => {
      const nunito = new FontFace('Nunito', 'url(' + font + ')', { weight: '200 1000' })
      document.fonts.add(await nunito.load())
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      const c = canvas.getContext('2d', { alpha: false })
      const { paintScene, scenePose } = window.paper
      const actors = [330, 950]
      window.setScene = async ({ backdrop, parts }) => {
        const bg = new Image()
        bg.src = backdrop
        await bg.decode()
        window.paintFrame = (f) => {
          const t = f / 30
          c.drawImage(bg, -80, 0, 1440, 720)
          parts.forEach((id, i) => {
            const x = actors[i]
            const clock = t + (i === 0 ? 0.43 : -0.43) * Math.sin((t * Math.PI) / 10)
            const { rig, guest } = scenePose(id, clock)
            c.save()
            c.translate(x, 568)
            const k = id === 'pryg' ? 1.39 : 1.53
            c.scale(k, k)
            paintScene(c, id, rig, guest)
            c.restore()
            c.font = '900 41px Nunito'
            c.textAlign = 'center'
            const name = heroes[id]
            const width = Math.ceil(c.measureText(name).width) + 74
            c.fillStyle = '#51284326'
            c.beginPath()
            c.roundRect(x - width / 2, 607, width, 66, 33)
            c.fill()
            c.fillStyle = '#fffef5'
            c.beginPath()
            c.roundRect(x - width / 2, 603, width, 66, 33)
            c.fill()
            c.fillStyle = '#18394d'
            c.fillText(name, x, 648)
          })
          return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
        }
      }
    },
    { font, heroes },
  )
  for (const [number, [world, ...parts]] of scenes.entries()) {
    const backdrop = data('art/paper/places/' + world + '.webp', 'image/webp')
    await page.evaluate((x) => window.setScene(x), { backdrop, parts })
    for (let i = 0; i < frames; i++) {
      if (process.argv.includes('--sample') && ![20, 87, 129, 199, 254].includes(i)) continue
      const jpeg = await page.evaluate((f) => window.paintFrame(f), i)
      writeFileSync(
        join(output, String(frames * number + i).padStart(4, '0') + '.jpg'),
        Buffer.from(jpeg, 'base64'),
      )
    }
    console.log(world)
  }
} finally {
  await browser.close()
}
