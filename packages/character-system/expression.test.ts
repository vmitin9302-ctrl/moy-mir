import { describe, it, expect, vi } from 'vitest'
import {
  audioWord,
  timedWord,
  articulation,
  narrationClock,
  speechClock,
  speechTimeline,
} from './expression'
import { makeMotion, type Signals } from './performance'

describe('Русская артикуляция', () => {
  it('смыкает губы на губных согласных и меняет форму перед гласной', () => {
    const shape = (letter: string) => articulation(speechTimeline(letter).cues, 0.07)
    for (const letter of ['М', 'Б', 'П']) expect(shape(letter).open).toBe(0)
    expect(shape('в').open).toBeLessThan(shape('л').open)
    expect(shape('и').width).toBeGreaterThan(shape('у').width)
    expect(shape('у').open).toBeLessThan(shape('а').open)
    expect(shape('ш').width).toBeLessThan(shape('с').width)
    expect(speechTimeline('мяч').cues).toHaveLength(3)
    expect(speechTimeline('день').cues).toHaveLength(3)
  })
  it('без границ проговаривает последующие слова, выдерживает паузы и заканчивает в тишине', () => {
    const { words, cues } = speechTimeline('Мама, папа! А?')
    const [first, second, third] = words
    expect(second.at - first.at).toBeLessThan(third.at - second.at)
    for (const word of words.slice(1)) expect(articulation(cues, word.at - 0.09).open).toBe(0)
    expect(articulation(cues, third.at + 0.12).open).toBeGreaterThan(0.8)
    expect(articulation(cues, third.at + 5).open).toBe(0)
    expect(speechTimeline('2').cues).toEqual(speechTimeline('два').cues)
  })
  it('совмещает границу с индексом символа, игнорирует старые события и учится на темпе голоса', () => {
    const cue = speechClock('«А», У меня мяч.', 0.9)
    const first = cue(0, 50)!
    expect(first.index).toBe(1)
    expect(cue(1, 55)).toBeNull()
    const second = cue(5, 700)!
    expect(second.text).toBe('У')
    expect(second.pace).toBeLessThan(1)
    expect(second.timeline).toBe(first.timeline)
    expect(cue(0, 750)).toBeNull()
    expect(cue(999, 850)).toBeNull()
    const third = cue(7, 16000)!
    expect(third.pace).toBe(second.pace)
    expect(third.started).toBe(16000)
  })
  it('уточняет первое слово после запуска голоса и не ускоряет речь из-за длинной паузы', () => {
    const clock = speechClock('Папа. Мяч!', 0.9)
    expect(clock(0, 20, true)?.started).toBeGreaterThan(20)
    const first = clock(0, 155)!
    expect(first.started).toBe(155)
    expect(first.pauseUntil).toBe(first.timeline!.words[1].at)
    expect(clock(0, 160)).toBeNull()
    const next = clock(6, 1150)!
    expect(next.text).toBe('Мяч')
    expect(next.pace).toBe(1)
    expect(next.pauseUntil).toBeUndefined()
  })
  it('после замедления рендера переходит прямо к текущему слову, пауза сохраняет позу', () => {
    const now = vi.spyOn(performance, 'now')
    try {
      const line = speechClock('Мама. У!', 0.9)
      const state: Signals = {
        scene: 2,
        paused: false,
        fox: 0,
        tractor: 0,
        speaking: 'fox',
        speechWord: line(0, 100),
      }
      const motion = makeMotion(state)
      now.mockReturnValue(180)
      const first = motion.step(state, 0.04)
      now.mockReturnValue(25100)
      expect(motion.step({ ...state, paused: true }, 25)).toEqual(first)
      expect(motion.step(state, 0.02).foxMouth).toBeLessThan(0.01)
      now.mockReturnValue(25210)
      const next = motion.step({ ...state, speechWord: line(6, 25100) }, 0.035)
      expect(next.mouthWidth).toBeLessThan(0.75)
      expect(next.foxMouth).toBeGreaterThan(0.3)
      expect(next.tractorMouth).toBe(0)
    } finally {
      now.mockRestore()
    }
  })
})

