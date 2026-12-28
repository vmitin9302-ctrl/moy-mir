import { qualityLevel, type Preferences } from '../lesson-engine/preferences'
import type { Signals } from './motion'
import Players from './Players'
import './world.css'
type Hero = 'fox' | 'tractor'
type Props = {
  id: string
  prefs: Preferences
  ready: (value: boolean) => void
  signals: Omit<Signals, Hero>
  onHero: (hero: Hero) => void
}
export default function World({ id, prefs, ready, signals, onHero }: Props) {
  const pair = ['travel', 'market', 'shapes'].includes(id)
  const parts = (
    [
      { id: 'luchik', hero: 'fox', name: 'Лисёнок Лучик' },
      { id: 'tosha', hero: 'tractor', name: 'Трактор Тоша' },
    ] as const
  )
    .slice(0, pair ? 2 : 1)
    .map(({ id, hero, name }) => ({
      id,
      name,
      hero,
      speaking: signals.speaking === hero,
      gesture:
        signals.mood === 'success'
          ? 'happy'
          : signals.mood === 'hint'
            ? 'give_hint'
            : signals.speaking === hero
              ? 'talk'
              : signals.scene === 2
                ? 'wave'
                : 'idle',
    }))
  return (
    <div className="lesson-world">
      <Players
        parts={parts}
        paused={signals.paused}
        gentle={prefs.gentle}
        quality={qualityLevel(prefs)}
        speechWord={signals.speechWord}
        lesson={id}
        ready={ready}
      />
      {parts.map(({ id, hero, name }) => (
        <button
          data-player={id}
          key={id}
          type="button"
          className={'world-' + hero}
          disabled={signals.paused}
          data-speaking={signals.speaking === hero}
          aria-label={name}
          onClick={() => onHero(hero)}
        />
      ))}
    </div>
  )
}
