import { expect, it } from 'vitest'
import { dialogue, duets, duetTime, secondVoice } from '../../content/lessons/duets'
import { packs, phrases, arrows } from '../../content/lessons/shortGames'
import { toys } from '../contracts/scenery'
import { clipsFor, decodeMarks } from './voiceLibrary'

it('Во всех мирах два собеседника и ровно две просьбы. Любой допустимый выбор получает свой ответ', () => {
  expect(Object.keys(duets).sort()).toEqual(Object.keys(packs).sort())
  const recorded = new Set<string>()
  for (const world of Object.keys(duets) as (keyof typeof duets)[]) {
    const { first, second, guest } = duets[world]
    const lead = packs[world].hero
    expect(secondVoice(lead)).not.toBe(secondVoice(guest))
    for (const q of [first, second]) {
      expect(new Set(q.options).size).toBe(q.options.length)
      expect(q.options.length).toBeGreaterThanOrEqual(2)
      for (const key of q.options) {
        expect(Object.hasOwn(toys, key) || phrases.has(key) || arrows.includes(key), key).toBe(true)
      }
      if (q.answer) {
        expect(q.options).toContain(q.answer)
        expect(q.hint).toBeTruthy()
        recorded.add(q.hint!)
        expect(Object.keys(q.replies)).toEqual([q.answer])
      } else {
        expect(q.hint).toBeUndefined()
        expect(Object.keys(q.replies)).toEqual(q.options)
        expect(new Set(Object.values(q.replies)).size).toBe(q.options.length)
      }
    }
    for (const a of Object.keys(first.replies)) {
      for (const b of Object.keys(second.replies)) {
        const lines = dialogue(world, [a, b])
        expect(lines.map((l) => l.who)).toEqual([
          lead,
          guest,
          lead,
          guest,
          lead,
          guest,
          lead,
          guest,
        ])
        expect(lines.filter((l) => l.request).map((l) => l.request)).toEqual([first, second])
        expect(lines[3].text).toBe(first.replies[a])
        expect(lines[6].text).toBe(second.replies[b])
        for (const { text } of lines) recorded.add(text)
      }
    }
  }
  expect(recorded.size).toBe(120)
  for (const text of recorded) {
    const clips = clipsFor(text)
    expect(clips, text).toHaveLength(1)
    expect(clips![0][0]).toBe('voice-duets')
    const marks = decodeMarks(clips![0][3])
    expect(marks.length).toBeGreaterThan(2)
    expect(marks[marks.length - 1].end).toBeLessThan(duetTime)
  }
})
