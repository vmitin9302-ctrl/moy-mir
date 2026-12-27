import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { lightRig } from './garden'
import { finishLessonPiece, panelGlaze } from './surfaces'
import { cadence } from './cadence'
import { focus } from './focus'
import { disposeModel, workshopProps } from './dioramas'
import { loadActor, luchik, tosha } from './models'
import { bindPerformance, makeMotion, type Signals } from './performance'

type Level = 'low' | 'medium' | 'high'
type State = Signals & { environment: string }
type View = ReturnType<ReturnType<typeof workshopProps>['build']>
const quad = new T.Vector2()

// These meshes sit behind the tangible pieces. Their extents follow the same
// native controls used for mouse, keyboard, touch, a board and the flat version.
function furnishings(lite: boolean) {
  const tile = new RoundedBoxGeometry(2, 2, 2, 3, 0.255)
  const materials = new Map<number, T.MeshStandardMaterial>()
  const plane = new T.PlaneGeometry(2, 2)
  const surface = document.createElement('canvas')
  surface.width = surface.height = 96
  const ctx = surface.getContext('2d')!
  const tint = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  tint.addColorStop(0, '#fff')
  tint.addColorStop(0.21, '#ffffffce')
  tint.addColorStop(0.51, '#ffffff60')
  tint.addColorStop(1, '#ffffff00')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, 96, 96)
  const map = new T.CanvasTexture(surface)
  const shade = new T.MeshBasicMaterial({
    color: 0x412431,
    map,
    opacity: 0.54,
    transparent: true,
    depthWrite: false,
  })
  function tone(color: number) {
    if (!materials.has(color)) {
      const material = new T.MeshStandardMaterial({ color, roughness: 0.54 })
      if (!lite) panelGlaze(material)
      materials.set(color, material)
    }
    return materials.get(color)!
  }
  return {
    tone,
    tile: () => new T.Mesh(tile, tone(0xfffbef)),
    shadow: () => new T.Mesh(plane, shade),
    dispose() {
      map.dispose()
      shade.dispose()
      tile.dispose()
      plane.dispose()
      materials.forEach((m) => m.dispose())
    },
  }
}

