// Accept only selected numeric measurements. Browser diagnostics, URLs, local
// paths and process details are deliberately left out of the published reports.
import { library } from '../../content/lessons/library.ts'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const input = process.argv[2] || 'test-results/logs'
const lines = (file) =>
  readFileSync(join(input, file + '.log'), 'utf8')
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
const rows = (file) =>
  lines(file)
    .filter((l) => l.startsWith('{"'))
    .map((l) => JSON.parse(l))
const round = (n) => Math.round(n * 1000) / 1000
function fields(row, names) {
  return Object.fromEntries(
    names.split(' ').map((key) => {
      assert(Number.isFinite(row[key]), key)
      return [key, round(row[key])]
    }),
  )
}
const dest = 'docs/pilot/'
mkdirSync(dest, { recursive: true })
const save = (name, value) => writeFileSync(dest + name + '.json', JSON.stringify(value, null, 2) + '\n')
function sample(row) {
  assert(library.some((l) => l.id === row.id))
  assert(['auto', 'low'].includes(row.mode))
  assert(
    row.live === 1 &&
      row.frames > 0 &&
      row.screen.length === 2 &&
      row.screen.every(Number.isSafeInteger),
  )
  return {
    id: row.id,
    mode: row.mode,
    screen: row.screen,
    ...fields(row, 'startup duration frames fps p95 max live'),
  }
}
function stats(sample, key) {
  const v = sample.map((r) => r[key]).sort((a, b) => a - b)
  return {
    min: v[0],
    mean: round(v.reduce((a, b) => a + b, 0) / v.length),
    median: round((v[49] + v[50]) / 2),
    p95: v[94],
    max: v[99],
  }
}
const all = rows('perf-all')
const summary = {}
for (const mode of ['auto', 'low']) {
  const tests = all.filter((r) => r.mode === mode && r.id).map(sample)
  assert.deepEqual(
    tests.map((r) => r.id),
    library.map((item) => item.id),
  )
  summary[mode] = Object.fromEntries(
    ['fps', 'startup', 'max', 'p95'].map((key) => [key, stats(tests, key)]),
  )
}
const end = all
  .filter((r) => r.lessons)
  .map((row) =>
    fields(row, 'lessons created lost canvases usedSize backingStorageSize nodes jsEventListeners'),
  )
assert.equal(end.length, 2)
for (const f of end) assert(f.created === f.lost && f.canvases === 0 && f.lessons === 100)
const detail = rows('detail').map((r) => {
  assert(['harvest', 'shapes'].includes(r.lesson))
  assert(['low', 'auto', 'medium', 'high'].includes(r.mode))
  assert(r.paused === 0 && r.duration >= 6000 && r.drawingBuffer.every(Number.isSafeInteger))
  return {
    lesson: r.lesson,
    mode: r.mode,
    drawingBuffer: r.drawingBuffer,
    ...fields(r, 'ms duration frames fps p95ms heap workingSet dedicated shared max3DPercent paused'),
  }
})
assert.equal(new Set(detail.map((r) => r.lesson + '-' + r.mode)).size, 8)
save('measurements', {
  detail,
  viewport: [1366, 768],
  units:
    'startup, duration, p95, max, ms and p95ms in milliseconds. Memory in bytes. End snapshots in run order low, auto.',
  summary,
  end,
  results: all.filter((r) => r.id).map(sample),
  additional: rows('perf-repeat')
    .filter((r) => r.id)
    .map(sample),
})
const speech = lines('speaking')
  .filter((l) => /^(fox|tractor) /.test(l))
  .map((line) => {
    const [actor, take, voices] = line.split(' ')
    const events = JSON.parse(line.slice(line.indexOf('[')))
    assert(events[0].type === 'start' && events.at(-1).type === 'end')
    return {
      actor,
      take: Number(take),
      localVoices: Number(voices),
      events: events.map((e) => {
        assert(['boundary', 'start', 'end'].includes(e.type))
        return { type: e.type, ...fields(e, 'ms index') }
      }),
    }
  })
assert.equal(speech.length, 4)
save('speech', speech)
console.log(summary)
if (!process.argv.includes('--partial')) {
  function endurance(file, minimum) {
    const raw = lines(file)
    const samples = rows(file).map((r) =>
      fields(
        r,
        'elapsed rounds usedSize backingStorageSize nodes jsEventListeners created lost canvases errors',
      ),
    )
    assert(raw.at(-1).startsWith('complete ') && samples.at(-1).elapsed >= minimum)
    assert(samples.every((s) => s.created === s.lost && !s.canvases && !s.errors))
    const start = new Date(raw[0].split(' ')[1]).toISOString(),
      finish = new Date(raw.at(-1).split(' ')[1]).toISOString()
    return { start, finish, samples }
  }
  const sizes = ['layouts-live', 'layouts-quiet'].map((file) =>
    fields(rows(file).at(-1), 'views lessons hits failures'),
  )
  assert(sizes.every((s) => s.views === 600 && s.lessons === 100 && !s.failures))
  save('stability', {
    units: 'Elapsed time in ms. Heap sizes in bytes.',
    hours: { hour: endurance('hour', 3600000), 'workshop-hour': endurance('workshop-hour', 3600000) },
    rapid: endurance('rapid', 360000),
    layouts: { live: sizes[0], still: sizes[1] },
  })
  console.log('Completed two hours, rapid switching and both layout passes')
}
