import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import AAC, { groups, topics } from './AAC'

it('показывает все 17 карточек без подключения API или голоса', () => {
  const phrases = groups.flatMap((group) => group.cards.map(([phrase]) => phrase))
  expect(new Set(phrases).size).toBe(17)
  const html = renderToStaticMarkup(<AAC />)
  for (const text of phrases) expect(html).toContain(text + '</button>')
  expect(html).toContain('Закрыть карточки')
})

it('разделяет три тематических набора действий и не хранит переписку в разметке', () => {
  expect(topics.map((t) => t.name)).toEqual(['На уроке', 'Игра', 'Отдых'])
  const words = topics.flatMap((t) => t.cards.map(([text]) => text))
  expect(new Set(words).size).toBe(18)
  const html = renderToStaticMarkup(<AAC />)
  expect(html).toContain('Составить фразу')
  expect(html).toContain('Избранное')
  expect(html).not.toContain('Я хочу рисовать')
})
