import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import AAC, { groups } from './AAC'

it('показывает все 17 карточек без подключения API или голоса', () => {
  const phrases = groups.flatMap((group) => group.cards.map(([phrase]) => phrase))
  expect(new Set(phrases).size).toBe(17)
  const html = renderToStaticMarkup(<AAC />)
  for (const text of phrases) expect(html).toContain(text + '</button>')
  expect(html).toContain('Закрыть карточки')
})
