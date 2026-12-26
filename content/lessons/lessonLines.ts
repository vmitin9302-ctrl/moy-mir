// Pure functions are shared by the player, the offline voice pack and the course register.
import { adventures } from './adventures.ts'
import { harvest } from './harvest.ts'
import { coaching } from './coaching.ts'
import { stories } from './stories.ts'
import type { Step } from './steps.ts'
import { arrangement, fresh, position, type State } from '../../packages/lesson-engine/pilot.ts'

export const icons: Record<string, string> = {
  '↑': 'Вверх',
  '↓': 'Вниз',
  '←': 'Влево',
  '→': 'Вправо',
  '↔': 'Обе стороны',
  '●': 'Круг',
  '■': 'Квадрат',
  '▲': 'Треугольник',
  '★': 'Звезда',
  '◆': 'Ромб',
  '?': 'Вопросительный знак',
  '!': 'Восклицательный знак',
  '.': 'Точка',
  '○': 'Пустой круг',
  '□': 'Пустой квадрат',
  '△': 'Пустой треугольник',
  '+': 'Плюс',
  '−': 'Минус',
  '=': 'Равно',
  '<': 'Меньше',
  '>': 'Больше',
}
export const symbol = /^[●■▲★◆○□△ ]+$/u
export function pron(text: string) {
  if (Object.hasOwn(icons, text)) return icons[text]
  if (symbol.test(text))
    return [...text]
      .filter((t) => t !== ' ')
      .map((t) => icons[t])
      .join(', ')
  return text
    .replace(/ → /gu, ', затем ')
    .replace(/[●■▲★◆○□△←↑↓→−=]/gu, (c) => ' ' + icons[c] + ' ')
    .replace(/ • /gu, ', ')
    .replace(/  +/gu, ' ')
    .trim()
}

const alphabetTasks = new Set(['vowels', 'syllable', 'tail', 'swap', 'editor', 'names'])
const letter = (c: string) => 'буква ' + c
const spell = (s: string) => [...s].map(letter).join(', ')

// Distinguish e.g. Я as a complete word from an isolated letter, and ? as
// punctuation from the placeholder in a number row. Case matters in names.
export function sayToken(id: string, text: string, cue = false): string {
  if (cue && text === '?') return 'пропуск'
  if (id === 'names') {
    if (/^[А-ЯЁа-яё]$/u.test(text))
      return (text === text.toUpperCase() ? 'заглавная ' : 'строчная ') + letter(text)
    if (/^(маша|оля|саша|рома)$/iu.test(text))
      return (
        text.toLowerCase() +
        ', ' +
        (text === text.toLowerCase()
          ? 'все буквы маленькие'
          : 'большая буква ' + text.match(/[А-ЯЁ]/u)![0])
      )
    if (/^(кот|пёс) /u.test(text)) {
      const name = text.split(' ')[1]
      return (
        text +
        (name === name.toLowerCase() ? ', кличка с маленькой буквы' : ', кличка с большой буквы')
      )
    }
  }
  if (id === 'locker' && /^Не [123] и не [123]$/u.test(text)) {
    return text.replace(/[123]/gu, (digit) => ['', 'один', 'два', 'три'][Number(digit)])
  }
  if (id === 'machine') {
    const key = text.match(/^([●■▲]) = ([123])$/u)
    if (key) return pron(key[1]) + ' — ' + key[2]
    if (text.startsWith('Код '))
      return text.replace(/[123]/gu, (digit) => ['', 'один', 'два', 'три'][Number(digit)])
  }
  if (id === 'switch' && /^[АБВ][123]$/u.test(text)) return letter(text[0]) + ', номер ' + text[1]
  if (id === 'vowels' && /^[А-ЯЁ]_[А-ЯЁ]$/u.test(text))
    return letter(text[0]) + ', пропуск, ' + letter(text[2])
  if (id === 'tail' && /^[А-ЯЁ]+$/u.test(text) && text.length > 1)
    return text.toLowerCase() + '. По буквам. ' + spell(text)
  if (id === 'swap' && /^[А-ЯЁ] → [А-ЯЁ]$/u.test(text))
    return 'Замени букву ' + text[0] + ' на букву ' + text.at(-1)
  if (alphabetTasks.has(id) && /^[А-ЯЁа-яё]$/u.test(text)) return letter(text)
  if (id === 'editor' && /^[А-ЯЁ]+( → [А-ЯЁ]+)?$/u.test(text))
    return text.split(' → ').map(spell).join('. Стало ')
  if (id === 'spaceword' && /^[А-ЯЁ ]+$/u.test(text)) {
    if (cue && !text.includes(' ')) return 'Без пробелов. ' + spell(text)
    if (cue)
      return text
        .split(' ')
        .map((word) => word.toLowerCase())
        .join(', пробел, ')
    const ordinal = ['', 'первой', 'второй', 'третьей', 'четвёртой'][text.indexOf(' ')]
    if (ordinal && text.split(' ').length === 2) return 'Пробел после ' + ordinal + ' буквы'
    if (text.includes(' ')) return text.split(' ').map(spell).join(', пробел, ')
  }
  if (id === 'matrix' && /^[123?] [123?] [123?]$/u.test(text))
    return text
      .split(' ')
      .map((t) => (t === '?' ? 'пропуск' : t))
      .join(', ')
  if (id === 'measure' && text === '■■ □□') return 'Два квадрата, зазор, два пустых квадрата'
  if (/^[А-ЯЁ]+$/u.test(text)) return text.toLowerCase()
  return pron(text)
}

