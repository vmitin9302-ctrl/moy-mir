import { Volume2 } from 'lucide-react'
import type { Signals } from './performance'
import { useEffect, useRef, useState } from 'react'
import { Fox, Tractor, Meadow } from './Meadow'
import './farm.css'

export type Hero = 'fox' | 'tractor'
type Props = Pick<Signals, 'mood' | 'speaking' | 'speechWord'> & {
  scene: number
  reduced: boolean
  paused: boolean
  onHero: (hero: Hero) => void
}

export default function Farm({ scene, reduced, paused, onHero, mood, speaking, speechWord }: Props) {
  const layer = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const controls = useRef<Signals>({ scene, paused, mood, speaking, speechWord, fox: 0, tractor: 0 })
  useEffect(() => {
    Object.assign(controls.current, { scene, paused, mood, speaking, speechWord })
  }, [scene, paused, mood, speaking, speechWord])

  useEffect(() => {
    const container = layer.current
    if (!container || reduced || !window.WebGL2RenderingContext) return
    let active = true
    let dispose: (() => void) | undefined
    const canvas = document.createElement('canvas')
    function fallback() {
      if (!active) return
      dispose?.()
      dispose = undefined
      canvas.remove()
      setReady(false)
    }
    canvas.addEventListener('webglcontextlost', fallback)
    import('./stage')
      .then(({ mount }) => {
        if (!active) return
        const context = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        })
        if (!context) return
        container.append(canvas)
        dispose = mount(canvas, context, controls.current)
        setReady(true)
      })
      .catch(fallback)
    return () => {
      active = false
      canvas.removeEventListener('webglcontextlost', fallback)
      dispose?.()
      canvas.remove()
      setReady(false)
    }
  }, [reduced])

  function tap(hero: Hero) {
    controls.current[hero]++
    onHero(hero)
  }

  return (
    <div className={scene === 1 || scene === 8 ? 'farm-world farm-greeting' : 'farm-world'}>
      <Meadow />
      <div ref={layer} hidden={reduced} aria-hidden="true" className="farm-layer" />
      <button
        className="farm-hit fox"
        type="button"
        data-speaking={speaking === 'fox' && !paused}
        disabled={paused}
        aria-label="Лисёнок Лучик"
        onClick={() => tap('fox')}
      >
        {(!ready || reduced) && <Fox />}
        {speaking === 'fox' && !paused && (
          <span className="farm-voice" aria-hidden>
            <Volume2 />
          </span>
        )}
      </button>
      <button
        className="farm-hit tractor"
        type="button"
        data-speaking={speaking === 'tractor' && !paused}
        disabled={paused}
        aria-label="Трактор Тоша"
        onClick={() => tap('tractor')}
      >
        {(!ready || reduced) && <Tractor />}
        {speaking === 'tractor' && !paused && (
          <span className="farm-voice" aria-hidden>
            <Volume2 />
          </span>
        )}
      </button>
    </div>
  )
}
