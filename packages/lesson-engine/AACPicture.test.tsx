import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { vocabulary } from '../contracts/communication'
import { AACPicture } from './AACPicture'

it('в каждой карточке есть автономная векторная иллюстрация', () => {
  for (const card of vocabulary) {
    const html = renderToStaticMarkup(<AACPicture card={card} />)
    expect(html, card.id).toContain('<svg')
    expect(html, card.id).toMatch(/<(path|circle|rect|line|polygon|polyline|ellipse)\b/)
    expect(html, card.id).not.toMatch(/<(image|script|foreignObject)|href=/)
  }
})
