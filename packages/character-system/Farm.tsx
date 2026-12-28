import { qualityLevel } from '../lesson-engine/preferences'
import type { GraphicsSettings } from '../contracts/learning'
import { Volume2 } from 'lucide-react'
import type { Signals } from './motion'
import { useState } from 'react'
import { worldPics } from './worlds'
import Players, { portrait } from './Players'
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
  reduced,
  paused,
  onHero,
  mood,
  speaking,
  speechWord,
}: Props) {
  const quality = qualityLevel(prefs)
  const [ready, setReady] = useState(false)
  const live = ready && !reduced && quality !== 'minimal'
  const parts = (
    [
      { id: 'luchik', hero: 'fox', name: 'Лисёнок Лучик' },
      { id: 'tosha', hero: 'tractor', name: 'Трактор Тоша' },
    ] as const
  ).map(({ id, hero, name }) => ({
    id,
    hero,
    name,
    speaking: speaking === hero,
    gesture:
      mood === 'success'
        ? 'happy'
        : mood === 'hint'
          ? 'give_hint'
          : scene === 1
            ? 'wave'
            : scene === 8
              ? 'goodbye'
              : speaking === hero
                ? 'talk'
                : 'idle',
  }))
  return (
    <div
      data-live={live}
      className={'farm-world' + (scene === 1 || scene === 8 ? ' farm-greeting' : '')}
      style={{ backgroundImage: 'url(' + worldPics.farm + ')', backgroundSize: '100% 100%' }}
    >
      <div hidden={!live} aria-hidden="true" className="farm-layer" />
      <Players
        parts={parts}
        ready={setReady}
        paused={paused}
        reduced={reduced || quality === 'minimal'}
        gentle={prefs.gentle}
        quality={quality}
        speechWord={speechWord}
      />
      {parts.map(({ id, hero, name }) => (
        <button
          key={hero}
          data-player={id}
          className={'farm-hit ' + hero}
          type="button"
          data-speaking={speaking === hero && !paused}
          disabled={paused}
          aria-label={name}
          onClick={() => onHero(hero)}
        >
          {!live && portrait(id)}
          {speaking === hero && !paused && (
            <span className="farm-voice" aria-hidden>
              <Volume2 />
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
