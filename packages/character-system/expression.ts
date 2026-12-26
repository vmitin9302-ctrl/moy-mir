export type SpeechWord = {
  index: number
  text: string
  rate?: number
  timeline?: ReturnType<typeof speechTimeline>
  started?: number
  offset?: number
  pace?: number
  pauseUntil?: number
  mediaTime?: () => number
}

type Mouth = { open: number; width: number }
type Cue = Mouth & { at: number; duration: number; accent: boolean }
const rest = { open: 0, width: 1 }
const digits = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять']
// Visual groups, in seconds at the lesson's normal rate. These are not phoneme timestamps.
const poses: [letters: string, open: number, width: number, duration: number][] = [
  ['мбп', 0, 1, 0.06],
  ['вф', 0.12, 1.12, 0.062],
  ['шжщч', 0.29, 0.75, 0.076],
  ['сзц', 0.16, 1.19, 0.062],
  ['тднлр', 0.28, 1.04, 0.054],
  ['йкгх', 0.36, 0.94, 0.057],
  ['ая', 1, 1.03, 0.146],
  ['оё', 0.88, 0.64, 0.148],
  ['ую', 0.64, 0.5, 0.14],
  ['иы', 0.47, 1.29, 0.125],
  ['еэ', 0.67, 1.19, 0.132],
]
const lips = new Map<string, [number, number, number]>()
for (const [group, open, width, duration] of poses)
  for (const letter of group) lips.set(letter, [open, width, duration])

export function speechTimeline(line: string) {
  const cues: Cue[] = []
  const words: { index: number; text: string; at: number }[] = []
  let time = 0
  for (const m of line.matchAll(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu)) {
    const text = m[0]
    if (!/[\p{L}\p{N}]/u.test(text)) {
      if (cues.length) {
        const duration = /[.!?…\n]/u.test(text) ? 0.31 : /[,;:—–]/u.test(text) ? 0.175 : 0.033
        cues.push({ ...rest, at: time, duration, accent: false })
        time += duration
      }
      continue
    }
    words.push({ index: m.index, text, at: time })
    const letters = text
      .toLowerCase()
      .replace(/10|\d/g, (n) => (n === '10' ? 'десять' : digits[+n]))
      .replace(/[ьъ]/g, '')
    let first = true
    for (const letter of letters) {
      const [open, width, base] = lips.get(letter) ?? [0.41, 1, 0.079]
      const duration = letters.length === 1 ? 0.21 : base
      const accent = first && open >= 0.45
      if (accent) first = false
      cues.push({ at: time, duration, open, width, accent })
      time += duration
    }
  }
  return { cues, words }
}

type Timings = { delay?: number; tempo: Map<number, number> }

// A repeated instruction can use the exact same local voice's word intervals.
// Keep only the current instruction in memory. No audio or profile storage.
export function narrationClock() {
  let last: { line: string; rate: number; voice: string; timings: Timings } | undefined
  return (line: string, rate: number, voice: string) => {
    if (!last || last.line !== line || last.rate !== rate || last.voice !== voice) {
      last = { line, rate, voice, timings: { tempo: new Map() } }
    }
    return speechClock(line, rate, last.timings)
  }
}

// Keep one immutable plan per utterance. Re-anchor estimates at real word boundaries.
export function speechClock(line: string, rate: number, timings?: Timings) {
  const timeline = speechTimeline(line)
  let index = -1,
    started = 0,
    pace = rate / 0.9
  let announced: number | undefined
  const forecast = (at: number) => {
    const measured = timings?.tempo.get(at)
    return measured === undefined ? pace : 0.8 * measured + 0.2 * pace
  }
  // onstart can precede the first spoken word. Its estimate is replaceable
  // by the first real boundary, even if both point at character zero.
  return (charIndex: number, now: number, provisional = false): SpeechWord | null => {
    if (charIndex < 0 || charIndex >= line.length) return null
    const next = timeline.words.findIndex((word) => word.index + word.text.length > charIndex)
    if (next <= index) return null
    const word = timeline.words[next]
    if (provisional) {
      announced = now
      return {
        index: word.index,
        text: word.text,
        rate,
        started: now + (timings?.delay ?? 72),
        pace: forecast(next),
        timeline,
        offset: word.at,
      }
    }
    if (timings && next === 0 && announced !== undefined && now >= announced && now - announced < 300)
      timings.delay = now - announced
    const prior = timeline.words[index]
    const followsStop = prior && /[.!?…]/.test(line.slice(prior.index + prior.text.length, word.index))
    if (index >= 0 && !followsStop && now > started + 80) {
      const measured = ((word.at - timeline.words[index].at) * 1000) / (now - started)
      const nominal = rate / 0.9
      if (measured > nominal * 0.55 && measured < nominal * 1.65) {
        if (next === index + 1) timings?.tempo.set(index, measured)
        pace += 0.35 * (measured - pace)
      }
    }
    started = now
    index = next
    const following = timeline.words[next + 1]
    // Local voices may hold a sentence pause longer than the estimate.
    const pauseUntil =
      following && /[.!?…]/.test(line.slice(word.index + word.text.length, following.index))
        ? following.at
        : undefined
    return {
      index: word.index,
      text: word.text,
      rate,
      started,
      pace: forecast(next),
      timeline,
      offset: word.at,
      pauseUntil,
    }
  }
}

