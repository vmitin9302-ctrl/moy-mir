import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { exercises } from '../contracts/specialist'
import { assistance } from '../contracts/support'
import {
  byId,
  dictionary,
  essential,
  findCards,
  vocabulary,
  composedPhrases,
  phraseActions,
  phraseStarts,
} from '../contracts/communication'
import { AACPicture } from './AACPicture'
import AAC, { topics } from './AAC'

it('250 отдельных инструкций, опор, показов, совместных действий и ориентиров наблюдения', () => {
  const items = [...exercises.values()].map(({ item }) => item)
  expect(items.length).toBe(250)
  expect(Object.keys(assistance)).toEqual(['solo', 'visual', 'model', 'together'])
  for (const key of ['solo', 'hint', 'model', 'together', 'record', 'materials'] as const) {
    expect(new Set(items.map((item) => item[key])).size, key).toBe(250)
    for (const item of items) expect(item[key].trim().length, item.id).toBeGreaterThan(10)
  }
  for (const item of items) {
    expect(new Set([item.solo, item.hint, item.model, item.together]).size).toBe(4)
    expect(item.record, item.id).toMatch(/\?$/)
  }
})

it('исправлены противоречия в условиях и смысловые дубли', () => {
  const item = (key: string) => exercises.get(key)!.item
  expect(item('logic-4').materials).toMatch(/трубы.+синяя.+круглое/)
  expect(item('space-6').focus).toMatch(/верхнего ряда/)
  expect(item('whole-4').materials).toMatch(/прямоугольных равнобедренных/)
  expect(item('who').goal).not.toMatch(/по порядку слов/)
  expect(item('faces').goal).toContain('на слух')
  expect(item('mirror').goal).toContain('губ')
  expect(item('place').focus).toContain('до открытия')
  expect(item('tidy').focus).toContain('убрать')
  expect(item('working-3').goal).toMatch(/автора идеи.+пересказал/)
  expect(item('syllable-6').focus).toMatch(/до́мик.+вода́/)
})

it('все 200 фраз находят свою карточку, иллюстрации различаются геометрией или композицией', () => {
  const illustrations = new Set<string>()
  for (const group of dictionary) {
    expect(findCards(group.id, '').map((card) => card.id)).toEqual(group.cards.map((card) => card.id))
    for (const card of group.cards) {
      expect(findCards('', card.text).some((hit) => hit.id === card.id)).toBe(true)
      const html = renderToStaticMarkup(<AACPicture card={card} />)
      const svg = html.slice(html.indexOf('<svg')).replace(/(?:fill|stroke)="[^"]*"/g, '')
      expect(illustrations.has(svg), card.id).toBe(false)
      illustrations.add(svg)
    }
  }
  expect(illustrations.size).toBe(200)
})

it('поиск учитывает знаки препинания, ё, категории и прежние фразы при неизменных идентификаторах', () => {
  for (const [query, id] of [
    [' СТоП! ', 'refuse-4'],
    ['Остановись', 'refuse-4'],
    ['резинка', 'school-7'],
    ['питье, теплое', 'drink-8'],
    ['Устала', 'health-10'],
    ['потерялась', 'help-6'],
    ['эмоции боюсь', 'emotion-4'],
    ['ручкой писать', 'actions-2'],
    ['груша', 'food-3'],
    ['бабушка', 'family-3'],
    ['трамвай', 'transport-4'],
    ['кукла', 'toys-5'],
    ['мама', 'family-1'],
  ])
    expect(findCards('', query).map((item) => item.id)).toContain(id)
  expect(byId.get('actions-2')?.text).toBe('Я хочу писать в тетради')
  expect(findCards('family', 'СТОП')).toEqual([])
})

it('все 72 сочетания учитывают формы приглашения, просьбы и отказа', () => {
  expect(phraseStarts).toEqual(['Я хочу', 'Давай', 'Помоги мне', 'Я не хочу'])
  expect(topics.flatMap((topic) => topic.cards.map(([action]) => action))).toEqual(
    phraseActions.map((row) => row[0]),
  )
  expect(new Set(composedPhrases).size).toBe(72)
  for (const phrase of [
    'Давай поедим',
    'Давай пойдём домой',
    'Я не хочу пить воду',
    'Помоги мне собрать пазл',
  ]) {
    expect(composedPhrases).toContain(phrase)
  }
  expect(composedPhrases).not.toContain('Давай поесть')
})

it('один и тот же список из 11 быстрых сообщений есть на панели и в помощи', () => {
  expect(essential).toEqual([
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
  const html = renderToStaticMarkup(<AAC />)
  for (const text of essential) {
    expect(html).toContain(text + '</button>')
    if (text !== 'Да') expect(vocabulary.some((card) => card.text === text)).toBe(true)
  }
})