it('уточняет повтор по меткам своего голоса и забывает измерения при смене реплики, голоса или темпа', () => {
  const create = narrationClock()
  const line = 'Мама мыла раму.'
  const train = () => {
    const c = create(line, 0.9, 'Лучик')
    c(0, 100, true)
    c(0, 218)
    c(5, 803)
    c(10, 1303)
  }
  train()
  const repeat = create(line, 0.9, 'Лучик')
  const provisional = repeat(0, 1000, true)!
  expect(provisional.started).toBe(1118)
  expect(provisional.pace).toBeLessThan(0.9)
  expect(repeat(0, 1090)?.started).toBe(1090)
  expect(create(line, 0.9, 'Тоша')(0, 1000, true)?.started).toBe(1072)
  train()
  expect(create(line, 0.65, 'Лучик')(0, 0)?.pace).toBeCloseTo(0.65 / 0.9)
  train()
  expect(create('Привет!', 0.9, 'Лучик')(0, 0)?.pace).toBe(1)
})

it('не открывает рот на первой гласной, пока ожидает начало звучания', () => {
  const now = vi.spyOn(performance, 'now')
  try {
    const state: Signals = {
      scene: 2,
      fox: 0,
      tractor: 0,
      paused: false,
      speaking: 'fox',
      speechWord: speechClock('А!', 0.9)(0, 100, true),
    }
    const motion = makeMotion(state)
    now.mockReturnValue(120)
    expect(motion.step(state, 0.02).foxMouth).toBe(0)
    now.mockReturnValue(236)
    expect(motion.step(state, 0.06).foxMouth).toBeGreaterThan(0.5)
  } finally {
    now.mockRestore()
  }
})

describe('Временные метки и голос учителя', () => {
  it('сохраняет интервалы без речи и пропускает промежутки между виземами', () => {
    const word = timedWord(
      [
        { start: 0.03, end: 0.14, shape: 'closed' },
        { start: 0.14, end: 0.28, shape: 'U' },
        { start: 0.51, end: 0.82, shape: 'A', accent: true },
      ],
      1000,
    )
    const at = (t: number) => articulation(word.timeline!.cues, t)
    expect(at(0.01).open).toBe(0)
    expect(at(0.08).open).toBe(0)
    expect(at(0.2).width).toBeLessThan(0.6)
    expect(at(0.42).open).toBe(0)
    expect(at(0.65).accent).toBeGreaterThan(0.9)
    expect(at(0.82).open).toBe(0)
    expect(() => timedWord([{ start: 0.5, end: 0.4, shape: 'A' }], 0)).toThrow(RangeError)
    expect(() =>
      timedWord(
        [
          { start: 0, end: 1, shape: 'I' },
          { start: 0.4, end: 0.8, shape: 'A' },
        ],
        0,
      ),
    ).toThrow(RangeError)
  })
  it('отличает паузу записи от тихого слога и постоянного смещения', () => {
    const samples = Float32Array.from(
      { length: 16000 },
      (_, i) => 0.12 + (i < 4000 || i >= 10000 ? 0 : 0.043 * Math.sin(i * 0.08)),
    )
    const word = audioWord(samples, 16000, 0)
    const cues = word.timeline!.cues
    expect(articulation(cues, 0.128).open).toBe(0)
    expect(articulation(cues, 0.412).open).toBeGreaterThan(0.81)
    expect(articulation(cues, 0.857).open).toBe(0)
    expect(articulation(cues, 1).open).toBe(0)
    expect(audioWord(new Float32Array(330), 16000, 0).timeline!.cues.every((c) => c.open === 0)).toBe(
      true,
    )
  })
  it('использует позицию плеера при пропуске кадров и после перемотки', () => {
    const word = timedWord([{ start: 0.25, end: 0.6, shape: 'A' }], 0)
    let position = 0.35
    word.mediaTime = () => position
    const s: Signals = { scene: 0, paused: false, fox: 0, tractor: 0, speechWord: word, speaking: 'fox' }
    const motion = makeMotion(s)
    for (let i = 0; i < 12; i++) motion.step(s, 1 / 30)
    expect(motion.sample().foxMouth).toBeGreaterThan(0.91)
    position = 0.76
    expect(motion.step(s, 0.09).foxMouth).toBeLessThan(0.03)
    position = 0.35
    expect(motion.step(s, 0.06).foxMouth).toBeGreaterThan(0.65)
  })
})
