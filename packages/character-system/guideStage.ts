import * as T from 'three'
import { loadGuide, bindGuide, type GuideId } from './cast'
import type { GuideProps } from './Guide'
import { makeMotion, type Signals } from './performance'
import { lightRig } from './garden'
import { cadence } from './cadence'

export function mountGuide(
  host: HTMLElement,
  id: GuideId,
  read: () => GuideProps,
  ready: () => void,
  fail: () => void,
) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) {
    fail()
    return
  }
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new T.Scene()
  const light = lightRig(scene, renderer, false, 8, false)
  const cab = id === 'tosha'
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 48)
  const center = cab
    ? 1.3
    : id === 'pryg' || id === 'luchik'
      ? 1.83
      : ['bip', 'shurshik', 'iskorka'].includes(id)
        ? 1.72
        : 1.61
  camera.position.set(0, center + 2.2, 20)
  camera.lookAt(0, center, 0)
  const signals: Signals = { scene: 0, fox: 0, tractor: 0, paused: false }
  const motion = makeMotion(signals)
  let alive = true,
    frame = 0,
    then = 0,
    shown = false
  let player: ReturnType<typeof bindGuide> | undefined
  function dispose(model: T.Object3D) {
    model.traverse((m) => {
      if (m instanceof T.SkinnedMesh) m.skeleton.dispose()
      if (m instanceof T.Mesh) {
        m.geometry.dispose()
        for (const material of [m.material].flat()) material.dispose()
      }
    })
  }
  function draw() {
    if (!player || !alive) return
    renderer.render(scene, camera)
    if (!shown) {
      shown = true
      ready()
    }
  }
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    const half = Math.max(center + 0.235, ((cab ? 2.39 : id === 'iskorka' ? 1.89 : 1.55) * h) / w)
    camera.left = (-half * w) / h
    camera.right = -camera.left
    camera.top = half
    camera.bottom = -half
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, 900 / Math.max(w, h)))
    renderer.setSize(w, h)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  host.append(canvas)
  canvas.addEventListener('webglcontextlost', fail)
  resize()
  const due = cadence(read().gentle ? 30 : 60)
  function tick(now: number) {
    if (!alive || !player) return
    const { paused, gesture = 'idle', speaking, speechWord, gentle } = read()
    if (document.hidden || paused) then = now
    else if (due(now)) {
      const dt = Math.min(0.08, (now - then) * 0.001)
      then = now
      signals.speaking = speaking ? (cab ? 'tractor' : 'fox') : null
      signals.speechWord = speechWord
      const pose = motion.step(signals, dt * (gentle ? 0.68 : 1))
      player.apply(pose, gesture)
      draw()
    }
    frame = requestAnimationFrame(tick)
  }
  loadGuide(
    id,
    ({ scene: model, animations }) => {
      if (!alive) {
        dispose(model)
        return
      }
      model.position.set(
        cab ? -0.53 : id === 'iskorka' ? 0.37 : id === 'luchik' || id === 'murchik' ? 0.12 : 0,
        0,
        cab ? 0.83 : 0,
      )
      model.rotation.y = cab ? -0.63 : 0.17
      player = bindGuide(model, animations, id)
      scene.add(model)
      player.apply(motion.sample(), read().gesture)
      draw()
      then = performance.now()
      frame = requestAnimationFrame(tick)
    },
    () => {
      if (alive) fail()
    },
  )
  return () => {
    alive = false
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', fail)
    player?.stop()
    dispose(scene)
    light()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