export function spot(n: number) {
  return 'строка ' + (Math.floor(n / 3) + 1) + ', столбец ' + ((n % 3) + 1)
}

export function lessonNote(id: string, start: boolean, last: boolean, home: boolean) {
  const item = coaching[id]
  if (last) return home ? item.home : item.recap
  if (start) return item.rule + ' Пример. ' + item.example
  return ''
}
export const joinSentences = (...parts: string[]) =>
  parts
    .filter(Boolean)
    .map((part) => (/[.!?…]»?$/u.test(part) ? part : part + '.'))
    .join(' ')

export function classicLine(id: string, title: string, task: string, introduction: boolean) {
  return joinSentences(title, lessonNote(id, introduction, false, false), task)
}

export function promptLine(id: string, s: Step, p: State, choices: string[], hint = '') {
  const preview = s.kind === 'recall' && !p.hidden
  const task = preview ? 'Запомни образец. Спрячь его, когда захочешь.' : s.task
  const cue =
    p.hidden || s.kind === 'match' || s.pages
      ? ''
      : s.kind === 'grid'
        ? 'Сейчас ' + spot(position(s, p)) + '. Цель — ' + spot(+s.cue[1])
        : s.cue.map((value) => sayToken(id, value, true)).join('. ')
  const focus =
    (s.kind === 'match' || s.pages) && p.picks.length < s.slots
      ? 'Сейчас — ' + sayToken(id, s.cue[p.picks.length], true)
      : ''
  const example = lessonNote(id, !p.index && !p.picks.length && !p.hidden, false, false)
  const available = choices.filter((t) => s.kind !== 'set' || !p.picks.includes(t))
  const options = preview ? '' : available.map((t) => sayToken(id, t)).join('. ')
  return { task, focus, example, line: joinSentences(example, task, cue, focus, options, hint) }
}

// Default mode, before the first answer. Home and school start at the same step.
export function firstLine(id: string): string {
  if (id === 'harvest') {
    const s = harvest.scenes[0]
    return classicLine(id, s.title, s.text, true)
  }
  if (Object.hasOwn(adventures, id)) {
    const scene = adventures[id as keyof typeof adventures].scenes[0]
    return classicLine(id, scene.title, scene.text, true)
  }
  if (!Object.hasOwn(stories, id)) throw Error('Неизвестное занятие')
  const s = stories[id][0]
  const p = fresh()
  return promptLine(id, s, p, arrangement(s, p, 'normal', 0)).line
}
