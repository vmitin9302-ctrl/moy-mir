import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Clapperboard, Pause, Play, RotateCcw } from 'lucide-react'
import { drawActor, pose, type Pose } from './puppet'
import { pen } from './ink'
import { blend } from './Players'
import { guideIds, guidePics, guideNames, type GuideId as Actor } from './guideData'
import { paintCurtain } from './proscenium'
import { cadence } from './cadence'
import './theatre.css'
import AAC, { Help } from '../lesson-engine/AAC'
import { qualityLevel, type Preferences } from '../lesson-engine/preferences'

const labels = {
  wave: 'Привет',
  clap: 'Хлопки',
  celebrate: 'Ура!',
  goodbye: 'До встречи',
  happy: 'Радость',
  smile: 'Улыбка',
  think: 'Раздумье',
  surprise: 'Удивление',
  talk: 'Разговор',
  blink: 'Моргание',
  idle: 'Отдых',
  breathing: 'Дыхание',
  walk: 'Шаг',
  run: 'Бег',
  sit: 'Сесть',
  stand_up: 'Встать',
  drive: 'Поездка',
  look_left: 'Взгляд влево',
  look_right: 'Взгляд вправо',
  look_at_object: 'Посмотреть вниз',
  point_left: 'Показать влево',
  point_right: 'Показать вправо',
  point_down: 'Показать вниз',
  give_hint: 'Подсказка',
}
type Clip = keyof typeof labels
type Selection = Clip | 'show'
const shows: Record<Actor, Clip[]> = {
  luchik: ['wave', 'look_right', 'surprise', 'clap', 'goodbye'],
  tosha: ['wave', 'look_left', 'surprise', 'happy', 'smile'],
  sonya: ['wave', 'think', 'point_left', 'smile', 'goodbye'],
  plyusha: ['wave', 'look_left', 'surprise', 'happy', 'goodbye'],
  pryg: ['wave', 'point_right', 'look_left', 'celebrate', 'goodbye'],
  bip: ['wave', 'look_left', 'look_right', 'surprise', 'happy'],
  murchik: ['wave', 'think', 'give_hint', 'celebrate', 'goodbye'],
  shurshik: ['wave', 'point_down', 'surprise', 'smile', 'goodbye'],
  iskorka: ['wave', 'look_right', 'point_left', 'happy', 'goodbye'],
  ponya: ['wave', 'give_hint', 'think', 'smile', 'goodbye'],
}
const other: [string, Clip[]][] = [
  ['Жесты', ['wave', 'celebrate', 'goodbye', 'give_hint', 'point_left', 'point_right', 'point_down']],
  [
    'Выражение лица',
    ['smile', 'happy', 'surprise', 'think', 'blink', 'talk', 'look_left', 'look_right'],
  ],
  ['Движения', ['idle', 'breathing']],
]
const groups: Partial<Record<Actor, [string, Clip[]][]>> = {
  luchik: [
    [
      'Жесты',
      ['wave', 'clap', 'celebrate', 'goodbye', 'give_hint', 'point_left', 'point_right', 'point_down'],
    ],
    [
      'Выражение лица',
      [
        'smile',
        'happy',
        'surprise',
        'think',
        'blink',
        'talk',
        'look_left',
        'look_right',
        'look_at_object',
      ],
    ],
    ['Движения', ['idle', 'breathing', 'walk', 'run', 'sit', 'stand_up']],
  ],
  tosha: [
    ['Движения', ['drive', 'wave', 'idle']],
    ['Выражение лица', ['happy', 'smile', 'surprise', 'talk', 'blink', 'look_left', 'look_right']],
  ],
}
const gallery = import.meta.glob<string>('../../art/paper/cast/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
type Player = {
  sample: (clip: Clip | null, t: number, transition?: boolean, wink?: number) => void
  rotate: (dir: number) => void
}
function stage(
  host: HTMLElement,
  actor: Actor,
  low: boolean,
  ready: (p: Player) => void,
  fail: () => void,
) {
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) {
    fail()
    return
  }
  canvas.dataset.render = '2d'
  const curtain = document.createElement('canvas')
  curtain.className = 'theatre-sky'
  host.before(curtain)
  host.append(canvas)
  let current = pose(actor, 'idle', 0, 0, true)
  let before: Pose | undefined,
    face = 0
  const draw = () => {
    const w = canvas.width,
      h = canvas.height
    c.clearRect(0, 0, w, h)
    const k = Math.min(h / 418, w / 447)
    c.save()
    c.translate(w * 0.5, h * 0.869)
    c.scale(k, k)
    const { oval, box } = pen(c)
    oval(0, 20, 186, 25, '#47263c77')
    box(-181, -1, 362, 24, 11, '#8b4857', '#572746', 3)
    oval(0, 10, 181, 25, '#90435f', '#ffca62', 3)
    oval(0, 1, 181, 25, '#f8c183', '#773247', 4)
    oval(0, 1, 161, 21, '#ffe7ac', '#e99767', 2)
    for (let j = -6; j <= 6; j++) {
      const angle = j * 0.23
      oval(176 * Math.sin(angle), 6 + 24 * Math.cos(angle), 2.8, 2.8, '#fff59c')
    }
    oval(0, 2, actor === 'tosha' ? 142 : 87, 11, '#81444f3b')
    drawActor(c, actor, {
      ...current,
      gaze: Math.max(-1, Math.min(1, current.gaze + face)),
      tilt: current.tilt + face * 0.078,
    })
    c.restore()
  }
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    const ratio = Math.min(devicePixelRatio, low ? 1 : 2, 2400 / w)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    paintCurtain(curtain, w, h)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  canvas.addEventListener('contextlost', fail)
  resize()
  ready({
    sample(clip, t, transition = false, wink) {
      if (transition) before = current
      if (!clip) {
        face = 0
        before = undefined
      }
      const next = pose(actor, clip ?? 'idle', t, t, !clip)
      if (wink !== undefined) next.wink = pose(actor, 'blink', wink, wink).wink
      if (before && t < 0.24) blend(before, next, t / 0.24)
      else before = undefined
      current = next
      draw()
    },
    rotate(dir) {
      face = Math.max(-1, Math.min(1, face + dir))
      draw()
    },
  })
  return () => {
    observer.disconnect()
    canvas.removeEventListener('contextlost', fail)
    canvas.remove()
    curtain.remove()
  }
}
export default function Theatre({
  exit,
  prefs,
  still = false,
  illustrated = false,
}: {
  exit: () => void
  prefs: Preferences
  still?: boolean
  illustrated?: boolean
}) {
  const low = qualityLevel(prefs) === 'low'
  const [actor, choose] = useState<Actor>('luchik')
  const [failed, fallback] = useState(illustrated)
  const [loaded, load] = useState(false)
  const [clip, pick] = useState<Selection | null>(null)
  const [waiting, setWaiting] = useState(true)
  const duration = clip === 'show' ? shows[actor].length * 2 : 2
  const [running, play] = useState(false)
  const [frame, setFrame] = useState(0)
  const [view, setView] = useState('front')
  const host = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const time = useRef(0)
  const selected = { name: guideNames[actor], image: guidePics[actor] }
  function seek(t: number, id = clip, transition = false) {
    time.current = t
    setFrame(Math.round(t * 24))
    if (id === 'show') {
      const i = Math.min(Math.floor(t / 2), shows[actor].length - 1)
      const blink = (t + 0.86) % 3.95
      player.current?.sample(
        shows[actor][i],
        t - 2 * i,
        transition,
        blink < 0.52 ? 0.58 + blink * 1.52 : undefined,
      )
    } else player.current?.sample(id, t, transition)
  }
  function pause() {
    setWaiting(false)
    play(false)
  }
  function reset() {
    pause()
    pick(null)
    seek(0, null)
  }
  const strip = useRef<HTMLDivElement>(null)
  function chooseActor(key: Actor) {
    if (key === actor) return
    reset()
    load(false)
    setWaiting(true)
    choose(key)
    setView('front')
    list.current?.scrollTo(0, 0)
  }
  function stepActor(direction: number) {
    const index = (guideIds.indexOf(actor) + direction + guideIds.length) % guideIds.length
    chooseActor(guideIds[index])
  }
  useEffect(() => {
    const row = strip.current
    const active = row?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!active || !row) return
    const outer = row.getBoundingClientRect(),
      inner = active.getBoundingClientRect()
    if (inner.left < outer.left || inner.right > outer.right)
      row.scrollLeft += (inner.left + inner.right - outer.left - outer.right) / 2
  }, [actor])
  function select(id: Selection) {
    setWaiting(false)
    pick(id)
    seek(still ? (id === 'clap' ? 2 / 3 : id === 'talk' ? 0.5 : id === 'sit' ? 2 : 1) : 0, id, !still)
    play(!still)
  }
  useEffect(() => {
    if (failed) return
    let clear: (() => void) | undefined
    try {
      clear = stage(
        host.current!,
        actor,
        low,
        (p) => {
          player.current = p
          load(true)
        },
        () => {
          play(false)
          fallback(true)
        },
      )
    } catch {
      fallback(true)
    }
    return () => {
      clear?.()
      player.current = null
    }
  }, [actor, failed, low])
  useEffect(() => {
    const stop = () => {
      if (document.hidden) play(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit()
    }
    document.addEventListener('visibilitychange', stop)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', stop)
      document.removeEventListener('keydown', key)
    }
  }, [exit])
  useEffect(() => {
    if (still) {
      play(false)
      return
    }
    if (!clip && waiting && loaded && prefs.effects && !prefs.gentle && !failed) {
      let id = 0,
        previous = performance.now(),
        elapsed = 0
      const due = cadence(30)
      const idle = (now: number) => {
        if (document.hidden) previous = now
        else if (due(now)) {
          elapsed += Math.min(0.075, (now - previous) * 0.001)
          previous = now
          const blink = (elapsed + 2.17) % 4.82
          player.current?.sample(
            'idle',
            (elapsed * 0.53) % 2,
            false,
            blink < 1.36 ? blink * 1.42 : undefined,
          )
        }
        id = requestAnimationFrame(idle)
      }
      id = requestAnimationFrame(idle)
      return () => cancelAnimationFrame(id)
    }
    if (!running || !clip) return
    let then = performance.now(),
      id = 0
    const due = cadence(low || prefs.gentle ? 30 : 60)
    function tick(now: number) {
      const elapsed = now - then
      if (elapsed > 0 && due(now)) {
        then = now
        const t = Math.min(
          duration,
          time.current + Math.min(0.1, elapsed * 0.001) * (prefs.gentle ? 0.68 : 1),
        )
        seek(t)
        if (t === duration) {
          play(false)
          return
        }
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [clip, running, still, prefs.gentle, prefs.effects, waiting, loaded, failed, actor, duration, low])
  return (
    <main className="theatre">
      <header>
        <button onClick={exit}>
          <ArrowLeft />
          Назад
        </button>
        <h1>Театр героев</h1>
        <div className="mm-lesson theatre-aac" data-theme={prefs.theme}>
          <Help rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} pause={pause} />
          <AAC rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} onOpen={pause} />
        </div>
        <div className="theatre-roster">
          <button aria-label="Предыдущий герой" onClick={() => stepActor(-1)}>
            <ChevronLeft />
          </button>
          <div ref={strip} className="theatre-cast" role="group" aria-label="Выбери героя">
            {guideIds.map((key) => (
              <button key={key} aria-pressed={actor === key} onClick={() => chooseActor(key)}>
                <img src={guidePics[key]} alt="" />
                {guideNames[key]}
              </button>
            ))}
          </div>
          <button aria-label="Следующий герой" onClick={() => stepActor(1)}>
            <ChevronRight />
          </button>
        </div>
      </header>
      <div className="theatre-layout">
        <section className="theatre-show" aria-label="Сцена">
          <div className="theatre-stage">
            <div
              ref={host}
              className="theatre-canvas"
              role="img"
              aria-label={
                selected.name + (clip ? ' · ' + (clip === 'show' ? 'Сценка' : labels[clip]) : '')
              }
              data-ready={loaded && !failed}
            >
              {failed ? (
                <img
                  src={
                    gallery[
                      '../../art/paper/cast/' + actor + (view === 'front' ? '' : '-' + view) + '.webp'
                    ]
                  }
                  alt={selected.name}
                />
              ) : (
                !loaded && <img src={selected.image} alt="" />
              )}
            </div>
            {loaded && !failed && (
              <>
                <button aria-label="Посмотреть влево" onClick={() => player.current?.rotate(-1)}>
                  <ChevronLeft />
                </button>
                <button aria-label="Посмотреть вправо" onClick={() => player.current?.rotate(1)}>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          {!failed && (
            <div className="theatre-controls">
              <strong role="status">
                {!loaded
                  ? 'Готовим сцену…'
                  : clip === 'show'
                    ? 'Сценка'
                    : clip
                      ? labels[clip]
                      : 'Выбери движение'}
              </strong>
              <input
                aria-label="Кадр движения"
                type="range"
                min={0}
                max={duration * 24}
                disabled={!clip}
                value={frame}
                onChange={(e) => {
                  play(false)
                  seek(+e.target.value / 24)
                }}
              />
              {!still && (
                <button
                  disabled={!clip}
                  onClick={() => {
                    if (time.current >= duration) seek(0, clip, true)
                    play(!running)
                  }}
                >
                  {running ? <Pause /> : <Play />}
                  {running
                    ? 'Пауза'
                    : !clip
                      ? 'Показать'
                      : frame >= duration * 24
                        ? 'Повторить'
                        : 'Продолжить'}
                </button>
              )}
              <button onClick={reset} disabled={!loaded}>
                <RotateCcw />
                Сбросить
              </button>
            </div>
          )}
        </section>
        <div className="theatre-choices" ref={list}>
          {failed ? (
            <>
              <h2>Выбери позу</h2>
              <p>Доступны рисунки героев.</p>
              {Object.entries({
                front: 'Спереди',
                happy: 'Радость',
                think: 'Раздумье',
                wave: 'С жестом',
              }).map(([key, value]) => (
                <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>
                  {value}
                </button>
              ))}
            </>
          ) : (
            (groups[actor] ?? other).map(([title, items], index) => (
              <section key={title}>
                <h2>
                  {title}
                  {index === 0 && !still && (
                    <button
                      className="theatre-playlist"
                      aria-pressed={clip === 'show'}
                      disabled={!loaded}
                      onClick={() => select('show')}
                    >
                      <Clapperboard />
                      Сценка
                    </button>
                  )}
                </h2>
                <div>
                  {items.map((id) => (
                    <button
                      key={id}
                      disabled={!loaded}
                      data-clip={id}
                      aria-pressed={clip === id}
                      onClick={() => select(id)}
                    >
                      {labels[id]}
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </main>
  )
}
