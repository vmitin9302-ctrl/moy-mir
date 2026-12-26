import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Star } from 'lucide-react'
import * as T from 'three'
import { loadGuide, guideIds, guidePics, guideNames, type GuideId as Actor } from './cast'
import { lightRig, studio } from './garden'
import './theatre.css'
import AAC, { Help } from '../lesson-engine/AAC'
import type { Preferences } from '../lesson-engine/preferences'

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
const gallery = import.meta.glob<string>('../../art/characters/*/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})
type Player = { sample: (clip: Clip | null, t: number) => void; rotate: (dir: number) => void }

function stage(host: HTMLElement, actor: Actor, ready: (p: Player) => void, fail: () => void) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!gl) {
    fail()
    return
  }
  host.append(canvas)
  canvas.addEventListener('webglcontextlost', fail)
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60)
  const fox = actor !== 'tosha',
    center = fox ? 1.61 : 1.2
  camera.position.set(0, center + 4, 20)
  camera.lookAt(0, center, 0)
  const factory = studio(false, true)
  const pivot = new T.Group(),
    marks = new T.Group()
  scene.add(pivot)
  pivot.add(marks)
  const shade = factory.batch(pivot)
  if (fox) {
    shade.shadow(-0.1, 0, 1.29, 1.08)
    for (const side of [-1, 1]) shade.shadow(0.265 * side, 0.096, 0.395, 0.48)
  } else {
    shade.shadow(0, 0, 1.69, 1.72)
    shade.shadow(0, -1.86, 1.39, 1.39)
    for (const side of [-1, 1])
      for (const z of [-1.82, -0.619 + 0.84, 0.851 + 0.84]) shade.shadow(side * 0.87, z, 0.42, 0.55)
  }
  const cleanup = [lightRig(scene, renderer, false), shade.finish()]
  const radius = fox ? 1.998 : 3.13
  const platform = new T.CylinderGeometry(radius, radius, 1, 96)
  for (const [y, h, color] of [
    [-0.051, 0.1, 0xffe2a1],
    [-0.13, 0.06, 0xffb248],
    [-0.209, 0.1, 0x138889],
  ]) {
    const mat = new T.MeshStandardMaterial({ color })
    const layer = new T.Mesh(platform, mat)
    layer.position.y = y
    layer.scale.y = h
    scene.add(layer)
    cleanup.push(() => mat.dispose())
  }
  const track = factory.batch(marks)
  const step = fox ? 0.42 : 0.58
  for (const side of [-1, 1])
    for (let i = -5; i <= 5; i++)
      track.put(
        'block',
        0xa95920,
        side * (fox ? 0.64 : 1.27),
        0.012,
        i * step,
        0.045,
        0.008,
        step * 0.28,
      )
  cleanup.push(track.finish())
  marks.visible = false
  let alive = true,
    loaded = false
  const draw = () => {
    if (loaded && alive) renderer.render(scene, camera)
  }
  function size() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    const height = Math.max(fox ? 4.66 : 4.42, ((fox ? 4.55 : 6.84) * h) / w)
    camera.left = (-height * w) / h / 2
    camera.right = -camera.left
    camera.top = height / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 1540 / w, 1250 / h))
    renderer.setSize(w, h, false)
    draw()
  }
  const observer = new ResizeObserver(size)
  observer.observe(host)
  size()
  loadGuide(
    actor,
    ({ scene: model, animations }) => {
      const mixer = new T.AnimationMixer(model)
      const dispose = () => {
        mixer.stopAllAction()
        mixer.uncacheRoot(model)
        model.traverse((node) => {
          if (node instanceof T.SkinnedMesh) node.skeleton.dispose()
          if (node instanceof T.Mesh) {
            node.geometry.dispose()
            for (const material of [node.material].flat()) material.dispose()
          }
        })
      }
      if (!alive) {
        dispose()
        return
      }
      cleanup.push(dispose)
      model.position.z = fox ? 0 : 0.84
      pivot.add(model)
      let selected: Clip | null = null,
        angle = 0,
        action: T.AnimationAction | undefined
      const home = fox ? 0.21 : -0.65
      pivot.rotation.y = home
      const markTransform = new T.Matrix4()
      const player: Player = {
        sample(clip, t) {
          const moving = clip === 'walk' || clip === 'run' || clip === 'drive'
          if (selected !== clip) {
            selected = clip
            mixer.stopAllAction()
            const source = animations.find((a) => a.name === clip)
            action = source ? mixer.clipAction(source) : undefined
            if (action) {
              action.setLoop(T.LoopOnce, 1).play()
              action.paused = true
              action.clampWhenFinished = true
            }
          }
          if (!clip) angle = 0
          pivot.rotation.y = angle + (moving ? (fox ? 1.12 : -1.08) : home)
          if (action) {
            action.time = t
            mixer.update(0)
          }
          marks.visible = moving
          if (moving) {
            const u = t / 2
            const distance =
              clip === 'drive'
                ? 4 * u * u * (3 - 2 * u)
                : t * 2 * 0.329 * (clip === 'walk' ? Math.sin(0.51) * 2 : Math.sin(0.924) * 3)
            marks.position.z = -(distance % step)
            for (const mesh of marks.children) {
              if (!(mesh instanceof T.InstancedMesh)) continue
              const m = markTransform
              for (let i = 0; i < mesh.count; i++) {
                mesh.getMatrixAt(i, m)
                m.elements[5] =
                  Math.abs(m.elements[14] + marks.position.z) < (fox ? 1.62 : 2.48) ? 0.008 : 0
                m.elements[13] = m.elements[5] ? 0.012 : -0.1
                mesh.setMatrixAt(i, m)
              }
              mesh.instanceMatrix.needsUpdate = true
            }
          }
          draw()
        },
        rotate(dir) {
          angle += (dir * Math.PI) / 6
          pivot.rotation.y += (dir * Math.PI) / 6
          draw()
        },
      }
      loaded = true
      draw()
      ready(player)
    },
    () => {
      if (alive) fail()
    },
  )
  return () => {
    alive = false
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', fail)
    cleanup.forEach((fn) => fn())
    platform.dispose()
    factory.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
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
  const [actor, choose] = useState<Actor>('luchik')
  const [failed, fallback] = useState(illustrated)
  const [loaded, load] = useState(false)
  const [clip, pick] = useState<Clip | null>(null)
  const [running, play] = useState(false)
  const [frame, setFrame] = useState(0)
  const [view, setView] = useState('front')
  const host = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const time = useRef(0)
  const selected = { name: guideNames[actor], image: guidePics[actor] }
  function seek(t: number, id = clip) {
    time.current = t
    setFrame(Math.round(t * 24))
    player.current?.sample(id, t)
  }
  function reset() {
    play(false)
    pick(null)
    seek(0, null)
  }
  const strip = useRef<HTMLDivElement>(null)
  function chooseActor(key: Actor) {
    if (key === actor) return
    reset()
    load(false)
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
  function select(id: Clip) {
    pick(id)
    seek(still ? (id === 'clap' ? 2 / 3 : id === 'talk' ? 0.5 : id === 'sit' ? 2 : 1) : 0, id)
    play(!still)
  }
  useEffect(() => {
    if (failed) return
    let clear: (() => void) | undefined
    try {
      clear = stage(
        host.current!,
        actor,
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
  }, [actor, failed])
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
    if (!running || !clip) return
    let then = performance.now(),
      id = 0
    function tick(now: number) {
      const elapsed = now - then
      if (elapsed >= 1000 / 30 - 1) {
        then = now
        const t = Math.min(2, time.current + Math.min(0.1, elapsed * 0.001))
        seek(t)
        if (t === 2) {
          play(false)
          return
        }
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [clip, running, still])
  return (
    <main className="theatre">
      <header>
        <button onClick={exit}>
          <ArrowLeft />
          Назад
        </button>
        <h1>Театр героев</h1>
        <div className="mm-lesson theatre-aac" data-theme={prefs.theme}>
          <Help rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} pause={() => play(false)} />
          <AAC rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} onOpen={() => play(false)} />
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
            <div className="theatre-decor" aria-hidden>
              <i />
              <i />
              <Star />
              <Star />
              <Star />
              <Star />
            </div>
            <div
              ref={host}
              className="theatre-canvas"
              role="img"
              aria-label={selected.name + (clip ? ' · ' + labels[clip] : '')}
              data-ready={loaded && !failed}
            >
              {failed ? (
                <img
                  src={gallery['../../art/characters/' + actor + '/' + view + '.png']}
                  alt={selected.name}
                />
              ) : (
                !loaded && <img src={selected.image} alt="" />
              )}
            </div>
            {loaded && !failed && (
              <>
                <button aria-label="Повернуть влево" onClick={() => player.current?.rotate(-1)}>
                  <ChevronLeft />
                </button>
                <button aria-label="Повернуть вправо" onClick={() => player.current?.rotate(1)}>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          {!failed && (
            <div className="theatre-controls">
              <strong role="status">
                {!loaded ? 'Готовим сцену…' : clip ? labels[clip] : 'Выбери движение'}
              </strong>
              <input
                aria-label="Кадр движения"
                type="range"
                min={0}
                max={48}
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
                    if (time.current >= 2) seek(0)
                    play(!running)
                  }}
                >
                  {running ? <Pause /> : <Play />}
                  {running ? 'Пауза' : !clip ? 'Показать' : frame >= 48 ? 'Повторить' : 'Продолжить'}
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
              <h2>Посмотри со всех сторон</h2>
              <p>3D недоступно. Выбери картинку.</p>
              {Object.entries({
                front: 'Спереди',
                side: 'Сбоку',
                back: 'Сзади',
                pose: 'С жестом',
              }).map(([key, value]) => (
                <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>
                  {value}
                </button>
              ))}
            </>
          ) : (
            (groups[actor] ?? other).map(([title, items]) => (
              <section key={title}>
                <h2>{title}</h2>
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
