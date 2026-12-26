import * as T from 'three'
import { loadActor, luchik, tosha } from './models'
import { approach, bindWheels, yaw } from './drive'
import { makeMotion, bindPerformance, type Signals } from './performance'
import { studio, lightRig } from './garden'
import { pasture, basket, appleTree, fruit, slope, tilt } from './orchard'
import { harvest } from '../../content/lessons/harvest'
import type { GraphicsSettings } from '../contracts/learning'
import { qualityLevel } from '../lesson-engine/preferences'

export function mount(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  signals: Signals,
  prefs: GraphicsSettings,
  ready: () => void,
  failure: () => void,
) {
  const level = qualityLevel(prefs),
    high = level === 'high',
    lite = level === 'low'
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  canvas.dataset.quality = level
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-10, 10, 5, -5, 0.1, 100)
  camera.position.set(0, 48 * slope, 48 * Math.cos(tilt))
  camera.lookAt(0, 0, 0)
  scene.fog = new T.Fog(0xdcf6ff, 48, 72)
  const darken = lightRig(scene, renderer, high)
  const factory = studio(high, lite)
  const fox = new T.Group(),
    tractor = new T.Group(),
    trees = new T.Group(),
    bin = new T.Group(),
    shades = new T.Group()
  scene.add(fox, tractor, trees, bin, shades)
  const weave = factory.batch(bin)
  basket(weave)
  const releaseBin = weave.finish()
  const shade = factory.batch(shades)
  shade.shadow(0, 0, 1.45, 1.2)
  shade.shadow(0.04, 0.1, 0.95, 0.73)
  const freeShade = shade.finish()
  const tyres = new T.Group()
  scene.add(tyres)
  const under = factory.batch(tyres)
  under.shadow(0, -0.44, 1.76, 2.65)
  under.shadow(0, -2.44, 1.5, 1.61)
  for (const side of [-1, 1])
    for (const z of [-0.62, 0.85, -2.66]) under.shadow(side * 0.84, z, 0.45, 0.47)
  const freeTyres = under.finish()
  const motion = makeMotion(signals)
  let zoom = 1,
    pose = motion.sample(),
    id = 0,
    loaded = 0,
    disposed = false,
    last = performance.now(),
    width = 0,
    span = 0,
    scale = 0,
    framed = -1,
    station = -1
  const clean = [darken, releaseBin, freeShade, freeTyres]
  let wind: ReturnType<typeof pasture> | undefined, unplant: (() => void) | undefined
  let spin: ReturnType<typeof bindWheels>
  const actors: ReturnType<typeof bindPerformance>[] = []
  function cast(url: string, parent: T.Group, isFox: boolean) {
    loadActor(
      url,
      ({ scene: model, animations }) => {
        const actor = bindPerformance(model, animations, isFox)
        function dispose() {
          actor.stop()
          model.traverse((m) => {
            if (m instanceof T.SkinnedMesh) m.skeleton.dispose()
            if (m instanceof T.Mesh) {
              m.geometry.dispose()
              for (const a of [m.material].flat()) a.dispose()
            }
          })
        }
        if (disposed) {
          dispose()
          return
        }
        clean.push(dispose)
        actors.push(actor)
        parent.add(model)
        if (!isFox) spin = bindWheels(model)
        if (++loaded === 2) {
          draw(0)
          ready()
          last = performance.now()
        }
      },
      () => {
        if (!disposed) failure()
      },
    )
  }
  const harvests: ReturnType<typeof fruit>[] = []
  const times: number[] = []
  function clearFruit() {
    harvests.splice(0).forEach((v) => v.dispose())
    times.length = 0
  }
  function setup() {
    clearFruit()
    station = signals.scene
    const s = harvest.scenes.find((v) => v.id === station)!
    trees.visible = [2, 3, 5].includes(station)
    bin.visible = station === 4 || trees.visible || station === 7 || station === 8
    if ('items' in s) {
      for (const item of s.items) {
        const apple = fruit(factory, item)
        harvests.push(apple)
        scene.add(apple.g)
        times.push(0)
      }
    }
  }
  function layout() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    width = (10 * w) / h
    camera.left = -width / 2
    camera.right = width / 2
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        high ? 1.7 : 1.25,
        (lite ? 1080 : high ? 2560 : 1800) / w,
        (lite ? 800 : 1440) / h,
      ),
    )
    renderer.setSize(w, h, false)
    span = Math.min(3.38, width * (width < 11 ? 0.274 : 0.16))
    scale = Math.min(span * 0.438, prefs.magnify ? 1.46 : 1.13)
    const root = canvas.closest<HTMLElement>('.mm-stage')!
    root.style.setProperty('--step', (span * h) / 10 + 'px')
    root.style.setProperty('--fruit', (Math.min(span * 0.96, scale * 1.92) * h) / 10 + 'px')
    wind?.dispose()
    wind = pasture(scene, factory, width, lite)
    unplant?.()
    const b = factory.batch(trees)
    appleTree(b, span)
    unplant = b.finish()
    bin.position.set(0, 0.018, 17.8)
    bin.scale.setScalar(Math.min(1.4, width * 0.109))
    framed = -1
  }
  function draw(dt: number) {
    // Reuse the shadow pass while the child is choosing. Characters have soft
    // contact shadows, so their idle pose doesn't invalidate the garden.
    if (station !== signals.scene || framed === -1) renderer.shadowMap.needsUpdate = true
    if (station !== signals.scene) setup()
    const still = prefs.still || prefs.gentle
    const greeting = signals.scene === 1 || signals.scene === 8
    const f = still ? 0 : pose.framing
    // Ease during greetings only. The projection stays fixed throughout the choice.
    const focus =
      greeting && !still
        ? 1 + 0.034 * Math.min(1, pose.age / 1.6) ** 2 * (3 - 2 * Math.min(1, pose.age / 1.6))
        : 1
    if (framed === -1 || focus !== zoom) {
      framed = f
      camera.zoom = zoom = focus
      camera.updateProjectionMatrix()
    }
    const narrow = width < 11
    const SF = Math.min((narrow ? 0.125 : 0.093) * width, 1.39 + f * 0.18)
    const ST = Math.min((narrow ? 0.091 : 0.077) * width, 1.41 + f * 0.12)
    const xf = -width * (narrow ? 0.298 : 0.355 - f * 0.104)
    fox.position.set(xf, 0.024, narrow ? 16.32 : 17.65)
    fox.scale.setScalar(SF)
    fox.rotation.y = 0.235
    shades.position.set(xf, 0.05, narrow ? 16.32 : 17.65)
    shades.scale.copy(fox.scale)
    const entry = prefs.gentle || station !== 1 ? 0 : pose.entry
    const offset = entry * width * 0.41
    const { distance } = approach(offset)
    tractor.position.set(
      width * (narrow ? 0.228 : 0.283 - f * 0.077) + offset,
      0.025,
      (narrow ? 16.26 : 17.38) - distance * Math.cos(yaw),
    )
    tractor.scale.setScalar(ST)
    tractor.rotation.y = yaw
    tyres.position.copy(tractor.position)
    tyres.position.y = 0.06
    tyres.scale.copy(tractor.scale)
    tyres.rotation.y = yaw
    for (const actor of actors) actor.apply(pose)
    spin?.(distance / ST, entry, pose.cabPitch)
    const relaxed = prefs.effects && !prefs.gentle && (greeting || station === 6)
    wind?.wind(relaxed ? pose.time : 0)
    trees.rotation.z =
      prefs.effects && !prefs.gentle && signals.mood === 'success'
        ? 0.009 * Math.sin(pose.time * 1.6)
        : 0
    for (let i = 0; i < harvests.length; i++) {
      const obj = harvests[i].g
      const sorting = station === 4
      const j = sorting
        ? i < (signals.picked?.length ?? 0)
          ? i
          : -1
        : (signals.picked?.indexOf(i) ?? -1)
      obj.visible = !sorting || i <= (signals.picked?.length ?? 0)
      const prior = times[i]
      const t = (times[i] = j < 0 ? 0 : prefs.gentle ? 1 : Math.min(1, times[i] + dt / 0.66))
      if (prior !== t) renderer.shadowMap.needsUpdate = true
      const u = t * t * (3 - 2 * t),
        h = 1.67
      const x = sorting ? 0 : (i - 1) * span
      const size = bin.scale.x
      obj.position.set(
        T.MathUtils.lerp(x, ((j % 3) - 1) * 0.613 * size, u),
        T.MathUtils.lerp(sorting ? 2.38 : h, size * (j === 1 ? 1.27 : 1.06), u) +
          Math.sin(t * Math.PI) * 0.71,
        7 + u * 10.96,
      )
      const hint =
        signals.mood === 'hint' &&
        ((station === 2 && i === 1) || (station === 7 && i === 0) || (station === 5 && i !== 1))
      const boost = signals.hover === i || hint ? 1.095 : 1
      obj.scale.setScalar(T.MathUtils.lerp(scale * boost, 0.49 * size, u))
      obj.rotation.z =
        ((sorting && i === 1) || (station === 7 && i === 0) ? -0.35 : 0.08 * (i - 1)) +
        0.52 * Math.sin(t * Math.PI)
    }
    renderer.render(scene, camera)
  }
  let slow = 0,
    sampled = 0
  let next = 0
  const interval = 1000 / (lite || prefs.gentle ? 30 : 60)
  function frame(now: number) {
    id = requestAnimationFrame(frame)
    if (signals.paused || document.hidden || loaded !== 2) {
      last = now
      return
    }
    // Carry the fractional part forward on 90/120/144 Hz displays.
    if (now + 1 < next || now <= last) return
    next = (now - next > interval ? now : next) + interval
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    pose = motion.step(signals, dt * (prefs.gentle ? 0.68 : 1))
    draw(dt)
    if (prefs.quality === 'auto' && sampled < 100) {
      sampled++
      if (dt > 0.035) slow++
      if (sampled === 100 && slow > 56) {
        renderer.shadowMap.enabled = false
        renderer.setPixelRatio(Math.min(1, 1100 / canvas.clientWidth))
        canvas.dataset.adapted = 'true'
      }
    }
  }
  layout()
  const observer = new ResizeObserver(() => {
    if (!disposed) {
      layout()
      if (loaded === 2) draw(0)
    }
  })
  observer.observe(canvas)
  cast(luchik, fox, true)
  cast(tosha, tractor, false)
  id = requestAnimationFrame(frame)
  return () => {
    disposed = true
    cancelAnimationFrame(id)
    observer.disconnect()
    clearFruit()
    wind?.dispose()
    unplant?.()
    clean.forEach((f) => f())
    factory.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
