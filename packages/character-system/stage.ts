import * as T from 'three'
import { cadence } from './cadence'
import { loadActor, luchik, tosha } from './models'
import { driveway, bindWheels } from './drive'
import { makeMotion, bindPerformance, type Signals } from './performance'
import { studio, lightRig } from './garden'
import { pasture, basket, appleTree, fruit, slope, tilt, foliage } from './orchard'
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
  scene.fog = new T.Fog(0xfff7dc, 41, 68)
  const darken = lightRig(scene, renderer, high)
  const factory = studio(high, lite)
  const fox = new T.Group(),
    tractor = new T.Group(),
    trees = new T.Group(),
    bin = new T.Group(),
    shades = new T.Group()
  scene.add(fox, tractor, trees, bin, shades)
  const weave = factory.batch(bin)
  const removeCane = basket(weave, lite ? undefined : bin)
  const releaseBin = weave.finish()
  const shade = factory.batch(shades)
  shade.shadow(0, 0, 1.45, 1.2)
  shade.shadow(0.04, 0.1, 0.95, 0.73)
  for (const side of [-1, 1]) shade.shadow(side * 0.265, 0.103, 0.367, 0.416)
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
  let zoom = !prefs.still && !prefs.gentle && signals.scene === 1 ? 0.973 : 1,
    startZoom = zoom,
    weather = 0,
    windLevel = 0,
    branchLevel = 0,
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
  if (removeCane) clean.push(removeCane)
  let rustle: ReturnType<typeof foliage> | undefined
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
      undefined,
      !lite,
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
    startZoom = zoom
    station = signals.scene
    const s = harvest.scenes.find((v) => v.id === station)!
    trees.visible = [2, 3, 5].includes(station)
    bin.visible = station === 4 || trees.visible || station === 7 || station === 8
    if ('items' in s) {
      for (const item of s.items) {
        const apple = fruit(factory, item, lite)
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
    alignTargets()
    wind?.dispose()
    wind = pasture(scene, factory, width, lite)
    unplant?.()
    const b = factory.batch(trees)
    const bark = appleTree(b, span, scale, lite ? undefined : trees)
    const leaves = b.finish()
    unplant = () => {
      leaves()
      bark?.()
    }
    rustle = foliage(trees)
    bin.position.set(0, 0.018, 17.8)
    bin.scale.setScalar(Math.min(1.4, width * 0.109))
    framed = -1
  }
  function alignTargets() {
    const root = canvas.closest<HTMLElement>('.mm-stage')!
    const h = canvas.clientHeight * zoom
    root.style.setProperty('--step', (span * h) / 10 + 'px')
    root.style.setProperty('--fruit', (Math.min(span * 0.96, scale * 1.92) * h) / 10 + 'px')
  }
  function draw(dt: number) {
    // Reuse the shadow pass while the child is choosing. Characters have soft
    // contact shadows, so their idle pose doesn't invalidate the garden.
    if (station !== signals.scene || framed === -1) renderer.shadowMap.needsUpdate = true
    if (station !== signals.scene) setup()
    const still = prefs.still || prefs.gentle
    const greeting = signals.scene === 1 || signals.scene === 8
    // A skipped introduction keeps the current projection. Never move
    // planted feet, the parking space, or a target under a child's hand.
    const u = Math.min(1, pose.age / 1.6)
    const focus = still
      ? 1
      : greeting
        ? T.MathUtils.lerp(startZoom, station === 1 ? 1 : 1.029, u * u * (3 - 2 * u))
        : zoom
    if (framed === -1 || focus !== zoom) {
      framed = station
      camera.zoom = zoom = focus
      camera.updateProjectionMatrix()
      alignTargets()
    }
    const narrow = width < 11
    const SF = Math.min((narrow ? 0.125 : 0.093) * width, 1.45)
    const ST = Math.min((narrow ? 0.088 : 0.077) * width, 1.43)
    const xf = -width * (narrow ? 0.275 : 0.34)
    fox.position.set(xf, 0.024, narrow ? 16.32 : 17.65)
    fox.scale.setScalar(SF)
    fox.rotation.y = 0.235
    shades.position.set(xf, 0.05, narrow ? 16.32 : 17.65)
    shades.scale.copy(fox.scale)
    const entry = prefs.gentle ? 0 : pose.entry
    const path = driveway(entry, width, ST)
    tractor.position.set(
      width * (narrow ? 0.254 : 0.265) + path.x,
      0.01,
      (narrow ? 16.26 : 17.38) + path.z,
    )
    tractor.scale.setScalar(ST)
    tractor.rotation.y = path.heading
    tyres.position.copy(tractor.position)
    tyres.position.y = 0.06
    tyres.scale.copy(tractor.scale)
    tyres.rotation.y = path.heading
    for (const actor of actors) actor.apply(pose)
    spin?.(path.distance, entry, pose.cabPitch, path)
    const moving = prefs.effects && !prefs.gentle && !lite
    const relaxed = moving && (greeting || station === 6 || signals.mood === 'success')
    const update = (level: number, on: boolean) =>
      on ? Math.min(1, level + dt * 2.5) : Math.max(0, level - dt * 2.5)
    windLevel = update(windLevel, relaxed)
    weather += dt * windLevel
    wind?.wind(weather, windLevel)
    branchLevel = update(branchLevel, moving && trees.visible && signals.mood === 'success')
    rustle?.(weather, branchLevel)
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
  const due = cadence(lite || prefs.gentle ? 30 : 60)
  function frame(now: number) {
    id = requestAnimationFrame(frame)
    if (signals.paused || document.hidden || loaded !== 2) {
      last = now
      return
    }
    if (now <= last || !due(now)) return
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
