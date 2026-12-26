import * as T from 'three'
import { loadGuide, bindGuide, type GuideGesture } from './cast'
import { makeMotion, type Signals } from './performance'
import { lightRig } from './garden'
import { focus } from './focus'
import { cadence } from './cadence'
import { disposeModel, teachingObject } from './dioramas'
import { environments } from './worlds'
import type { StageProps } from './PilotWorld'

const acting: Record<StageProps['action'], GuideGesture> = {
  hello: 'wave',
  idle: 'idle',
  success: 'happy',
  hint: 'give_hint',
  think: 'think',
  finish: 'goodbye',
}
const lighting: Record<StageProps['world'], [number, number]> = {
  farm: [0xffebc4, 0xffffe4],
  forest: [0xffe6bd, 0xccfff4],
  letters: [0xffeed6, 0xe2d6ff],
  numbers: [0xffecd7, 0xd3fff0],
  space: [0xffe9ed, 0x96cbff],
  sea: [0xdcfcff, 0x8cedff],
  jobs: [0xffefc8, 0xffdae4],
  home: [0xffe5c5, 0xd7f5ff],
  feelings: [0xffebdd, 0xffc6dc],
  transport: [0xfff3e6, 0xd3eeff],
  studio: [0xfff0db, 0xffefd0],
  calm: [0xffdbbd, 0xffbfcb],
}
export function mount(
  host: HTMLElement,
  level: 'low' | 'medium' | 'high',
  read: () => StageProps,
  ready: () => void,
  fail: () => void,
) {
  const { world, hero, object } = read(),
    low = level === 'low'
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) {
    fail()
    return
  }
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 5, -5, 0.1, 100)
  camera.position.z = 42
  const release = lightRig(scene, renderer, level === 'high', 9)
  renderer.shadowMap.autoUpdate = false
  const lights = scene.children.filter(
    (item): item is T.DirectionalLight => item instanceof T.DirectionalLight,
  )
  lights.forEach((light, i) => {
    light.castShadow = false
    light.color.setHex(lighting[world][i])
  })
  const lens = focus(scene, renderer, camera, level)
  const body = new T.Group(),
    toy = new T.Group()
  scene.add(body, toy)
  const pedestal = new T.Group()
  if (object) {
    const wood = new T.MeshStandardMaterial({ color: 0xb67943, roughness: 0.76 })
    const top = new T.MeshStandardMaterial({
      color: world === 'space' ? 0xbcc9fa : 0xffedbd,
      roughness: 0.65,
    })
    const edge = new T.MeshStandardMaterial({
      color: world === 'sea' ? 0x47b9b7 : world === 'space' ? 0x696fc4 : 0xeaad60,
      roughness: 0.52,
    })
    const plate = new T.CylinderGeometry(1, 1, 0.11, low ? 32 : 64)
    for (const [i, m] of [wood, edge, top].entries()) {
      const disc = new T.Mesh(plate, m)
      disc.position.y = i * 0.09
      disc.scale.setScalar(i === 1 ? 1.02 : 1)
      pedestal.add(disc)
    }
    pedestal.rotation.x = 0.27
    scene.add(pedestal)
  }
  let inspect = 0,
    inspectAge = 10
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 96
  const ctx = shadowCanvas.getContext('2d')!,
    ink = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  ink.addColorStop(0, '#311628ac')
  ink.addColorStop(0.51, '#3a223455')
  ink.addColorStop(1, '#240a3300')
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 96, 96)
  const map = new T.CanvasTexture(shadowCanvas)
  const pad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  const shade = pad.clone()
  if (hero !== 'none') scene.add(pad)
  if (object) scene.add(shade)
  const signals: Signals = { scene: 0, fox: 0, tractor: 0, paused: false }
  const motion = makeMotion(signals)
  const due = cadence(low ? 30 : 60)
  let alive = true,
    frame = 0,
    span = 20,
    elapsed = 0,
    then = 0,
    age = 0,
    shown = false
  let lastAction = read().action
  let player: ReturnType<typeof bindGuide> | undefined
  const cab = hero === 'tosha'
  function paint() {
    if (!alive || (hero !== 'none' && !player) || (object && !toy.children.length)) return
    const { placement: p } = read()
    const scale = (Math.min(5, span * 0.27) * (p?.size ?? 100)) / 100
    const x = p ? span * (p.x / 100 - 0.5) : Math.min(span * 0.19, 5.4)
    const y = p ? 5 - p.y / 10 : -0.26
    if (p) body.position.x = pad.position.x = (p.x < 50 ? 1 : -1) * Math.min(5, span * 0.18)
    const lift = read().jump && age < 0.86 && read().prefs.effects ? Math.sin((age * Math.PI) / 0.86) : 0
    body.position.y = -3.49 + lift * lift * 0.56
    if (read().inspect !== inspect) {
      inspect = read().inspect ?? 0
      inspectAge = 0
    }
    const u = Math.min(1, inspectAge / 2.3)
    const ease = u * u * (3 - 2 * u)
    toy.position.set(x, y + 0.104 * Math.sin(elapsed * 1.5) + 0.38 * Math.sin(u * Math.PI), 2)
    toy.scale.setScalar(scale)
    toy.rotation.y = 0.145 * Math.sin(elapsed * 0.86) + 0.14 + Math.PI * 2 * ease
    pedestal.visible = !p
    pedestal.position.set(x, -3.29, 0)
    pedestal.scale.set(Math.min(3.46, span * 0.156), 1, 2.12)
    shade.position.set(x, p ? -3.94 : -3.07, 1)
    shade.scale.set(scale * 0.47, 0.362, 1)
    lens.render(elapsed)
    renderer.render(scene, camera)
    if (!shown) {
      shown = true
      ready()
    }
  }
  function resize() {
    const w = Math.max(2, host.clientWidth),
      h = Math.max(2, host.clientHeight)
    span = (w / h) * 10
    camera.right = span / 2
    camera.left = -span / 2
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.72, (low ? 1160 : 2160) / w))
    renderer.setSize(w, h)
    lens.layout(environments[world], span)
    const scale = Math.min(
      cab ? 2.36 : hero === 'pryg' || hero === 'luchik' ? 2.03 : 2.27,
      ((object ? 0.49 : 0.8) * span) / (cab ? 4.8 : 3.65),
    )
    const x = object
      ? (read().placement && read().placement!.x < 50 ? 1 : -1) * Math.min(5, span * 0.18)
      : 0
    body.position.set(x, -3.49, 0)
    body.scale.setScalar(scale)
    pad.position.set(x, -3.63, -1)
    pad.scale.set((cab ? 2.73 : 1.52) * scale, 0.34 * scale, 1)
    paint()
  }
  function tick(now: number) {
    if (!alive) return
    frame = requestAnimationFrame(tick)
    const { paused, action, speaking, speechWord, gesture, prefs } = read()
    if (paused || document.hidden) {
      then = now
      return
    }
    if (!due(now)) return
    const dt = Math.min(0.06, (now - then) * 0.001)
    then = now
    if (lastAction !== action) {
      age = 0
      lastAction = action
    }
    age += dt
    inspectAge += dt
    if (prefs.effects && !prefs.gentle) elapsed += dt
    signals.speaking = speaking ? (cab ? 'tractor' : 'fox') : null
    signals.speechWord = speechWord
    signals.mood =
      action === 'hint' ? 'hint' : action === 'success' || action === 'finish' ? 'success' : 'neutral'
    const pose = motion.step(signals, dt)
    const active =
      gesture ??
      (age < 1.8
        ? acting[action]
        : speaking
          ? 'talk'
          : action === 'hint' && age < 4
            ? 'point_right'
            : 'idle')
    player?.apply(pose, inspectAge < 1.72 ? 'point_right' : active)
    paint()
  }
  host.append(canvas)
  canvas.addEventListener('webglcontextlost', fail)
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  if (hero !== 'none')
    loadGuide(
      hero,
      ({ scene: model, animations }) => {
        if (!alive) {
          disposeModel(model)
          return
        }
        model.position.x = cab
          ? -0.53
          : hero === 'iskorka'
            ? 0.36
            : ['luchik', 'murchik'].includes(hero)
              ? 0.1
              : 0
        model.rotation.y = cab ? -0.61 : 0.2
        player = bindGuide(model, animations, hero)
        body.add(model)
        player.apply(motion.sample(), acting[read().action])
        age = 0
      },
      fail,
    )
  if (object)
    void teachingObject(object)
      .then((model) => {
        if (alive) toy.add(model)
        else disposeModel(model)
      })
      .catch(fail)
  then = performance.now()
  frame = requestAnimationFrame(tick)
  return () => {
    if (!alive) return
    alive = false
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', fail)
    player?.stop()
    lens.dispose()
    disposeModel(body)
    disposeModel(toy)
    disposeModel(pedestal)
    pad.geometry.dispose()
    pad.material.dispose()
    map.dispose()
    release()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
