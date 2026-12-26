import { qualityLevel } from '../lesson-engine/preferences'
import type { GraphicsSettings } from '../contracts/learning'
import { Volume2 } from 'lucide-react'
import type { Signals } from './performance'
import { useEffect, useRef, useState } from 'react'
import foxPic from '../../art/characters/luchik/quiet.webp'
import tractorPic from '../../art/characters/tosha/quiet.webp'
import { Meadow } from './Meadow'
import './farm.css'

export type Hero = 'fox' | 'tractor'
type Props = Pick<Signals, 'mood' | 'speaking' | 'speechWord'> & {
  picked: number[]
  prefs: GraphicsSettings
  scene: number
  reduced: boolean
  paused: boolean
  onHero: (hero: Hero) => void
}

export default function Farm({
  scene,
  prefs,
  picked,
  reduced,
  paused,
  onHero,
  mood,
  speaking,
  speechWord,
}: Props) {
  reduced = reduced || qualityLevel(prefs) === 'minimal'
  const layer = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const controls = useRef<Signals>({ scene, paused, mood, speaking, speechWord, fox: 0, tractor: 0 })
  useEffect(() => {
    Object.assign(controls.current, { scene, picked, paused, mood, speaking, speechWord })
  }, [scene, picked, paused, mood, speaking, speechWord])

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
    const stage = container.closest('.mm-stage')!
    function hover(e: PointerEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-fruit]')
      controls.current.hover = el ? Number(el.dataset.fruit) : -1
    }
    stage.addEventListener('pointerover', hover as EventListener)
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
        dispose = mount(
          canvas,
          context,
          controls.current,
          prefs,
          () => {
            if (active) setReady(true)
          },
          fallback,
        )
      })
      .catch(fallback)
    return () => {
      active = false
      stage.removeEventListener('pointerover', hover as EventListener)
      canvas.removeEventListener('webglcontextlost', fallback)
      dispose?.()
      canvas.remove()
      setReady(false)
    }
  }, [reduced, prefs.quality, prefs.effects, prefs.still, prefs.gentle, prefs.magnify])

  function tap(hero: Hero) {
    controls.current[hero]++
    onHero(hero)
  }

  return (
    <div
      data-live={ready && !reduced}
      className={scene === 1 || scene === 8 ? 'farm-world farm-greeting' : 'farm-world'}
    >
      {!ready && <Meadow />}
      <div ref={layer} hidden={reduced} aria-hidden="true" className="farm-layer" />
      <button
        className="farm-hit fox"
        type="button"
        data-speaking={speaking === 'fox' && !paused}
        disabled={paused}
        aria-label="Лисёнок Лучик"
        onClick={() => tap('fox')}
      >
        {(!ready || reduced) && <img src={foxPic} alt="" />}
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
        {(!ready || reduced) && <img src={tractorPic} alt="" />}
        {speaking === 'tractor' && !paused && (
          <span className="farm-voice" aria-hidden>
            <Volume2 />
          </span>
        )}
      </button>
    </div>
  )
}
