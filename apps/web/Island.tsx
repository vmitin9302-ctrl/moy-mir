import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ChevronLeft, X, LayoutGrid, Map, Play, Settings2 } from 'lucide-react'
import { library, worlds, type WorldId } from '../../content/lessons/library'
import IslandGreeting from '../../packages/character-system/IslandGreeting'
import GameLength, { type Steps } from '../../packages/lesson-engine/GameLength'
import { isletPic, places } from '../../packages/character-system/worlds'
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

const AirWriting = lazy(() => import('../../packages/lesson-engine/AirWriting'))
const ShortGames = lazy(() => import('../../packages/lesson-engine/ShortGames'))
const Theatre = lazy(() => import('../../packages/character-system/Theatre'))
export default function Island({
  storage,
  start,
  open,
  exit,
  family,
}: {
  storage: string
  start?: 'all' | 'writing' | 'cartoons'
  open: (id: string) => void
  exit: () => void
  family?: (world: WorldId) => void
}) {
  const [quick, play] = useState<WorldId | 'all' | 'writing' | null>(
    start === 'cartoons' ? 'all' : (start ?? null),
  )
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
  const [length, setLength] = useState<Steps>(start === 'cartoons' ? 1 : 8)
  const modal = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const q = qualityLevel(prefs)
  const mapAvailable =
    !failed &&
    q !== 'minimal' &&
    prefs.theme === 'normal' &&
    !system &&
    !prefs.quiet &&
    !prefs.magnify
  const flat = cards || !mapAvailable
  const motion = !flat && q !== 'low' && prefs.effects && !prefs.gentle && !prefs.still
  function change(p: Partial<Preferences>) {
    const next = { ...prefs, ...p }
    update(next)
    savePreferences(storage, next)
  }
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const listener = () => setSystem(mq.matches)
    mq.addEventListener('change', listener)
    listener()
    return () => mq.removeEventListener('change', listener)
  }, [])
  useEffect(() => {
    if (section === null) modal.current?.close()
    else modal.current?.showModal()
  }, [section])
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
        clear = mountIsland(canvas, q === 'high', q === 'low', motion, fail)
        loaded(true)
      })
      .catch(fail)
    return () => {
      active = false
      clear?.()
      canvas.remove()
      loaded(false)
    }
  }, [theatre, quick, q, flat, motion])
  const selected = section === null ? undefined : places[section]
  const title = selected ? worlds[selected] : undefined
  const list = selected ? library.filter((l) => l.worldId === selected) : []
  const leaveGame = () => (start ? exit() : play(null))
  if (quick === 'writing')
    return (
      <Suspense fallback={<p>Открываем прописи…</p>}>
        <AirWriting prefs={prefs} system={system} exit={leaveGame} />
      </Suspense>
    )
  if (quick)
    return (
      <Suspense fallback={<p>Открываем игры…</p>}>
        <ShortGames
          family={family}
          length={length}
          setLength={setLength}
          start={quick === 'all' ? undefined : quick}
          system={system}
          prefs={prefs}
          exit={leaveGame}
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
        <button onClick={() => play('writing')}>Прописи</button>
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
          places.map((world, i) => (
            <button key={world} className="arch-place" onClick={() => pick(i)}>
              {flat && (
                <svg className="world-still" aria-hidden="true" viewBox="0 0 280 184">
                  <image href={isletPic(world)} width="280" height="184" />
                </svg>
              )}
              <span>{worlds[world]}</span>
            </button>
          ))}
      </div>
      <div className="arch-footer">
        <img src={fox} alt="Лучик" />
        <strong>Выбери место для игры</strong>
        <span>{family ? 'Можно играть в своём темпе' : 'Тренировка без записи в дневник'}</span>
      </div>
      <dialog
        ref={modal}
        data-place={!!selected}
        aria-label={title ?? 'Настройки острова'}
        onCancel={() => pick(null)}
      >
        <div className="arch-sheet">
          <button aria-label="Закрыть" onClick={() => pick(null)}>
            <X />
          </button>
          {selected ? (
            <div className="arch-welcome">
              <IslandGreeting world={selected} animate={motion && selected !== 'calm'} />
              <h2>{title}</h2>
            </div>
          ) : (
            <h2>Пауза</h2>
          )}
          {selected === 'calm' && (
            <p>
              Можно отдохнуть здесь. Расслабь плечи, подыши спокойно. Выбирай занятие, когда будешь
              готов.
            </p>
          )}
          {selected === 'calm' && (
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
          {selected && (
            <div className="arch-play">
              <button
                className="arch-start sg-shortcut"
                aria-label={
                  'Игры по шагам · ' +
                  (length === 1
                    ? 'Мультик'
                    : length === 2
                      ? 'Помоги героям'
                      : length === 8
                        ? '8 заданий'
                        : length === 4
                          ? 'История'
                          : '3 задания')
                }
                onClick={() => {
                  pick(null)
                  play(selected)
                }}
              >
                <Play />
                Игры по шагам
              </button>
              <GameLength length={length} setLength={setLength} />
            </div>
          )}
          {list.map((l) => (
            <button
              key={l.id}
              className="arch-start"
              aria-label={l.title}
              onClick={() => open(l.id)}
            >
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
          {(section === -1 || selected === 'calm') && (
            <div className="mm-lesson arch-aac" data-theme={prefs.theme}>
              <AAC voice={prefs.voice} volume={prefs.volume} rate={prefs.rate} />
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}
