import { useState } from 'react'
import type { WorldId, HeroId } from '../../content/lessons/library'
import { type Preferences, qualityLevel } from '../lesson-engine/preferences'
import type { SpeechWord } from './expression'
import { type GuideGesture } from './guideData'
import { toys, type Toy } from '../contracts/scenery'
import { toyPic, worldPics } from './worlds'
export type StageProps = {
  world: WorldId
  hero: HeroId | 'none'
  paused: boolean
  reduced: boolean
  prefs: Preferences
  speaking: boolean
  speechWord?: SpeechWord | null
  action: 'hello' | 'idle' | 'hint' | 'success' | 'finish' | 'think'
  jump?: boolean
  gesture?: GuideGesture
  object?: string
  placement?: { x: number; y: number; size: number }
  className?: string
}
import Players, { portrait } from './Players'
import { ZoomIn, ZoomOut } from 'lucide-react'
const movements = {
  hello: 'wave',
  idle: 'idle',
  hint: 'give_hint',
  success: 'happy',
  finish: 'goodbye',
  think: 'think',
}
export default function PilotWorld(props: StageProps) {
  const { hero, world, object, prefs, reduced, placement, speaking, paused, speechWord } = props
  const quality = qualityLevel(prefs)
  const still = quality === 'minimal' || reduced || prefs.quiet
  const [loaded, ready] = useState(false)
  const [zoom, look] = useState('')
  const bigger = !!object && zoom === object && !placement
  const size = placement?.size ?? (bigger ? 145 : prefs.magnify ? 116 : 100)
  const gesture =
    props.jump && props.action === 'idle' ? 'jump' : (props.gesture ?? movements[props.action])
  const animated = !still && loaded && hero !== 'none'
  return (
    <>
      <div
        data-world={world}
        data-guide={hero}
        data-live={animated}
        className={'pilot-world ' + (props.className ?? '')}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          background: '#c3efe6',
        }}
      >
        <img
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
          src={worldPics[world]}
        />
        {hero !== 'none' && (
          <>
            <div
              data-player={hero}
              style={{
                position: 'absolute',
                width: object ? '43%' : '68%',
                height: '85%',
                left: object ? (placement && placement.x < 50 ? '53%' : '4%') : '16%',
                bottom: '6%',
              }}
            >
              {!animated && portrait(hero)}
            </div>
            <Players
              parts={[{ id: hero, gesture, speaking }]}
              ready={ready}
              paused={paused}
              reduced={still}
              gentle={prefs.gentle}
              quality={quality}
              speechWord={speechWord}
            />
          </>
        )}
        {object && !placement && (
          <span
            style={{
              position: 'absolute',
              left: '53%',
              top: '78%',
              width: '36%',
              height: '9%',
              borderRadius: '50%',
              background: '#533a5830',
            }}
          />
        )}
        {object && toyPic(object) && (
          <img
            alt=""
            src={toyPic(object)}
            data-item={object}
            style={{
              position: 'absolute',
              width: size * 0.29 + '%',
              height: size * 0.51 + '%',
              left: (placement?.x ?? 71) + '%',
              top: (placement?.y ?? (bigger ? 47 : 55)) + '%',
              objectFit: 'contain',
              transform: 'translate(-50%,-50%)',
              filter: 'drop-shadow(0 4px 0 #fff9)',
              transition: still || paused || prefs.gentle ? 'none' : 'width .25s,height .25s,top .25s',
            }}
          />
        )}
      </div>
      {object && !placement && !paused && (
        <button
          type="button"
          aria-pressed={bigger}
          aria-label={'Рассмотреть предмет · ' + toys[object as Toy]}
          style={{
            position: 'absolute',
            zIndex: 1,
            bottom: '5%',
            right: '2%',
            borderRadius: '50%',
            background: '#fffdf3',
            color: '#154e65',
            border: '2px solid white',
            boxShadow: '0 3px 5px #24496636',
            padding: 0,
            width: 48,
            height: 48,
            minWidth: 48,
            minHeight: 48,
            display: 'grid',
            placeItems: 'center',
          }}
          onClick={() => look(bigger ? '' : object)}
        >
          {bigger ? <ZoomOut /> : <ZoomIn />}
        </button>
      )}
    </>
  )
}
