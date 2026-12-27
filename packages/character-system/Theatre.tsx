import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Clapperboard, Pause, Play, RotateCcw } from 'lucide-react'
import * as T from 'three'
import { loadGuide, guideIds, guidePics, guideNames, type GuideId as Actor } from './cast'
import { lightRig, studio } from './garden'
import { paintCurtain, rostrum } from './proscenium'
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
const gallery = import.meta.glob<string>('../../art/characters/*/*.png', {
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
  camera.position.set(0, center + 3.36, 20)
  camera.lookAt(0, center, 0)
  const factory = studio(false, true)
  const pivot = new T.Group(),
    marks = new T.Group()
  scene.add(pivot)
  pivot.add(marks)
  const shade = factory.batch(pivot)
  if (fox) {
    shade.shadow(-0.1, 0, 1.29, 1.08)
    shade.shadow(0.23, -0.25, 1.01, 0.76)
    shade.shadow(0.61, -0.54, 0.98, 0.69)
    for (const side of [-1, 1]) shade.shadow(0.265 * side, 0.096, 0.395, 0.48)
  } else {
    shade.shadow(0, 0, 1.69, 1.72)
    shade.shadow(0, -1.86, 1.39, 1.39)
    for (const side of [-1, 1])
      for (const z of [-1.82, -0.619 + 0.84, 0.851 + 0.84]) shade.shadow(side * 0.87, z, 0.42, 0.55)
  }
  const backdrop = document.createElement('canvas')
  backdrop.className = 'theatre-sky'
  host.before(backdrop)
  const cleanup = [
    lightRig(scene, renderer, !low, 4.8),
    shade.finish(),
    rostrum(scene, fox ? 1.998 : 3.13),
  ]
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
    paintCurtain(backdrop, w, h)
    const height = Math.max(fox ? 4.56 : 4.34, ((fox ? 4.25 : 6.68) * h) / w)
    camera.left = (-height * w) / h / 2
    camera.right = -camera.left
    camera.top = height / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.65, (low ? 1050 : 1540) / w, 1250 / h))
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
      model.traverse((node) => {
        if (node instanceof T.SkinnedMesh && node.name !== 'Pile') node.castShadow = true
      })
      model.position.z = fox ? 0 : 0.84
      pivot.add(model)
      let selected: Clip | null = null,
        angle = 0,
        action: T.AnimationAction | undefined
      // A held pose bridges two clips even if the second one only animates
      // the face. Discard it after the handover, so seeking is exact.
      let bridge: T.AnimationAction | undefined
      function releaseBridge() {
        if (!bridge) return
        bridge.stop()
        mixer.uncacheClip(bridge.getClip())
        bridge = undefined
      }
      function hold() {
        const tracks: T.KeyframeTrack[] = []
        model.traverse((bone) => {
          if (!(bone instanceof T.Bone)) return
          tracks.push(
            new T.QuaternionKeyframeTrack(bone.name + '.quaternion', [0], bone.quaternion.toArray()),
          )
          for (const key of ['position', 'scale'] as const)
            tracks.push(new T.VectorKeyframeTrack(bone.name + '.' + key, [0], bone[key].toArray()))
        })
        return new T.AnimationClip('Transition', 0.25, tracks)
      }
      const eyelids = mixer.clipAction(animations.find((a) => a.name === 'blink')!)
      const home = fox ? 0.16 : -0.57
      let turnFrom = home
      pivot.rotation.y = home
      const markTransform = new T.Matrix4()
      const player: Player = {
        sample(clip, t, transition = false, wink) {
          const moving = clip === 'walk' || clip === 'run' || clip === 'drive'
          if (selected !== clip || transition) {
            const snapshot = transition ? hold() : null
            turnFrom = pivot.rotation.y - angle
            selected = clip
            releaseBridge()
            mixer.stopAllAction()
            if (snapshot) {
              bridge = mixer.clipAction(snapshot).play()
              bridge.paused = true
            }
            const source = animations.find((a) => a.name === clip)
            action = source ? mixer.clipAction(source) : undefined
            if (action) {
              action.setLoop(T.LoopOnce, 1).play()
              action.paused = true
              action.clampWhenFinished = true
            }
          }
          if (!clip) angle = 0
          const mix = bridge ? T.MathUtils.smootherstep(t, 0, 0.25) : 1
          if (mix === 1) releaseBridge()
          bridge?.setEffectiveWeight(1 - mix)
          pivot.rotation.y =
            angle + T.MathUtils.lerp(turnFrom, moving ? (fox ? 1.12 : -1.08) : home, mix)
          if (action) {
            action.setEffectiveWeight(mix)
            action.time = t
            if (wink !== undefined && clip !== 'blink') {
              eyelids.play()
              eyelids.paused = true
              eyelids.time = wink
            } else if (eyelids !== action) eyelids.stop()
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
    !low,
  )
  return () => {
    alive = false
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', fail)
    cleanup.forEach((fn) => fn())
    backdrop.remove()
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
