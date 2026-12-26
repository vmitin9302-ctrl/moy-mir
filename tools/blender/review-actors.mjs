import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { preview } from 'vite'
import { createHash, randomUUID } from 'node:crypto'

const [, , port, out, build] = process.argv
assert.ok(
  /^\d{4,5}$/.test(port) && out && build,
  'Specify the local preview port and directories for review frames and the Vite build',
)
process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
const server = await preview({
  root: 'apps/web',
  build: { outDir: resolve(build) },
  preview: { host: '127.0.0.1', strictPort: true, port: Number(port) },
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({
  viewport: { width: 1390, height: 824 },
  reducedMotion: 'no-preference',
})
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
const button = (name) => page.getByRole('button', { name, exact: true })
const actors = [
  'luchik',
  'tosha',
  'sonya',
  'plyusha',
  'pryg',
  'bip',
  'murchik',
  'shurshik',
  'iskorka',
  'ponya',
]
const reports = []
try {
  await page.goto('http://127.0.0.1:' + port)
  for (const label of ['Остров приключений', 'Остров спокойствия', 'Театр героев'])
    await button(label).click()
  const active = page.locator('.theatre-canvas[data-ready=true]')
  const heads = page.locator('.theatre-cast button')
  await heads.first().waitFor()
  assert.equal(await heads.count(), 10)
  for (const [i, actor] of actors.entries()) {
    const dir = resolve(out, actor)
    await mkdir(dir, { recursive: true })
    await heads.nth(i).click()
    await active.waitFor()
    await active.locator('canvas').waitFor()
    const clips = page.locator('[data-clip]')
    const count = await clips.count()
    assert.equal(count, i === 0 ? 23 : i === 1 ? 10 : 17)
    for (const clip of await clips.all()) {
      const id = await clip.getAttribute('data-clip')
      const title = await clip.innerText()
      await clip.click()
      await button('Пауза').waitFor()
      const slider = page.getByRole('slider', { name: 'Кадр движения' })
      const progress = await slider.evaluate((el) => {
        return new Promise((resolve, reject) => {
          const seen = []
          const start = performance.now()
          function sample() {
            const frame = el.valueAsNumber
            if (frame < seen.at(-1)) return reject(Error('unexpected rewind'))
            if (performance.now() - start > 18000) return reject(Error('stalled playback'))
            if (frame !== seen.at(-1)) seen.push(frame)
            if (frame === 48) resolve(seen)
            else requestAnimationFrame(sample)
          }
          sample()
        })
      })
      await button('Повторить').waitFor({ timeout: 18000 })
      assert.ok(progress.length > 1, actor + ' ' + id + ' no intermediate poses')
      assert.equal(await slider.inputValue(), '48')
      // Request all 49 slider positions and copy their WebGL framebuffer before the next compositing pass.
      const png = await slider.evaluate((el, tractor) => {
        const source = document.querySelector('.theatre-canvas canvas')
        const tile = 196
        const result = document.createElement('canvas')
        result.width = result.height = tile * 7
        const ctx = result.getContext('2d')
        ctx.fillStyle = '#fff5da'
        ctx.fillRect(0, 0, result.width, result.height)
        const side = Math.min(source.width, Math.round(source.height * (tractor ? 1.28 : 0.92)))
        const sy = tractor ? 0 : Math.round(source.height * 0.02)
        const sx = Math.floor((source.width - side) / 2)
        for (let f = 0; f < 49; f++) {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, f)
          el.dispatchEvent(new Event('input', { bubbles: true }))
          const x = (f % 7) * tile,
            y = Math.floor(f / 7) * tile
          const visible = Math.min(side, source.height)
          ctx.drawImage(
            source,
            sx,
            sy,
            side,
            visible,
            x,
            y + (tile * (1 - visible / side)) / 2,
            tile,
            (tile * visible) / side,
          )
        }
        return result.toDataURL('image/png').split(',')[1]
      }, actor === 'tosha')
      const image = sharp(Buffer.from(png, 'base64'))
      const { channels } = await image.stats()
      assert.ok(channels[0].stdev > 18, actor + ' ' + id + ' empty canvas')
      const pixels = await image.removeAlpha().raw().toBuffer()
      const hashes = new Set()
      const tile = 196,
        stride = 7 * tile * 3
      for (let f = 0; f < 49; f++) {
        const hash = createHash('sha256')
        const offset = Math.floor(f / 7) * tile * stride + (f % 7) * tile * 3
        for (let y = 0; y < tile; y++) {
          const start = offset + y * stride
          hash.update(pixels.subarray(start, start + tile * 3))
        }
        hashes.add(hash.digest('hex'))
      }
      assert.ok(hashes.size > 2, actor + ' ' + id + ' unchanged frames')
      await image.webp({ quality: 94 }).toFile(resolve(dir, id + '.webp'))
      if (id === 'wave') {
        await slider.press('Home')
        for (let k = 0; k < 16; k++) await slider.press('ArrowRight')
        await active.screenshot({ path: resolve(dir, 'wave.png') })
      }
      reports.push({ actor, id, title, frames: 49, distinct: hashes.size, played: progress.length })
      console.log(reports.length, actor, id)
    }
  }
  assert.equal(reports.length, 169)
  assert.deepEqual(errors, [])
  await writeFile(resolve(out, 'playback.json'), JSON.stringify(reports, null, 2) + '\n')
} finally {
  await browser.close()
  await server.close()
}