// Optional alignment supplied by a recording tool. Times use seconds from
// playback start. These are mouth shapes, not a claim of phoneme recognition.
const shapes = {
  rest,
  closed: rest,
  lipTeeth: { open: 0.12, width: 1.12 },
  hush: { open: 0.29, width: 0.75 },
  hiss: { open: 0.16, width: 1.19 },
  tongue: { open: 0.28, width: 1.04 },
  back: { open: 0.36, width: 0.94 },
  A: { open: 1, width: 1.03 },
  O: { open: 0.88, width: 0.64 },
  U: { open: 0.64, width: 0.5 },
  I: { open: 0.47, width: 1.29 },
  E: { open: 0.67, width: 1.19 },
}
export type VisemeMark = { start: number; end: number; shape: keyof typeof shapes; accent?: boolean }
export function timedWord(marks: readonly VisemeMark[], started: number, rate = 1): SpeechWord {
  const cues: Cue[] = []
  let end = 0
  for (const mark of marks) {
    if (
      !Number.isFinite(mark.end) ||
      !Number.isFinite(mark.start) ||
      mark.start < end ||
      mark.end <= mark.start ||
      !Object.hasOwn(shapes, mark.shape)
    )
      throw new RangeError('Некорректная метка виземы')
    if (mark.start > end) cues.push({ ...rest, at: end, duration: mark.start - end, accent: false })
    cues.push({
      ...shapes[mark.shape],
      at: mark.start,
      duration: mark.end - mark.start,
      accent: !!mark.accent,
    })
    end = mark.end
  }
  return { index: 0, text: '', timeline: { cues, words: [] }, started, pace: rate }
}

// Estimate a syllable envelope on-device, including actual pauses in the
// teacher's recording. Each frame excludes its DC offset. The upper quantile
// resists a single clipped sample, while the floor rejects room noise.
export function audioWord(
  samples: Float32Array,
  sampleRate: number,
  started: number,
  rate = 1,
): SpeechWord {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0)
    throw new RangeError('Некорректная частота записи')
  const step = Math.max(1, Math.round(sampleRate * 0.032))
  const levels: number[] = []
  for (let i = 0; i < samples.length; i += step) {
    const length = Math.min(step, samples.length - i)
    let sum = 0,
      square = 0
    for (let j = 0; j < length; j++) {
      const v = samples[i + j]
      sum += v
      square += v * v
    }
    levels.push(Math.sqrt(Math.max(0, square / length - (sum / length) ** 2)))
  }
  const sorted = [...levels].sort((a, b) => a - b)
  const peak = Math.max(0.02, sorted[Math.floor(0.94 * sorted.length)] ?? 0, (sorted.at(-1) ?? 0) * 0.36)
  const floor = Math.max(
    0.003,
    Math.min(0.21 * peak, 1.58 * (sorted[Math.floor(0.11 * sorted.length)] ?? 0)),
  )
  let lastBeat = -10
  const cues: Cue[] = levels.map((level, i) => {
    const at = (i * step) / sampleRate
    const open = Math.min(1, Math.max(0, (level - floor) / (peak - floor))) ** 0.65
    const accent = open > 0.55 && at - lastBeat > 0.183 && level > (levels[i - 1] ?? 0) * 1.19
    if (accent) lastBeat = at
    return {
      at,
      duration: Math.min(step, samples.length - i * step) / sampleRate,
      accent,
      open,
      width: open < 0.05 ? 1 : 0.806 + 0.312 * open,
    }
  })
  return { index: 0, text: '', timeline: { cues, words: [] }, started, pace: rate }
}

export function articulation(cues: Cue[], age: number) {
  let lo = 0,
    hi = cues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (cues[mid].at <= age) lo = mid + 1
    else hi = mid
  }
  const cue = cues[lo - 1]
  if (!cue || age >= cue.at + cue.duration) return { ...rest, accent: 0 }
  const phase = (age - cue.at) / cue.duration
  const end = lo === cues.length
  const blend = Math.min(1, Math.max(0, (phase - (end ? 0.66 : 0.74)) / (end ? 0.34 : 0.26)))
  const next: Mouth = cues[lo] ?? rest
  const weight = blend * blend * (3 - 2 * blend)
  return {
    open: cue.open + (next.open - cue.open) * weight,
    width: cue.width + (next.width - cue.width) * weight,
    accent: cue.accent ? Math.sin(phase * Math.PI) : 0,
  }
}
