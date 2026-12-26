import { useEffect, useRef } from 'react'
import { qualityLevel, type Preferences } from '../lesson-engine/preferences'
import type { Signals } from './performance'
import './world.css'

type Hero = 'fox' | 'tractor'
type Props = {
  id: string
  environment: string
  prefs: Preferences
  ready: (value: boolean) => void
  signals: Omit<Signals, Hero>
  onHero: (hero: Hero) => void
}

export default function World({ id, environment, prefs, ready, signals, onHero }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef({ ...signals, fox: 0, tractor: 0, environment })
  const pair = ['travel', 'market', 'shapes'].includes(id)
  const quality = qualityLevel(prefs)
  const { effects, gentle, quality: setting } = prefs
  useEffect(() => {
    Object.assign(state.current, signals, { environment })
  }, [signals, environment])
  useEffect(() => {
    const node = host.current
    if (!node || quality === 'minimal') return
    let disposed = false,
      release: (() => void) | undefined
    const fail = () => {
      if (!disposed) ready(false)
    }
    function lose(event: Event) {
      event.preventDefault()
      fail()
      release?.()
      disposed = true
    }
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    node.prepend(canvas)
    canvas.addEventListener('webglcontextlost', lose)
    void import('./workshop')
      .then(({ mount }) => {
        if (disposed) return
        const gl = canvas.getContext('webgl2', {
          antialias: true,
          alpha: true,
          powerPreference: quality === 'low' ? 'low-power' : 'default',
        })
        if (!gl) return fail()
        release = mount(
          node,
          canvas,
          gl,
          id,
          state.current,
          quality,
          { effects, gentle, adaptive: setting === 'auto' },
          () => {
            if (!disposed) ready(true)
          },
          fail,
        )
      })
      .catch(fail)
    return () => {
      disposed = true
      canvas.removeEventListener('webglcontextlost', lose)
      release?.()
      canvas.remove()
      ready(false)
    }
  }, [id, quality, effects, gentle, setting, ready])

  function play(hero: Hero) {
    state.current[hero]++
    onHero(hero)
  }
  return (
    <div className="lesson-world" ref={host}>
      <button
        type="button"
        className="world-fox"
        data-speaking={signals.speaking === 'fox'}
        aria-label="Лисёнок Лучик"
        onClick={() => play('fox')}
      />
      {pair && (
        <button
          type="button"
          className="world-tractor"
          data-speaking={signals.speaking === 'tractor'}
          aria-label="Трактор Тоша"
          onClick={() => play('tractor')}
        />
      )}
    </div>
  )
}
