import { it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { visuals } from '../contracts/learning'
import Farm from './Farm'

it('В спокойном режиме доступны две статичные иллюстрации и один индикатор речи', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  try {
    const html = renderToStaticMarkup(
      <Farm
        picked={[]}
        prefs={visuals}
        scene={2}
        paused={false}
        reduced
        speechWord={{ index: 0, text: 'Тоша' }}
        speaking="tractor"
        onHero={() => {}}
      />,
    )
    expect(html).toContain('aria-label="Лисёнок Лучик"')
    expect(html).toContain('aria-label="Трактор Тоша"')
    expect(html.match(/class="farm-voice"/g)).toHaveLength(1)
    expect(html).not.toMatch(/<canvas|<animate/)
    expect(html).toMatch(/hidden="" aria-hidden="true" class="farm-layer"/)
  } finally {
    vi.unstubAllGlobals()
  }
})
