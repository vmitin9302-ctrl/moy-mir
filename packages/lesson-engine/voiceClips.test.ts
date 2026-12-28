import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { claimVoice } from './voiceBus'
import { clipsFor, decodeMarks, type Clip } from './voiceLibrary'
import { spokenLine } from './spoken'
import { articulation, timedWord } from '../character-system/expression'
import { library } from '../../content/lessons/library'
import { stories } from '../../content/lessons/stories'
import { firstLine, promptLine } from '../../content/lessons/lessonLines'
import { composedPhrases, vocabulary } from '../contracts/communication'
import { arrangement, fresh, possible, tap, complete } from './pilot'
import index from '../../art/narration/index.json'

it('запоздалый конец старой записи не освобождает новый голос', () => {
  const old = vi.fn(),
    current = vi.fn(),
    last = vi.fn()
  const done = claimVoice(old)
  const done2 = claimVoice(current)
  expect(old).toHaveBeenCalledTimes(1)
  done()
  const done3 = claimVoice(last)
  expect(current).toHaveBeenCalledTimes(1)
  done2()
  expect(last).not.toHaveBeenCalled()
  done3()
})

it('различает звук, название буквы, предлог, количество и падеж', () => {
  expect(spokenLine('В слове «мак» звук [м]. Покажи букву М.')).toEqual(
    'В слове «мак» звук ммм. Покажи букву эм.',
  )
  expect(spokenLine('Назови звук в слове «сад». Найди букву в слове «кот».')).toEqual(
    'Назови звук в слове «сад». Найди букву в слове «кот».',
  )
  expect(spokenLine('Звук «с». Буква С. 1 доска. 2 мерки. Мост из 5 досок.')).toEqual(
    'Звук ссс. Буква эс. одна доска. две мерки. Мост из пяти досок.',
  )
  expect(spokenLine('3 из 4. Полка 2. 12.05')).toEqual('три из четырёх. Полка два. 12.05')
})

it('не пытается найти произвольное сообщение или ключ прототипа на сервере', () => {
  for (const value of ['имя из личного дневника', '__proto__', 'constructor', 'toString', '  '])
    expect(clipsFor(value)).toBeNull()
})

it('все 200 общих карточек и быстрые просьбы доступны без голосового движка', () => {
  expect(vocabulary).toHaveLength(200)
  expect(vocabulary.filter((card) => !clipsFor(card.text))).toEqual([])
  for (const text of [
    'Помоги мне',
    'Я хочу пить',
    'Я хочу в туалет',
    'Мне больно',
    'Я устал',
    'Мне страшно',
    'Я хочу отдохнуть',
    'Я не хочу',
    'Стоп',
    'Да',
    'Нет',
  ])
    expect(clipsFor(text)?.[0][0]).toBe('voice-urgent')
})

it('во всех 72 сочетаниях конструктора доступна целая фраза для офлайн-прослушивания', () => {
  expect(new Set(composedPhrases).size).toBe(72)
  for (const phrase of composedPhrases) {
    const clips = clipsFor(phrase)
    expect(clips, phrase).toHaveLength(1)
    expect(clips?.[0][0], phrase).toMatch(/^voice-(cards-|urgent$)/)
  }
})

describe('учебная озвучка', () => {
  it('короткие игры имеют встроенную запись всех инструкций и подсказок', async () => {
    const { packs } = await import('../../content/lessons/shortGames')
    for (const pack of Object.values(packs))
      for (const game of pack.games) {
        for (const line of [game.prompt, game.hint]) expect(clipsFor(line), line).toBeTruthy()
      }
  })
  it('100 вводных реплик и подсказки записаны полностью', () => {
    expect(library).toHaveLength(100)
    expect(library.filter((l) => !clipsFor(firstLine(l.id))).map((l) => l.id)).toEqual([])
    for (const steps of Object.values(stories))
      for (const step of steps) expect(clipsFor(step.hint), step.hint).toBeTruthy()
  })
  it('варианты ответов сохраняют озвучку при повторе, смене порядка и уровня помощи', () => {
    const missing = new Set<string>()
    for (const [id, steps] of Object.entries(stories))
      for (const [index, s] of steps.entries()) {
        for (const level of ['normal', 'guided', 'challenge'] as const) {
          let p = fresh(index)
          for (let j = 0; j < s.slots + 1 && !complete(s, p); j++) {
            const choices = arrangement(s, p, level, index + 4)
            const { line } = promptLine(id, s, p, choices, level === 'guided' ? s.hint : '')
            if (!clipsFor(line)) missing.add(id + ' • ' + line)
            if (s.kind === 'recall' && !p.hidden) p = { ...p, hidden: true }
            else p = tap(s, p, possible(s, p)[0])
          }
        }
      }
    expect([...missing]).toEqual([])
  })
})

it('протяжённость, метки и границы файлов согласованы для каждого фрагмента', () => {
  const packs = new Map<string, Buffer>()
  const sizes = new Map<string, number>()
  const entries = index as unknown as Record<string, Clip>
  expect(Object.keys(entries).length).toBeGreaterThan(1000)
  for (const [key, [name, at, size, alignment]] of Object.entries(entries)) {
    if (!packs.has(name)) packs.set(name, readFileSync('art/narration/' + name + '.bin'))
    const bytes = packs.get(name)!
    if (
      (sizes.get(name) ?? 0) !== at ||
      size < 100 ||
      at + size > bytes.length ||
      bytes[at] !== 255 ||
      (bytes[at + 1] & 224) !== 224
    )
      throw Error('Граница записи ' + key)
    const marks = decodeMarks(alignment)
    const word = timedWord(marks, 0)
    const end = marks.at(-1)!.end
    if (
      end < 0.15 ||
      end > 90 ||
      !marks.some((m) => m.shape !== 'rest') ||
      articulation(word.timeline!.cues, end + 0.01).open !== 0
    )
      throw Error('Метки ' + key)
    sizes.set(name, at + size)
  }
  for (const [name, bytes] of packs) expect(sizes.get(name)).toBe(bytes.length)
})
