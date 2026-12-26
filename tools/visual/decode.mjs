// Decode every bundled track in a blank local Chrome profile. Only built-in
// public educational clips are in this index. Never request a school account.
import { readdirSync, readFileSync } from 'node:fs'
import { withDemo } from './demo.mjs'
import { strict as assert } from 'node:assert'
const dist = process.env.MM_DIST || 'apps/web/dist'
const files = readdirSync(dist + '/assets')
const index = JSON.parse(readFileSync('art/narration/index.json', 'utf8'))
const grouped = Object.groupBy(Object.values(index), (entry) => entry[0])
await withDemo(
  async (browser, origin) => {
    const page = await browser.newPage({ serviceWorkers: 'block' })
    await page.goto(origin + '/licenses.txt')
    const summary = []
    for (const [name, clips] of Object.entries(grouped)) {
      const file = files.find(
        (x) => x.startsWith(name + '-') && x.endsWith('.bin') && x.length === name.length + 13,
      )
      assert(file, name)
      const result = await page.evaluate(
        async ([file, clips]) => {
          const buffer = await (await fetch('/assets/' + file)).arrayBuffer()
          const decoder = new OfflineAudioContext(1, 1, 22050)
          const readings = []
          for (const [, offset, length, cues] of clips) {
            const wave = await decoder.decodeAudioData(buffer.slice(offset, offset + length))
            const samples = wave.getChannelData(0)
            let energy = 0
            for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i]
            readings.push({
              duration: wave.duration,
              delta: 1000 * wave.duration - (cues.at(-1) >>> 5),
              rms: Math.sqrt(energy / samples.length),
            })
          }
          return readings
        },
        [file, clips],
      )
      summary.push(...result)
    }
    const differences = summary.map((r) => Math.abs(r.delta)).sort((a, b) => a - b)
    const quantile = (q) => differences[Math.floor(differences.length * q)]
    const quiet = summary.filter((r) => r.rms < 0.001)
    console.log(
      JSON.stringify({
        browser: browser.version(),
        files: Object.keys(grouped).length,
        clips: summary.length,
        seconds: summary.reduce((a, r) => a + r.duration, 0),
        silent: quiet.length,
        p50: quantile(0.5),
        p95: quantile(0.95),
        p99: quantile(0.99),
        max: differences.at(-1),
      }),
    )
    assert.equal(quiet.length, 0)
    assert.equal(summary.length, Object.keys(index).length)
    assert(differences.at(-1) < 55, 'Длительность отличается более чем на два MP3-кадра')
    await page.close()
  },
  undefined,
  dist,
  Number(process.env.MM_DECODE_PORT || 5261),
)