const rectOf = (target: Element, frame: DOMRect) => {
  const v = target.getBoundingClientRect(),
    s = 10 / frame.height
  return {
    x: (v.x + v.width * 0.5 - frame.x - frame.width * 0.5) * s,
    y: (frame.y + frame.height * 0.5 - v.y - v.height * 0.5) * s,
    w: v.width * s,
    h: v.height * s,
  }
}
type Rect = ReturnType<typeof rectOf>
type Figure = View & { key: string; born: number; hover: number; shadow: T.Mesh }
type Plate = { face: T.Mesh; rim: T.Mesh; shadow: T.Mesh }
const figures = '[data-figure],[data-choice],[data-animal]'
const panels = '.mm-tile,.purchase-purse,.paint-line,.word-pair,.animal-path .now:not(:only-child)'
export function mount(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  id: string,
  state: State,
  level: Level,
  options: { effects: boolean; gentle: boolean; adaptive: boolean },
  ready: () => void,
  fail: () => void,
) {
  const stage = host.parentElement!
  const effects = options.effects && !options.gentle
  const high = level === 'high',
    lite = level === 'low'
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 5, -5, 0.1, 92)
  camera.position.z = 40
  const darken = lightRig(scene, renderer, high, 18)
  renderer.shadowMap.autoUpdate = false
  canvas.dataset.quality = level
  canvas.dataset.lesson = id
  const assets = workshopProps(id, level),
    props = furnishings(lite)
  function build(key: string) {
    const view = assets.build(key)
    if (!lite) finishLessonPiece(view.root)
    return view
  }
  const motion = makeMotion(state)
  let closed = false,
    raf = 0,
    first = true,
    last = 0,
    time = 0,
    span = 0,
    width = 0,
    height = 0,
    environment = ''
  const lens = focus(scene, renderer, camera, level)
  let adapted = false,
    slow = 0,
    samples = 0
  const items = new Map<Element, Figure>()
  const plates = new Map<Element, Plate>()
  const cast: {
    model: T.Group
    button: HTMLButtonElement
    shadow: T.Mesh
    feet: T.Mesh[]
    perform: ReturnType<typeof bindPerformance>
    fox: boolean
  }[] = []
  let flying: { view: View; from: Rect; start: number; part: string; scene: number } | undefined
  function actor(fox: boolean) {
    const button = host.querySelector<HTMLButtonElement>(fox ? '.world-fox' : '.world-tractor')
    if (!button) return Promise.resolve()
    return new Promise<void>((resolve, reject) =>
      loadActor(
        fox ? luchik : tosha,
        ({ scene: model, animations }) => {
          if (closed) {
            disposeModel(model)
            return resolve()
          }
          const puppet = new T.Group(),
            shadow = props.shadow()
          const feet = Array.from({ length: fox ? 2 : 3 }, () => props.shadow())
          scene.add(...feet)
          puppet.add(model)
          cast.push({
            model: puppet,
            feet,
            button,
            fox,
            shadow,
            perform: bindPerformance(model, animations, fox),
          })
          scene.add(puppet, shadow)
          resolve()
        },
        reject,
        undefined,
        !lite,
      ),
    )
  }
  function clearPart() {
    if (flying) {
      scene.remove(flying.view.root)
      flying.view.release()
      flying = undefined
    }
  }
  function fit(event: Event) {
    const { source, item } = (event as CustomEvent<{ source: HTMLButtonElement; item: string }>).detail
    clearPart()
    const view = build(item)
    const from = rectOf(source.querySelector('svg')!, canvas.getBoundingClientRect())
    scene.add(view.root)
    flying = { view, from, start: time, part: item, scene: state.scene }
  }
  function land(frame: DOMRect) {
    if (width !== frame.width || height !== frame.height) {
      width = frame.width
      height = frame.height
      span = (width * 10) / height
      camera.right = span / 2
      camera.left = -span / 2
      camera.updateProjectionMatrix()
      const pixel = Math.min(
        devicePixelRatio,
        high ? 1.8 : 1.25,
        (adapted ? 1080 : high ? 2880 : lite ? 1056 : 1910) / width,
        (high ? 1620 : lite ? 768 : 1080) / height,
      )
      renderer.setSize(Math.floor(width * pixel), Math.floor(height * pixel), false)
      environment = ''
    }
    if (environment !== state.environment) {
      environment = state.environment
      lens.layout(environment, span)
      canvas.dataset.environment = environment
      renderer.shadowMap.needsUpdate = true
    }
  }
  function arrangeActors(frame: DOMRect, dt: number) {
    const mobile = matchMedia('(max-aspect-ratio: 5/4)').matches
    const pose = motion.step(state, dt * (options.gentle ? 0.68 : 1))
    const subject = stage.querySelector('.mm-paper > :nth-child(2)')!
    const middle = rectOf(subject, frame)
    for (const { model, button, shadow, feet, fox, perform } of cast) {
      let s = Math.min(fox ? 1.52 : 1.13, span * (fox ? 0.081 : 0.05))
      let x = (fox ? -0.343 : 0.332) * span,
        y = -3.72
      if (mobile) {
        s = Math.min(1.05, span * 0.084)
        x = -span * 0.345
        y = middle.y - 1.74 * s - 0.2
        if (id === 'market' || id === 'palette') {
          const art = rectOf(subject.querySelector('[data-figure]')!, frame)
          s = Math.min(s, art.h * 0.29)
          y = art.y - 1.74 * s
          if (id === 'market') {
            s = Math.min(0.71, span * 0.057)
            x = -span * 0.412
            y = art.y - 1.77 * s
          }
        }
      }
      model.visible = shadow.visible = fox || !mobile
      button.hidden = !model.visible
      feet.forEach((contact, i) => {
        contact.visible = model.visible
        const u = fox ? (i ? 0.266 : -0.248) : [-1.36, -0.51, 1.41][i]
        contact.position.set(x + u * s, y + (0.011 - (fox ? 0 : [0.039, 0.105, 0.016][i])) * s, 1.024)
        contact.scale.set(s * (fox ? 0.356 : 0.529), 0.09 * s, 1)
      })
      perform.apply(pose)
      if (!model.visible) continue
      model.scale.setScalar(s)
      model.position.set(x, y, 4)
      model.rotation.set(fox ? 0.034 : 0.093, fox ? 0.23 : -0.55, 0, 'XYZ')
      shadow.position.set(x + (fox ? -0.04 : 0.21) * s, y - 0.047 * s, 1)
      shadow.scale.set((fox ? 1.85 : 2.64) * s, 0.484 * s, 1)
      const w = (fox ? 2.24 : 3.69) * s,
        h = (fox ? 3.49 : 2.84) * s
      const css = [((x - w * 0.5) * 100) / span + 50, 50 - (y + h) * 10, (w * 100) / span, h * 10].map(
        (v) => v.toFixed(3) + '%',
      )
      if (button.dataset.bounds !== css.join(' ')) {
        button.dataset.bounds = css.join(' ')
        ;[button.style.left, button.style.top, button.style.width, button.style.height] = css
      }
    }
  }
  function removeFigure(node: Element, item: Figure) {
    item.release()
    scene.remove(item.root, item.shadow)
    items.delete(node)
  }
  function syncFigures(frame: DOMRect, dt: number) {
    let arrival: Rect | undefined
    const rendered: string[] = []
    for (const [node, obj] of items) if (!stage.contains(node)) removeFigure(node, obj)
    for (const node of stage.querySelectorAll<HTMLElement>(figures)) {
      const { choice, figure, animal, home } = node.dataset
      let key = choice || figure || ['animal', animal, home || '', node.className].join(':')
      const spot = choice || animal ? node.querySelector('svg')! : node
      const box = rectOf(spot, frame)
      if (key.startsWith('goods:')) {
        const row = rectOf(stage.querySelector('.purchase-coins')!, frame)
        box.w = row.w
        box.x = row.x
      }
      let item = items.get(node)
      // Fit the arriving part before replacing the rocket. Progress and
      // keyboard focus have already advanced, so a quick Next is still valid.
      if (
        flying &&
        item &&
        state.scene === flying.scene &&
        key.startsWith('rocket') &&
        time - flying.start < 0.438
      )
        key = item.key
      if (item && item.key !== key) {
        removeFigure(node, item)
        item = undefined
      }
      if (!item) {
        item = { ...build(key), key, born: time, hover: 0, shadow: props.shadow() }
        items.set(node, item)
        scene.add(item.root, item.shadow)
      }
      const { root, piece, ratio, shadow } = item

      const age = time - item.born
      const button = node.closest('button')
      const hot = !!button?.matches(':enabled:is(:hover,:focus-visible)')
      item.hover += (Number(hot) - item.hover) * (1 - Math.exp(-dt * 13))
      const shape = key.startsWith('rocket'),
        coin = key === 'price1'
      const main = !!figure && !button
      const size = 0.5 * Math.min(box.w / ratio, box.h)
      item.spread?.(box.w / Math.max(0.001, size * 2))
      const hover = item.hover
      const spring = effects ? Math.sin(age * 10) * Math.exp(-age * 5) : 0
      const scale = size * (1 + 0.056 * hover + 0.12 * spring)
      const lively = main && !/^(tree|tracks|goods|road|easel|paint|ring)/.test(key)
      root.position.set(
        box.x,
        box.y + size * (hover * 0.059 + (lively && effects ? 0.034 * Math.sin(time * 1.9) : 0)),
        18,
      )
      const tilt = effects && lively ? Math.sin(time * 1.34) * 0.11 : 0
      root.rotation.set(
        choice ? -0.064 : 0,
        tilt + hover * 0.19,
        button?.getAttribute('aria-pressed') === 'true' && !coin ? -0.092 : 0,
      )
      root.scale.setScalar(scale)
      piece.rotation.x = hover * -0.115
      item.tick?.(effects ? time : 0, effects ? age : 2)
      const sh = coin ? 0.68 : 1
      shadow.visible = !/^(tracks|ring|tree|road)/.test(key)
      shadow.position.set(box.x + size * 0.04, box.y - size * (coin ? 0.72 : 0.825), 13)
      shadow.scale.set((main ? 1.18 : 1.03) * size * sh, (main ? 0.24 : 0.17) * size * sh, 1)
      if (button?.style.transform.includes('translateX')) root.position.z = 24
      if (shape) arrival = box
      if (!choice && !key.startsWith('paint:') && !coin) rendered.push(key)
    }
    const subject = rendered.join(' ')
    if (canvas.dataset.subject !== subject) canvas.dataset.subject = subject
    if (flying) {
      const { view, part, from, start } = flying
      const t = Math.min(1, (time - start) / 0.48)
      if (!arrival || t === 1 || state.scene !== flying.scene) clearPart()
      else {
        const u = t * t * (3 - 2 * t)
        const h = Math.min(arrival.w, arrival.h)
        const y = arrival.y + h * (part === 'triangle' ? 0.302 : -0.078)
        const end = h * (part === 'circle' ? 0.37 : 0.58)
        view.root.position.set(
          T.MathUtils.lerp(from.x, arrival.x, u),
          T.MathUtils.lerp(from.y, y, u) + Math.sin(t * Math.PI) * 0.66,
          25,
        )
        view.root.rotation.y = Math.sin(t * Math.PI) * 0.58
        view.root.scale.setScalar(0.5 * T.MathUtils.lerp(Math.min(from.w, from.h), end, u))
      }
    }
  }
  function syncPanels(frame: DOMRect) {
    for (const [node, p] of plates)
      if (!stage.contains(node) || !node.matches(panels)) {
        scene.remove(p.face, p.rim, p.shadow)
        plates.delete(node)
      }
    for (const node of stage.querySelectorAll(panels)) {
      let tile = plates.get(node)
      if (!tile) {
        tile = { face: props.tile(), rim: props.tile(), shadow: props.shadow() }
        plates.set(node, tile)
        scene.add(tile.face, tile.rim, tile.shadow)
      }
      const { face, rim, shadow } = tile
      const { x, y, w, h } = rectOf(node, frame)
      const selected = node.matches('.mm-tile:has(> svg),.now')
      const purse = node.matches('.purchase-purse')
      const edge = Math.min(0.086, h * 0.028)
      face.material = props.tone(selected ? 0xd9ffeb : purse ? 0x994931 : 0xfffbed)
      rim.material = props.tone(selected ? 0x147864 : purse ? 0x844023 : 0xd88a4e)
      face.position.set(x, y, 10)
      face.scale.set(w / 2, h / 2, 0.174)
      rim.position.set(x, y - edge, 9.77)
      rim.scale.set(w / 2 + edge * 0.46, h / 2 + edge * 0.75, 0.172)
      shadow.position.set(x + 0.051, y - h * 0.455, 9.31)
      shadow.scale.set(w * 0.68, h * 0.174 + 0.088, 1)
    }
  }
  function draw(dt: number) {
    const frame = canvas.getBoundingClientRect()
    if (!frame.height || !frame.width) return
    time += dt
    land(frame)
    lens.render(effects ? time : 0)
    arrangeActors(frame, dt)
    syncPanels(frame)
    syncFigures(frame, dt)
    if (canvas.dataset.figures !== String(items.size)) canvas.dataset.figures = String(items.size)
    renderer.render(scene, camera)
    if (first) {
      first = false
      canvas.dataset.actors = String(cast.length)
      renderer.getDrawingBufferSize(quad)
      canvas.dataset.buffer = quad.x + 'x' + quad.y
      ready()
    }
  }
  const due = cadence(lite || options.gentle ? 30 : 60)
  function frame(now: number) {
    if (closed) return
    const elapsed = now - last
    if ((first || (!state.paused && !document.hidden)) && due(now)) {
      if (!first && options.adaptive && !lite && samples < 100) {
        samples++
        if (elapsed > 40) slow++
        if (samples === 100 && slow > 55) {
          adapted = true
          renderer.shadowMap.enabled = false
          canvas.dataset.adapted = 'true'
          width = 0
        }
      }
      try {
        draw(first ? 0 : Math.min(0.083, elapsed / 1000))
      } catch {
        failure()
        return
      }
      last = now
    } else if (state.paused || document.hidden) last = now
    raf = requestAnimationFrame(frame)
  }
  function dispose() {
    if (closed) return
    closed = true
    cancelAnimationFrame(raf)
    stage.removeEventListener('fit-part', fit)
    clearPart()
    for (const [node, item] of items) removeFigure(node, item)
    for (const { perform, model } of cast) {
      perform.stop()
      disposeModel(model)
    }
    lens.dispose()
    darken()
    props.dispose()
    assets.dispose()
    renderer.dispose()
    if (!context.isContextLost()) renderer.forceContextLoss()
  }
  function failure() {
    if (!closed) {
      dispose()
      fail()
    }
  }
  void Promise.all([actor(true), actor(false), assets.pending]).then(() => {
    if (closed) return
    stage.addEventListener('fit-part', fit)
    raf = requestAnimationFrame(frame)
  }, failure)
  return dispose
}
