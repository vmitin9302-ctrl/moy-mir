import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ChevronLeft, X, LayoutGrid, Map, Play, Settings2, CloudSun } from 'lucide-react'
import { library } from '../../content/lessons/library'
import { LessonMini } from './Studio'
import {
  loadPreferences,
  savePreferences,
  qualityLevel,
  type Preferences,
} from '../../packages/lesson-engine/preferences'
import Graphics from '../../packages/lesson-engine/Graphics'
import AAC from '../../packages/lesson-engine/AAC'
import '../../packages/lesson-engine/lesson.css'
import fox from '../../art/characters/luchik/quiet.webp'
import './island.css'

const Theatre = lazy(() => import('../../packages/character-system/Theatre'))
const locations: [string, string[]][] = [
  ['Волшебный лес', ['seasons', 'habitats', 'compare']],
  ['Весёлая ферма', ['harvest']],
  ['Домик букв', ['letters']],
  ['Город цифр', ['counting', 'market', 'travel']],
  ['Космическая станция', ['shapes']],
  ['Мастерская творчества', ['palette']],
  ['Домик эмоций', ['emotions', 'routine']],
  ['Остров отдыха', ['reef']],
]
export default function Island({
  storage,
  open,
  exit,
}: {
  storage: string
  open: (id: string) => void
  exit: () => void
}) {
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
    if (flat || theatre) return
    const el = area.current!
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    let active = true,
      clear: (() => void) | undefined
    const fail = () => {
      if (active) fallback(true)
    }
    canvas.addEventListener('webglcontextlost', fail)
    import('../../packages/character-system/island')
      .then(({ mountIsland }) => {
        if (!active) return
        el.prepend(canvas)
        clear = mountIsland(
          canvas,
          q === 'high',
          q === 'low',
          prefs.effects && !prefs.gentle,
          cursor,
          stop,
        )
        loaded(true)
      })
      .catch(fail)
    return () => {
      active = false
      canvas.removeEventListener('webglcontextlost', fail)
      clear?.()
      canvas.remove()
      loaded(false)
    }
  }, [theatre, q, flat, prefs.effects, prefs.gentle])
  const selected = section !== null ? locations[section] : null
  const list = selected ? library.filter((l) => selected[1].includes(l.id)) : []
  if (theatre)
    return (
      <Suspense fallback={<p>Открываем театр…</p>}>
        <Theatre
          prefs={prefs}
          illustrated={q === 'minimal'}
          still={prefs.quiet || prefs.still || prefs.gentle || system || flat}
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
        <button onClick={() => pick(-1)} aria-label="Пауза и настройки">
          <Settings2 />
        </button>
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
              {flat && (i === 7 ? <CloudSun /> : <LessonMini id={ids[0]} />)}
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
              Можно отдохнуть здесь. Расслабь плечи, подыши спокойно. Когда захочешь, поиграй с рыбкой.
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
          {list.map((l) => (
            <button key={l.id} className="arch-start" onClick={() => open(l.id)}>
              <LessonMini id={l.id} />
              <strong>{l.title}</strong>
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
