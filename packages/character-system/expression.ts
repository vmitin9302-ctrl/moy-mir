export type SpeechWord = {
  index: number
  text: string
  rate?: number
  timeline?: ReturnType<typeof speechTimeline>
  started?: number
  offset?: number
  pace?: number
  pauseUntil?: number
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

// Keep one immutable plan per utterance. Re-anchor estimates at real word boundaries.
export function speechClock(line: string, rate: number) {
  const timeline = speechTimeline(line)
  let index = -1,
    started = 0,
    pace = rate / 0.9
  // onstart can precede the first spoken word. Its estimate is replaceable
  // by the first real boundary, even if both point at character zero.
  return (charIndex: number, now: number, provisional = false): SpeechWord | null => {
    if (charIndex < 0 || charIndex >= line.length) return null
    const next = timeline.words.findIndex((word) => word.index + word.text.length > charIndex)
    if (next <= index) return null
    const word = timeline.words[next]
    if (provisional)
      return {
        index: word.index,
        text: word.text,
        rate,
        started: now + 72,
        pace,
        timeline,
        offset: word.at,
      }
    const prior = timeline.words[index]
    const followsStop = prior && /[.!?…]/.test(line.slice(prior.index + prior.text.length, word.index))
    if (index >= 0 && !followsStop && now > started + 80) {
      const measured = ((word.at - timeline.words[index].at) * 1000) / (now - started)
      const nominal = rate / 0.9
      if (measured > nominal * 0.55 && measured < nominal * 1.65) pace += 0.35 * (measured - pace)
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
      pace,
      timeline,
      offset: word.at,
      pauseUntil,
    }
  }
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
