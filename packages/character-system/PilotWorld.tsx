import { useState, useRef, useEffect } from 'react'
import type { WorldId, HeroId } from '../../content/lessons/library'
import { type Preferences, qualityLevel } from '../lesson-engine/preferences'
import type { SpeechWord } from './expression'
import { guidePics, type GuideGesture } from './guideData'
import { toys, type Toy } from '../contracts/scenery'
import { toyPic, worldPics, portraitPic } from './worlds'
export type StageProps = {
  world: WorldId
  hero: HeroId | 'none'
  paused: boolean
  reduced: boolean
  prefs: Preferences
  speaking: boolean
  speechWord?: SpeechWord | null
  action: 'hello' | 'idle' | 'hint' | 'success' | 'finish' | 'think'
  inspect?: number
  jump?: boolean
  gesture?: GuideGesture
  object?: string
  placement?: { x: number; y: number; size: number }
  className?: string
}
export default function PilotWorld(props: StageProps) {
  const { hero, world, object, prefs, reduced, placement } = props
  const panel = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  const [turn, look] = useState(0)
  ref.current = { ...props, inspect: turn }
  const quality = qualityLevel(prefs)
  const asset = [world, hero, object, quality].join('/')
  const [ready, show] = useState('')
  const still = quality === 'minimal' || reduced || prefs.quiet
  const rendered = !still && asset === ready
  useEffect(() => {
    const host = panel.current
    if (!host || still || !window.WebGL2RenderingContext) return
    let active = true,
      clear: (() => void) | undefined
    const fail = () => {
      if (active) {
        show('')
        clear?.()
        clear = undefined
      }
    }
    import('./pilotStage')
      .then(({ mount }) => {
        if (active)
          clear = mount(
            host,
            quality,
            () => ref.current,
            () => {
              if (active) show(asset)
            },
            fail,
          )
      })
      .catch(fail)
    return () => {
      active = false
      clear?.()
      show('')
    }
  }, [quality, still, asset])
  // Measure the scene itself. A narrow editor column can live inside a wide window.
  const [portrait, orient] = useState(false)
  useEffect(() => {
    const target = panel.current
    if (rendered || !target || !window.ResizeObserver) return
    const observer = new ResizeObserver(([{ contentRect: r }]) => orient(r.width < r.height * 1.3))
    observer.observe(target)
    return () => observer.disconnect()
  }, [rendered])
  const size = placement?.size ?? 100
  return (
    <>
      <div
        data-world={world}
        data-guide={hero}
        data-live={rendered}
        className={'pilot-world ' + (props.className ?? '')}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          containerType: 'size',
          pointerEvents: 'none',
          background: 'linear-gradient(#a2e2f9,#fff4c7)',
        }}
      >
        {!rendered && (
          <>
            {worldPics[world] && (
              <img
                alt=""
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
                src={portrait ? portraitPic(world) : worldPics[world]}
              />
            )}
            {hero !== 'none' && (
              <img
                alt=""
                src={guidePics[hero]}
                style={{
                  position: 'absolute',
                  width: object ? '41%' : '46%',
                  height: '81%',
                  left: object ? (placement && placement.x < 50 ? '52%' : '7%') : '27%',
                  bottom: portrait && !placement ? '15%' : '10%',
                  objectFit: 'contain',
                  objectPosition: 'center bottom',
                  filter: 'drop-shadow(0 6px 5px #25173940)',
                }}
              />
            )}
            {object && !placement && (
              <span
                style={{
                  position: 'absolute',
                  left: '71%',
                  top: '82%',
                  transform: 'translate(-50%,-50%)',
                  width: 'min(32%,67cqh)',
                  height: '10%',
                  borderRadius: '50%',
                  background: 'radial-gradient(ellipse closest-side,#a98768,#ffedc8 80%,#fff2d6)',
                  boxShadow: '0 4px 0 #f3bc67, 0 8px 0 #b87c46,0 11px 12px #68371c42',
                }}
              />
            )}
            {object && toyPic(object) && (
              <img
                alt=""
                src={toyPic(object)}
                style={{
                  position: 'absolute',
                  width: size * (portrait && !placement ? 0.325 : 0.28) + '%',
                  height: size * 0.5 + '%',
                  left: (placement?.x ?? 71) + '%',
                  top: (placement?.y ?? (portrait ? 58 : 52)) + '%',
                  objectFit: 'contain',
                  transform: 'translate(-50%,-50%)',
                  filter: 'drop-shadow(0 6px 6px #2517393b)',
                }}
              />
            )}
          </>
        )}
        <div
          ref={panel}
          style={{ position: 'absolute', inset: 0, visibility: rendered ? 'visible' : 'hidden' }}
        />
      </div>
      {rendered && object && !placement && !props.paused && (
        <button
          type="button"
          style={{
            position: 'absolute',
            zIndex: 1,
            bottom: '6%',
            right: '2%',
            borderRadius: 40,
            background: '#fffdf1',
            color: '#144a55',
            border: '2px solid #fff',
            boxShadow: '0 3px 7px #1e2f4129',
            width: '46px',
            minWidth: 46,
            height: 46,
            minHeight: 46,
            padding: 0,
            display: 'grid',
            placeItems: 'center',
          }}
          aria-label={'Рассмотреть предмет · ' + toys[object as Toy]}
          onClick={() => look((t) => t + 1)}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 17V9l7-4 7 4v8l-7 4zM9 9l7 4 7-4M16 13v8M5 18c-7 7 7 10 16 8 8-1 10-5 6-8M9 22l-4-4-2 5" />
          </svg>
        </button>
      )}
    </>
  )
}
