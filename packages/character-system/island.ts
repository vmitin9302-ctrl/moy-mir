import * as T from 'three'
import { studio, stream, sapling, bloom, cottage, lightRig, type Kit } from './garden'

const ivory = 0xfff3d4,
  sea = 0x128b97,
  coral = 0xf05035,
  sun = 0xffb728,
  iris = 0x9861d5,
  bark = 0x94552f
const tilt = 0.635
function landmark(b: Kit, i: number) {
  const { put, shadow } = b
  shadow(0, 0, 1.92, 1.22)
  switch (i) {
    case 0:
      sapling(b, -0.84, 0.05, 1.07, 32, 0, true)
      sapling(b, 0.16, -0.55, 1.32, 29)
      sapling(b, 1.14, 0.14, 0.9, 72, 0, true)
      for (const [x, z, s] of [
        [-0.4, 0.6, 0.78],
        [0.44, 0.86, 0.52],
        [0.76, 0.43, 0.6],
      ]) {
        put('post', ivory, x, 0.31 * s, z, 0.19 * s, 0.31 * s, 0.19 * s)
        put('puff', coral, x, 0.69 * s, z, 0.57 * s, 0.36 * s, 0.54 * s)
        for (const k of [-1, 0, 1])
          put(
            'bead',
            ivory,
            x + k * 0.285 * s,
            0.89 * s,
            z + (k ? 0.27 : 0.416) * s,
            0.094 * s,
            0.071 * s,
            0.096 * s,
          )
      }
      break
    case 1:
      cottage(b, -0.12, 0, 1.08, 0xe45037, 0x396591, true)
      put('post', ivory, 1.084, 1.06, -0.52, 0.49, 1.06, 0.49)
      put('puff', coral, 1.084, 2.08, -0.52, 0.5, 0.45, 0.5)
      for (let i = 0; i < 3; i++)
        put('ring', sea, 1.084, 0.31 + i * 0.56, -0.52, 0.47, 0.47, 0.64, 0, 0, Math.PI / 2)
      for (let k = 0; k < 3; k++) {
        put('post', bark, -1.5 + 0.38 * k, 0.25, 1.2, 0.048, 0.34, 0.053)
        put('puff', k % 2 ? 0xffc338 : coral, -1.5 + 0.38 * k, 0.61, 1.2, 0.178, 0.148, 0.148)
      }
      break
    case 2:
      cottage(b, 0, 0, 1.1, 0xffcf6c, sea)
      for (const a of [-1, 1]) {
        put('block', 0xde4036, 0.26 * a, 2.94, 0.12, 0.117, 0.8, 0.114, 0.36 * a)
        put('block', ivory, a * 0.32, 0.26, 1.11, 0.362, 0.104, 0.44, a * 0.155)
      }
      put('block', 0xde4036, 0, 2.74, 0.12, 0.36, 0.102, 0.12)
      break
    case 3:
      for (const [j, h] of [1.6, 2.5, 1.92].entries()) {
        const x = (j - 1) * 1.02,
          z = j === 1 ? -0.42 : 0,
          c = [iris, 0xe76b44, sea][j]
        put('block', c, x, h * 0.5, z, 0.49, h * 0.5, 0.52)
        put('block', ivory, x, h, z, 0.53, 0.098, 0.56)
        put('peak', c, x, h + 0.512, z, 0.778, 0.45, 0.778, 0, 0.26)
        put('puff', sun, x, h + 0.943, z, 0.131, 0.131, 0.131)
        put('block', 0x43396f, x, 0.36, z + 0.52, 0.19, 0.365, 0.044)
        for (let n = 0; n < j + 1; n++)
          put('puff', ivory, x, h - 0.339 - n * 0.372, z + 0.54, 0.14, 0.14, 0.06)
      }
      break
    case 4:
      put('post', 0x466796, 0, 0.17, 0, 1.21, 0.17, 1.21)
      put('post', ivory, 0, 1.52, 0, 0.533, 1.03, 0.54)
      put('peak', coral, 0, 3.085, 0, 0.548, 0.61, 0.546)
      for (const k of [-1, 1]) put('block', coral, k * 0.603, 0.818, 0, 0.18, 0.65, 0.18, k * 0.35)
      put('ring', sea, 0, 1.95, 0.484, 0.318, 0.318, 1.84)
      put('puff', 0x205485, 0, 1.95, 0.526, 0.32, 0.32, 0.09)
      put('puff', 0xb5effe, -0.113, 2.064, 0.61, 0.091, 0.091, 0.04)
      put('ring', coral, 0, 0.87, 0, 0.61, 0.61, 1.82, 0, 0, Math.PI / 2)
      break
    case 5:
      put('post', 0xe9aa57, 0, 0.732, 0, 0.765, 0.73, 0.756)
      put('ring', 0xffe591, 0, 1.41, 0, 0.703, 0.703, 2.12, 0, 0, Math.PI / 2)
      for (let k = -2; k <= 2; k++) {
        const c = [0x248cc4, coral, sun, 0x25ba9e, iris][k + 2]
        put('post', c, k * 0.313, 1.9, -0.07, 0.15, 0.942, 0.15, -k * 0.243)
        put('peak', ivory, k * 0.584, 3.005 - 0.062 * k * k, -0.07, 0.162, 0.28, 0.155, -k * 0.243)
        put('bead', c, k * 0.642, 3.217 - 0.062 * k * k, -0.07, 0.078, 0.12, 0.081, k * 0.25)
      }
      put('puff', ivory, -0.27, 0.608, 0.692, 1.213, 0.813, 0.19, 0.39)
      for (let k = 0; k < 4; k++)
        put(
          'puff',
          [coral, sea, sun, iris][k],
          -0.91 + k * 0.445,
          0.59 + 0.23 * Math.sin(k),
          0.87,
          0.181,
          0.197,
          0.091,
        )
      break
    case 6:
      put('puff', sun, 0, 1.3, 0, 1.265, 1.16, 1.03)
      for (const a of [-1, 1]) {
        put('puff', 0x382c50, a * 0.41, 1.58, 0.97, 0.114, 0.157, 0.076)
        put('puff', 0xff7043, a * 0.738, 1.305, 0.82, 0.175, 0.114, 0.097)
        put('puff', iris, a * 1.137, 1.44, 0, 0.292, 0.55, 0.514)
      }
      put('ring', iris, 0, 1.56, 0, 1.135, 1.18, 2.4)
      for (let j = -6; j <= 6; j++)
        put('bead', 0x713635, j * 0.07, 1.102 + 0.006 * j * j, 1.01, 0.069, 0.065, 0.068)
      break
    case 7:
      for (const a of [-1, 1]) {
        put('post', bark, 1.16 * a, 1.02, 0, 0.115, 1.112, 0.118, a * -0.17)
        for (let j = 0; j < 6; j++) {
          const r = (j * Math.PI) / 3
          put(
            'puff',
            j % 2 ? 0x4ca942 : 0x7cb422,
            1.35 * a + Math.sin(r) * 0.498,
            2.14,
            Math.cos(r) * 0.52,
            0.216,
            0.143,
            0.758,
            0,
            r,
            -0.14,
          )
        }
      }
      for (let j = -10; j <= 10; j++)
        put(
          'block',
          j % 3 ? ivory : coral,
          j * 0.12,
          0.547 + 0.007 * j * j,
          0,
          0.094,
          0.081,
          0.426,
          j * 0.097,
        )
  }
}
export function mountIsland(
  canvas: HTMLCanvasElement,
  high: boolean,
  lite: boolean,
  moving: boolean,
  hover: { current: number },
  stop: { current: boolean },
) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) throw Error('WebGL')
  const renderer = new T.WebGLRenderer({ alpha: true, canvas, context: gl, antialias: true })
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-12, 12, 6, -6, 0.2, 100)
  cam.position.set(0, 46 * Math.sin(tilt), 46 * Math.cos(tilt))
  cam.lookAt(0, 0, 0)
  const factory = studio(high, lite),
    release = lightRig(scene, renderer, high, 19)
  const main = new T.Group(),
    wave = new T.Group()
  scene.add(main, wave)
  const places = Array.from({ length: 8 }, (_, i) => {
    const place = new T.Group(),
      builder = factory.batch(place)
    landmark(builder, i)
    scene.add(place)
    return { place, free: builder.finish() }
  })
  let frame = 0,
    last = 0,
    scale = 1,
    clean = () => {}
  function layout() {
    clean()
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const small = w < 800
    const H = small ? 22 : 11,
      W = (H * w) / Math.max(1, h)
    Object.assign(cam, { left: -W * 0.5, right: W * 0.5, top: H * 0.5, bottom: -H * 0.5 })
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 2200 / w))
    renderer.setSize(w, h, false)
    const ground = factory.batch(main),
      seaFoam = factory.batch(wave)
    const { put } = ground
    const rng = stream(723)
    const n = small ? 2 : 4
    const dx = W * (small ? 0.452 : 0.222),
      dz = (H * (small ? 0.236 : 0.421)) / Math.sin(tilt)
    scale = Math.min(dx / 5.12, small ? 0.92 : 0.993)
    const z0 = small ? 0.54 : 0.91
    const path = 0xffdc91
    for (let i = 0; i < 8; i++) {
      const x = ((i % n) - (n - 1) * 0.5) * dx,
        z = (Math.floor(i / n) - (8 / n - 1) * 0.5) * dz + z0
      const group = places[i].place
      group.position.set(x, 0, z)
      group.scale.setScalar(scale)
      const r = dx * (0.471 + 0.047 * rng()),
        d = dz * (0.468 + 0.047 * rng())
      for (const [dy, bump, c] of [
        [-0.64, 0.66, 0x60dbd4],
        [-0.61, 0.49, 0xffecc8],
        [-0.411, 0.23, 0x8ec53e],
        [-0.388, 0.032, i % 2 === 0 ? 0xa6d74a : 0xa7dc58],
      ]) {
        put('puff', c, x, dy, z, r + bump, 0.442, d + bump)
      }
      // A band of stepping stones crosses between the terraces.
      if (i % n !== n - 1) {
        for (let k = 0; k < 10; k++) {
          put(
            'puff',
            path,
            x + k * 0.1 * dx,
            0.014,
            z + Math.sin(k * 0.2) * 0.618,
            dx * 0.111,
            0.073,
            0.359,
          )
        }
      }
      if (i + n < 8) {
        for (let k = 0; k < 10; k++)
          put(
            'block',
            k % 2 ? 0xf1ac63 : 0xca8040,
            x + 0.27 * Math.sin(k * 0.55),
            -0.08,
            z + k * dz * 0.1,
            0.486,
            0.118,
            dz * 0.046,
          )
      }
      for (let k = 0; k < (lite ? 3 : 9); k++) {
        const a = rng() * Math.PI * 2
        const u = x + Math.cos(a) * r * 0.72,
          v = z + Math.sin(a) * d * 0.672
        const size = (0.271 + rng() * 0.16) * scale
        if (k < 2 && v < z) sapling(ground, u, v, size, i * 9 + k, -0.15, true)
        else if (k % 3) bloom(ground, u, v, size * 1.57, k % 2 ? 0xff8b41 : ivory, -0.062)
        else put('puff', 0x449e64, u, -0.023, v, size, size * 0.84, size)
      }
    }
    // Buoys and tiny sailing boats at the edge of the archipelago.
    for (const a of [-1, 1]) {
      const x = a * W * (small ? 0.42 : 0.447),
        z = a * (small ? 4.54 : 1.1)
      const s = small ? 0.44 : 0.63
      put('puff', coral, x, -0.21, z, 0.77 * s, 0.26 * s, 0.35 * s)
      put('post', bark, x, 0.57 * s, z, 0.027 * s, 0.61 * s, 0.027 * s)
      for (let k = 0; k < 11; k++) {
        const w = (11 - k) * 0.023 * s
        put('block', ivory, x - w, 0.1 * s * k + 0.09 * s, z, w, 0.06 * s, 0.02 * s)
      }
    }
    for (let i = 0; i < 224; i++) {
      const x = (rng() - 0.5) * W,
        z = ((rng() - 0.5) * H) / Math.sin(tilt)
      seaFoam.put(
        'puff',
        i % 3 ? 0x74e1ee : 0xf6fff9,
        x,
        -0.36,
        z,
        0.057 + rng() * 0.35,
        0.024,
        0.021 + rng() * 0.06,
      )
    }
    const free = ground.finish(),
      splash = seaFoam.finish()
    clean = () => {
      free()
      splash()
    }
    renderer.render(scene, cam)
  }
  function loop(t: number) {
    frame = requestAnimationFrame(loop)
    if (document.hidden || stop.current || t - last < 32) return
    last = t
    wave.position.x = 0.237 * Math.sin(t * 0.00074)
    places.forEach(({ place }, k) => {
      const hot = k === hover.current
      const f = hot ? 1.09 : 1
      place.scale.setScalar(T.MathUtils.lerp(place.scale.x, f * scale, 0.15))
      place.rotation.y = 0.13 * Math.sin(k * 1.72) + (hot ? 0.061 * Math.sin(t * 0.003) : 0)
    })
    renderer.render(scene, cam)
  }
  const observer = new ResizeObserver(layout)
  layout()
  observer.observe(canvas)
  if (moving) frame = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    places.forEach((v) => v.free())
    clean()
    release()
    factory.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
