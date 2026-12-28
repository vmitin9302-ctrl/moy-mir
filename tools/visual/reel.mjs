// Silent film of the actual 2D puppets. Render one frame per clock tick regardless of the display rate.
import { chromium } from '@playwright/test'
import { build } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { heroes } from '../../content/lessons/library.ts'
const output = process.argv[2] || 'test-results/paper-reel'
mkdirSync(output, { recursive: true })
const scenes = [
  ['farm', ['luchik', 'wave', 'clap'], ['tosha', 'drive', 'happy']],
  ['letters', ['sonya', 'think', 'point_right'], ['plyusha', 'look_left', 'surprise']],
  ['space', ['pryg', 'celebrate', 'look_right'], ['bip', 'look_left', 'wave']],
  ['forest', ['murchik', 'give_hint', 'happy'], ['shurshik', 'point_down', 'celebrate']],
  ['studio', ['iskorka', 'happy', 'goodbye'], ['ponya', 'think', 'goodbye']],
]
const [bundle] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'packages/character-system/puppet.ts', name: 'paper', formats: ['iife'] },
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
      const { drawActor, pose } = window.paper
      const actors = [330, 950]
      window.setScene = async ({ backdrop, parts }) => {
        const bg = new Image()
        bg.src = backdrop
        await bg.decode()
        window.paintFrame = (f) => {
          const t = f / 30
          c.drawImage(bg, -80, 0, 1440, 720)
          parts.forEach(([id, first, second], i) => {
            const action = t < 2 ? first : second
            const actor = pose(id, action, t % 2, t + 1.28 * i)
            const x = actors[i]
            c.save()
            c.translate(x, 568)
            c.scale(1.48, 1.48)
            c.beginPath()
            c.ellipse(0, 0, (id === 'tosha' ? 140 : 84) - actor.lift * 0.41, 10, 0, 0, Math.PI * 2)
            c.fillStyle = '#46264733'
            c.fill()
            drawActor(c, id, actor)
            c.restore()
            c.font = '900 38px Nunito'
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
    for (let i = 0; i < 120; i++) {
      if (process.argv.includes('--sample') && i !== 30 && i !== 90) continue
      const jpeg = await page.evaluate((f) => window.paintFrame(f), i)
      writeFileSync(
        join(output, String(120 * number + i).padStart(4, '0') + '.jpg'),
        Buffer.from(jpeg, 'base64'),
      )
    }
    console.log(world)
  }
} finally {
  await browser.close()
}
