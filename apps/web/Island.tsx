import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ChevronLeft, X, LayoutGrid, Map, Play, Settings2 } from 'lucide-react'
import { library, worlds, type WorldId } from '../../content/lessons/library'
import { worldPics, toyPic } from '../../packages/character-system/worlds'
import { LessonMini } from './Studio'
import {
  loadPreferences,
  savePreferences,
  qualityLevel,
  type Preferences,
} from '../../packages/lesson-engine/preferences'
import Graphics from '../../packages/lesson-engine/Graphics'
import AAC, { Help } from '../../packages/lesson-engine/AAC'
import '../../packages/lesson-engine/lesson.css'
import fox from '../../art/paper/cast/luchik.webp'
import './island.css'

const ShortGames = lazy(() => import('../../packages/lesson-engine/ShortGames'))
const Theatre = lazy(() => import('../../packages/character-system/Theatre'))
const places: WorldId[] = [
  'forest',
  'farm',
  'letters',
  'numbers',
  'space',
  'studio',
  'feelings',
  'calm',
  'sea',
  'jobs',
  'home',
  'transport',
]
const locations: [string, string[]][] = places.map((key) => [
  worlds[key],
  library.filter((item) => item.worldId === key).map((item) => item.id),
])
export default function Island({
  storage,
  games = false,
  open,
  exit,
}: {
  storage: string
  games?: boolean
  open: (id: string) => void
  exit: () => void
}) {
  const [quick, play] = useState<WorldId | 'all' | null>(games ? 'all' : null)
  const [theatre, show] = useState(false)
  const [prefs, update] = useState(() => loadPreferences(storage))
  const [cards, grid] = useState(() => {
    try {
      return localStorage.getItem(storage + ':view') === 'grid'
    } catch {
      return false
    }
  })
  const [system, setSystem] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [section, pick] = useState<number | null>(null)
  const [failed, fallback] = useState(false)
  const [ready, loaded] = useState(false)
  const cursor = useRef(-1)
  const modal = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const q = qualityLevel(prefs)
  const mapAvailable =
    !failed && q !== 'minimal' && prefs.theme === 'normal' && !system && !prefs.quiet && !prefs.magnify
  const flat = cards || !mapAvailable
  function change(p: Partial<Preferences>) {
    const next = { ...prefs, ...p }
    update(next)
    savePreferences(storage, next)
  }
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const listener = () => setSystem(mq.matches)
    mq.addEventListener('change', listener)
    return () => mq.removeEventListener('change', listener)
  }, [])
  useEffect(() => {
    if (section === null) modal.current?.close()
    else modal.current?.showModal()
  }, [section])
  const stop = useRef(false)
  stop.current = section !== null
  useEffect(() => {
    if (flat || theatre || quick) return
    const el = area.current!
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    let active = true,
      clear: (() => void) | undefined
    const fail = () => {
      if (active) fallback(true)
    }
    import('../../packages/character-system/island')
      .then(({ mountIsland }) => {
        if (!active) return
        el.prepend(canvas)
        clear = mountIsland(
          canvas,
          q === 'high',
          q === 'low',
          prefs.effects && !prefs.gentle && !prefs.still,
          cursor,
          stop,
        )
        loaded(true)
      })
      .catch(fail)
    return () => {
      active = false
      clear?.()
      canvas.remove()
      loaded(false)
    }
  }, [theatre, quick, q, flat, prefs.effects, prefs.gentle, prefs.still])
  const selected = section !== null ? locations[section] : null
  const list = selected ? library.filter((l) => selected[1].includes(l.id)) : []
  if (quick)
    return (
      <Suspense fallback={<p>Открываем игры…</p>}>
        <ShortGames
          start={quick === 'all' ? undefined : quick}
          system={system}
          prefs={prefs}
          exit={() => (games ? exit() : play(null))}
        />
      </Suspense>
    )
  if (theatre)
    return (
      <Suspense fallback={<p>Открываем театр…</p>}>
        <Theatre
          prefs={prefs}
          illustrated={false}
          still={prefs.quiet || prefs.still || prefs.gentle || system || q === 'minimal'}
          exit={() => {
            pick(null)
            show(false)
          }}
        />
      </Suspense>
    )
  return (
    <main
      className={'archipelago' + (prefs.large ? ' arch-large' : '')}
      data-theme={prefs.theme}
      data-magnify={prefs.magnify}
    >
      <header>
        <button onClick={exit}>
          <ChevronLeft />
          Назад
        </button>
        <h1>Остров приключений</h1>
        <Help rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} />
        <button onClick={() => pick(-1)} aria-label="Пауза и настройки">
          <Settings2 />
        </button>
        <button onClick={() => play('all')}>Игры по шагам</button>
        {mapAvailable && (
          <button
            onClick={() => {
              grid(!cards)
              try {
                localStorage.setItem(storage + ':view', cards ? 'map' : 'grid')
              } catch {}
            }}
          >
            {cards ? <Map /> : <LayoutGrid />}
            {cards ? 'Карта' : 'Карточки'}
          </button>
        )}
      </header>
      <div ref={area} className={flat ? 'arch-list' : 'arch-map'} aria-label="Выбери место">
        {!flat && !ready && <p role="status">Открываем остров…</p>}
        {(flat || ready) &&
          locations.map(([name, ids], i) => (
            <button
              key={name}
              className="arch-place"
              onClick={() => pick(i)}
              onFocus={() => (cursor.current = i)}
              onBlur={() => (cursor.current = -1)}
              onPointerEnter={() => (cursor.current = i)}
              onPointerLeave={() => (cursor.current = -1)}
            >
              {flat && (
                <svg className="world-still" aria-hidden="true" viewBox="0 0 216 120">
                  <image
                    href={worldPics[places[i]]}
                    width="216"
                    height="120"
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <image
                    href={toyPic(library.find((item) => item.id === ids[0])!.object)}
                    x="59"
                    y="9"
                    width="98"
                    height="102"
                  />
                </svg>
              )}
              <span>{name}</span>
            </button>
          ))}
      </div>
      <div className="arch-footer">
        <img src={fox} alt="Лучик" />
        <strong>Выбери место для игры</strong>
        <span>Тренировка без записи в дневник</span>
      </div>
      <dialog ref={modal} aria-label={selected?.[0] ?? 'Настройки острова'} onCancel={() => pick(null)}>
        <div className="arch-sheet">
          <button aria-label="Закрыть" onClick={() => pick(null)}>
            <X />
          </button>
          <h2>{selected?.[0] ?? 'Пауза'}</h2>
          {section === 7 && (
            <p>
              Можно отдохнуть здесь. Расслабь плечи, подыши спокойно. Выбирай занятие, когда будешь
              готов.
            </p>
          )}
          {section === 7 && (
            <button
              className="arch-start"
              onClick={() => {
                pick(null)
                show(true)
              }}
            >
              <img src={fox} width="62" height="62" alt="" />
              Театр героев
              <Play />
            </button>
          )}
          {section !== null && section >= 0 && (
            <button
              className="arch-start sg-shortcut"
              onClick={() => {
                pick(null)
                play(places[section])
              }}
            >
              <LayoutGrid />
              Игры по шагам · 8 заданий
              <Play />
            </button>
          )}
          {list.map((l) => (
            <button key={l.id} className="arch-start" aria-label={l.title} onClick={() => open(l.id)}>
              <LessonMini id={l.id} />
              <span>
                <strong>{l.title}</strong>
                {l.draft && <small>Черновик</small>}
              </span>
              <Play />
            </button>
          ))}
          {section === -1 && (
            <>
              <Graphics prefs={prefs} change={change} />
              {prefs.magnify && (
                <p role="status">На острове включены карточки с увеличенными картинками.</p>
              )}
              <label>
                <input
                  type="checkbox"
                  disabled={system}
                  checked={system || prefs.quiet}
                  onChange={() => change({ quiet: !prefs.quiet })}
                />{' '}
                Без анимации
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={prefs.large}
                  onChange={() => change({ large: !prefs.large })}
                />{' '}
                Крупный текст
              </label>
              <button onClick={() => pick(null)}>
                <Play />
                Продолжить
              </button>
            </>
          )}
          {(section === -1 || section === 7) && (
            <div className="mm-lesson arch-aac" data-theme={prefs.theme}>
              <AAC voice={prefs.voice} volume={prefs.volume} rate={prefs.rate} />
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}
