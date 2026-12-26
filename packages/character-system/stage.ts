import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import luchik from '../../art/characters/luchik/luchik.glb?url'
import tosha from '../../art/characters/tosha/tosha.glb?url'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { approach, bindWheels, pitch, yaw } from './drive'

type Signals = { scene: number; fox: number; tractor: number; paused: boolean }

export function mount(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, signals: Signals) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 8000)
  camera.position.z = 4000
  scene.add(new T.HemisphereLight(0xfffcfa, 0xffd7c7, 1.65))
  const key = new T.DirectionalLight(0xfff9e7, 2.1)
  key.position.set(-3, 6, 4)
  const rim = new T.DirectionalLight(0xffefc8, 2.2)
  rim.position.set(3, 3, -3)
  scene.add(key, rim)

  const sphere = new T.SphereGeometry(1, 28, 20)
  const round = new RoundedBoxGeometry(2, 2, 2, 4, 0.36)
  const tire = new T.CylinderGeometry(1, 1, 2, 36).rotateZ(Math.PI / 2)
  const materials = new Map<string, T.MeshStandardMaterial>()
  const geometries = new Set<T.BufferGeometry>()
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const obj = new T.Group()
    parent.add(obj)
    obj.position.set(x, y, z)
    return obj
  }
  function form(
    parent: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geometry: T.BufferGeometry = sphere,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.65,
          transparent: color === '#386443',
          opacity: color === '#386443' ? 0.24 : 1,
        }),
      )
    geometries.add(geometry)
    const obj = new T.Mesh(geometry, materials.get(color))
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    parent.add(obj)
    return obj
  }
  const fur = '#ff8229',
    cream = '#fff4da',
    chocolate = '#7c3826',
    ink = '#292335',
    teal = '#09b6aa',
    gold = '#ffb724'
  function smile(parent: T.Object3D, y: number, z: number) {
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(-0.16, 0.06, 0),
      new T.Vector3(),
      new T.Vector3(0.16, 0.06, 0),
    ])
    form(parent, ink, 0, y, z, 1, 1, 1, new T.TubeGeometry(curve, 14, 0.018, 8, false))
  }
  const eyes: T.Group[] = []
  function eye(parent: T.Object3D, x: number, y: number, z: number) {
    const g = group(parent, x, y, z)
    eyes.push(g)
    form(g, ink, 0, 0, 0, 0.088, 0.126, 0.063)
    form(g, '#ffffff', -0.027, 0.044, 0.056, 0.028, 0.028, 0.013)
    form(g, cream, 0.029, -0.046, 0.057, 0.012, 0.012, 0.01)
  }
  const fox = group(scene)
  form(fox, '#386443', 0, 0, -1, 1.06, 0.14, 0.02)
  const body = group(fox)
  body.rotation.y = 0.18
  body.rotation.x = 0.075
  const tail = group(body, -0.25, 0.38, -0.31)
  form(tail, fur, -0.4, 0.16, 0, 0.54, 0.26, 0.27).rotation.z = -0.35
  form(tail, cream, -0.76, 0.37, 0, 0.31, 0.23, 0.24).rotation.z = -0.65
  form(body, fur, 0, 0.68, 0, 0.46, 0.57, 0.38)
  form(body, cream, 0, 0.68, 0.235, 0.33, 0.45, 0.17)
  const arms: T.Group[] = []
  for (const s of [-1, 1]) {
    form(body, chocolate, s * 0.235, 0.135, 0.1, 0.218, 0.137, 0.275)
    const arm = group(body, s * 0.34, 0.92, 0.06)
    arms.push(arm)
    form(arm, fur, 0, -0.19, 0, 0.14, 0.265, 0.145)
    form(arm, chocolate, 0, -0.41, 0, 0.135, 0.15, 0.153)
  }
  form(body, teal, 0, 1.07, 0.01, 0.53, 0.157, 0.46)
  form(body, teal, 0.32, 0.9, 0.36, 0.105, 0.227, 0.08, round).rotation.z = 0.51
  form(body, gold, 0.32, 1.06, 0.38, 0.092, 0.092, 0.064)
  const head = group(body, 0, 1.57, 0.015)
  form(head, fur, 0, 0.085, 0, 0.814, 0.665, 0.61)
  const ears: T.Group[] = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.49, 0.46, -0.07)
    ears.push(ear)
    const profile = [
      new T.Vector2(0.28, 0),
      new T.Vector2(0.252, 0.21),
      new T.Vector2(0.12, 0.52),
      new T.Vector2(0.068, 0.59),
      new T.Vector2(0, 0.61),
    ]
    const shell = new T.LatheGeometry(profile, 28)
    form(ear, fur, 0, 0, 0, 1, 1, 0.73, shell)
    form(ear, '#ffb396', 0, 0.025, 0.112, 0.65, 0.75, 0.47, shell)
    form(head, cream, s * 0.314, -0.179, 0.31, 0.475, 0.282, 0.277).rotation.z = s * 0.12
    form(head, '#fd9376', s * 0.505, -0.122, 0.564, 0.098, 0.044, 0.027)
    eye(head, s * 0.291, 0.074, 0.559)
    form(head, chocolate, s * 0.305, 0.283, 0.549, 0.079, 0.023, 0.019).rotation.z = -s * 0.16
  }
  form(head, cream, 0, -0.204, 0.525, 0.33, 0.202, 0.155)
  form(head, ink, 0, -0.117, 0.69, 0.12, 0.078, 0.074)
  smile(head, -0.269, 0.677)
  form(head, fur, -0.095, 0.692, 0, 0.204, 0.084, 0.105).rotation.z = -0.62

  const tractor = group(scene)
  form(tractor, '#386443', 0, 0, -1.4, 1.22, 0.14, 0.02)
  const chassis = group(tractor)
  chassis.rotation.set(pitch, yaw, 0)
  const cab = group(chassis)
  form(cab, '#06887c', 0, 0.615, 0, 0.6, 0.267, 0.96, round)
  form(cab, teal, 0, 1.08, -0.37, 0.63, 0.73, 0.572, round)
  form(cab, '#fffbe6', 0, 1.426, 0.108, 0.559, 0.316, 0.139, round)
  form(cab, '#95dfec', 0.565, 1.41, -0.411, 0.105, 0.32, 0.368, round)
  form(cab, gold, 0, 1.832, -0.37, 0.738, 0.114, 0.682, round)
  form(cab, teal, 0, 0.87, 0.678, 0.58, 0.337, 0.476, round)
  form(cab, '#38536a', 0, 0.564, 1.128, 0.63, 0.084, 0.123, round)
  form(cab, '#445766', 0.464, 1.353, 0.515, 0.047, 0.245, 0.047, round)
  form(cab, '#445766', 0.464, 1.566, 0.515, 0.07, 0.062, 0.069, round)
  smile(cab, 0.788, 1.157)
  const wheels: T.Group[] = []
  for (const s of [-1, 1]) {
    eye(cab, s * 0.225, 1.48, 0.246)
    form(cab, gold, s * 0.374, 0.986, 1.145, 0.132, 0.132, 0.071)
    form(cab, '#fff6bd', s * 0.374, 0.986, 1.183, 0.098, 0.098, 0.062)
    for (const rear of [true, false]) {
      const r = rear ? 0.534 : 0.36
      const wheel = group(chassis, 0.696 * s, r, rear ? -0.565 : 0.734)
      wheel.scale.setScalar(r)
      wheels.push(wheel)
      form(wheel, '#26374b', 0, 0, 0, 0.36, 0.97, 0.97, tire)
      form(wheel, '#34465c', 0, 0, 0, 0.423, 0.927, 0.927)
      form(wheel, gold, s * 0.357, 0, 0, 0.149, 0.598, 0.598, tire)
      form(wheel, cream, s * 0.485, 0, 0, 0.101, 0.304, 0.304, tire)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        form(
          wheel,
          '#34465c',
          0,
          0.96 * Math.cos(a),
          0.96 * Math.sin(a),
          0.359,
          0.086,
          0.117,
          round,
        ).rotation.x = a
      }
    }
  }

  const tree = group(scene, 0, 0, -900)
  form(tree, chocolate, 0, 0.66, 0, 0.123, 0.71, 0.13, round)
  form(tree, '#62a535', 0.06, 1.49, 0, 0.63, 0.83, 0.55)
  form(tree, '#79b637', -0.43, 1.21, 0.16, 0.55, 0.51, 0.43)
  form(tree, '#79b637', 0.465, 1.24, 0.085, 0.482, 0.596, 0.397)
  for (const [x, y] of [
    [-0.5, 1.45],
    [0.19, 1.68],
    [0.6, 1.08],
    [-0.21, 1.12],
  ] as const)
    form(tree, '#f04831', x, y, 0.545, 0.104, 0.111, 0.11)

  let w = 0,
    h = 0,
    size = 1,
    inset = 0,
    clock = 0,
    startFox = 0,
    startTractor = -2
  let last = performance.now(),
    lastFox = signals.fox,
    lastTractor = signals.tractor
  let id = 0,
    previousScene = signals.scene
  let disposed = false
  let ground = 0
  let spin: ReturnType<typeof bindWheels>
  const cleanup: (() => void)[] = []
  const updates: ((dt: number) => void)[] = []
  function load(url: string, parent: T.Group, original: T.Group, isFox: boolean) {
    new GLTFLoader().load(
      url,
      ({ scene: model, animations }) => {
        const mixer = new T.AnimationMixer(model)
        function release() {
          mixer.stopAllAction()
          mixer.uncacheRoot(model)
          model.traverse((mesh) => {
            if (mesh instanceof T.SkinnedMesh) mesh.skeleton.dispose()
            if (mesh instanceof T.Mesh) {
              mesh.geometry.dispose()
              for (const m of [mesh.material].flat()) m.dispose()
            }
          })
        }
        if (disposed) {
          release()
          return
        }
        cleanup.push(release)
        const clips = new Map(animations.map((a) => [a.name, mixer.clipAction(a)]))
        const gesture = clips.get(isFox ? 'wave' : 'happy')
        if (!gesture) return
        model.scale.setScalar(isFox ? 0.76 : 0.78)
        model.rotation.set(pitch, isFox ? 0.15 : yaw, 0)
        if (!isFox) spin = bindWheels(model)
        original.visible = false
        parent.add(model)
        let trigger = isFox ? -1 : startTractor,
          active: T.AnimationAction | undefined
        updates.push((dt) => {
          const event = isFox ? startFox : startTractor
          const resting = clips.get(clock % 5 > 3.6 ? 'blink' : 'idle')
          const current = event !== trigger ? gesture : active?.isRunning() ? active : resting
          if (event !== trigger || current !== active) {
            active?.stop()
            current?.reset().setLoop(T.LoopOnce, 1).play()
            trigger = event
            active = current
          }
          mixer.update(dt)
        })
      },
      undefined,
      () => {
        /* Keep the procedural character when the asset is unavailable. */
      },
    )
  }
  load(luchik, fox, body, true)
  load(tosha, tractor, chassis, false)
  function draw() {
    const t = signals.scene === 1 ? Math.min(1, clock / 2) : 1
    const entry = 1 - t * t * (3 - 2 * t)
    const wave = Math.max(0, 1 - (clock - startFox) / 2)
    const nod = Math.max(0, 1 - (clock - startTractor) / 1.25)
    head.rotation.z = 0.045 * Math.sin(clock * 1.6) + wave * 0.12
    tail.rotation.z = 0.12 * Math.sin(clock * 2.4)
    ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.385 + 0.046 * Math.sin(clock * 2.4 + i))))
    arms[0]!.rotation.z = -0.42
    arms[1]!.rotation.z = 0.42 + Math.min(1, wave * 5) * (1.77 + 0.28 * Math.sin(clock * 10))
    for (const e of eyes) e.scale.y = Math.min(1, 0.06 + Math.abs((clock % 4.6) - 3.28) * 10)
    const offset = entry * (inset + 1.4 * size)
    const { distance, rise } = approach(offset)
    tractor.position.set(w - inset + offset, ground + rise, 0)
    cab.rotation.x = 0.12 * nod * Math.sin(clock * 11)
    spin?.(distance / size)
    wheels.forEach((o) => (o.rotation.x = -distance / (size * o.scale.x)))
    renderer.render(scene, camera)
  }
  function tick(now: number) {
    id = requestAnimationFrame(tick)
    if (document.hidden || signals.paused) {
      last = now
      return
    }
    if (now - last < 15) return
    clock += Math.min(0.08, (now - last) / 1000)
    last = now
    if (signals.fox !== lastFox || signals.scene !== previousScene) startFox = clock
    if (signals.tractor !== lastTractor || signals.scene !== previousScene) startTractor = clock
    lastFox = signals.fox
    lastTractor = signals.tractor
    if (previousScene !== signals.scene) layout()
    previousScene = signals.scene
    for (const update of updates) update(Math.min(0.08, (now - previousFrame) / 1000))
    previousFrame = now
    draw()
  }
  function resize() {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    camera.right = w
    camera.top = h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1920 / w, 1260 / h))
    renderer.setSize(w, h, false)
    layout()
    draw()
  }
  function layout() {
    const mobile = window.matchMedia('(max-width:680px)').matches
    const greeting = signals.scene === 1 || signals.scene === 8
    inset = w * (mobile ? 0.195 : greeting ? 0.25 : 0.11)
    size = Math.min(inset * (greeting && !mobile ? 0.53 : 0.78), (mobile ? 145 : h * 0.5) / 2.82)
    const bottom = (mobile ? 0 : h * 0.05) + size * 0.13
    fox.position.set(inset, bottom, 0)
    fox.scale.setScalar(size)
    ground = bottom
    tractor.scale.setScalar(size)
    tree.position.set(w * 0.065, h * 0.485, -900)
    tree.scale.setScalar(Math.min(w * 0.114, h * 0.169))
  }
  let previousFrame = last
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  id = requestAnimationFrame(tick)
  return () => {
    disposed = true
    cleanup.forEach((release) => release())
    observer.disconnect()
    cancelAnimationFrame(id)
    materials.forEach((m) => m.dispose())
    geometries.forEach((g) => g.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
