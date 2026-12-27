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
    // Turned wood, a polished inlay and a softly rounded lip. The centre remains
    // matte so that the reflected edge never competes with the teaching object.
    const trims: Record<StageProps['world'], number> = {
      farm: 0xdd9644,
      forest: 0x688e46,
      letters: 0x936dd2,
      numbers: 0x308e89,
      space: 0x6d69b5,
      sea: 0x279eae,
      jobs: 0x9e5a34,
      home: 0xc26b45,
      feelings: 0xd46480,
      transport: 0x3f78a8,
      studio: 0x358e8f,
      calm: 0xc98978,
    }
    function turn(profile: number[][], color: number, roughness: number, metalness = 0) {
      const geometry = new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        low ? 36 : 80,
      )
      const material = new T.MeshStandardMaterial({ color, roughness, metalness })
      pedestal.add(new T.Mesh(geometry, material))
    }
    turn(
      [
        [0.02, -0.176],
        [0.88, -0.176],
        [0.932, -0.158],
        [0.979, -0.068],
        [0.979, 0.052],
      ],
      trims[world],
      0.46,
    )
    turn(
      [
        [0.947, -0.081],
        [0.988, -0.071],
        [0.999, -0.041],
        [0.996, -0.017],
        [0.976, 0.002],
      ],
      0xffca79,
      0.31,
      0.29,
    )
    turn(
      [
        [0.975, 0.004],
        [1, 0.048],
        [1, 0.12],
        [0.987, 0.166],
        [0.956, 0.2],
        [0.84, 0.207],
        [0, 0.207],
      ],
      world === 'space' ? 0xcbd5f7 : world === 'sea' ? 0xe1f5df : 0xffe9ba,
      0.66,
    )
    turn(
      [
        [0.904, 0.202],
        [0.901, 0.219],
        [0.885, 0.23],
        [0.869, 0.213],
        [0.866, 0.2],
      ],
      trims[world],
      0.39,
    )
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
  const baseShade = pad.clone()
  const feet = [pad.clone(), pad.clone()]
  let sole = 0
  if (hero !== 'none') scene.add(pad, ...feet)
  if (object) scene.add(shade, baseShade)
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
  let jumping = read().jump
  let player: ReturnType<typeof bindGuide> | undefined
  const cab = hero === 'tosha'
  function paint() {
    if (!alive || (hero !== 'none' && !player) || (object && !toy.children.length)) return
    const { placement: p } = read()
    const scale = (Math.min(5, span * 0.27) * (p?.size ?? 100)) / 100
    const x = p ? span * (p.x / 100 - 0.5) : Math.min(span * 0.19, 5.4)
    const y = p ? 5 - p.y / 10 : -0.26
    if (p) body.position.x = pad.position.x = (p.x < 50 ? 1 : -1) * Math.min(5, span * 0.18)
    // A short anticipation, ballistic flight and soft landing. The soles
    // stay on the floor during both compressions and the shadow fades in air.
    const jump = read().jump && read().prefs.effects && !read().prefs.gentle
    const flight = jump ? T.MathUtils.clamp((age - 0.18) / 0.47, 0, 1) : 0
    const lift = 4 * flight * (1 - flight)
    const bend =
      jump && age < 0.18
        ? Math.sin((Math.PI * age) / 0.18) ** 2
        : jump && age > 0.65 && age < 0.91
          ? Math.sin((Math.PI * (age - 0.65)) / 0.26) ** 2
          : 0
    const floor = -3.49
    const unit = body.scale.x
    body.scale.y = unit * (1 - (cab ? 0.026 : 0.068) * bend)
    body.position.y = floor - sole * body.scale.y + lift * (cab ? 0.31 : 0.65)
    pad.scale.y = (0.34 - 0.17 * lift) * unit
    pad.position.y = floor - 0.026
    for (const [i, foot] of feet.entries()) {
      foot.visible = lift < 0.98
      foot.position.set(body.position.x + (i - 0.5) * (cab ? 1.73 : 0.68) * unit, floor - 0.015, -0.84)
      const breadth = (1 - lift * 0.94) * unit
      foot.scale.set((cab ? 0.78 : 0.439) * breadth, 0.093 * breadth, 1)
    }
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
    baseShade.visible = !p
    baseShade.position.set(x, -3.54, -1)
    baseShade.scale.set(pedestal.scale.x * 1.33, 0.68, 1)
    shade.position.set(x, p ? -3.94 : -3.086, 1)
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
    if (lastAction !== action || jumping !== read().jump) {
      jumping = read().jump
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
    const pose = motion.step(signals, dt * (prefs.gentle ? 0.68 : 1))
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
        // One exact neutral pose measurement per model, outside the frame loop.
        sole = new T.Box3().setFromObject(model, true).min.y
        if (!Number.isFinite(sole)) sole = 0
        body.add(model)
        player.apply(motion.sample(), acting[read().action])
        age = 0
      },
      fail,
      !low,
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
