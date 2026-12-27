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
      break
    case 8:
      put('puff', 0x3bbfc9, 0, 0.08, 0, 2, 0.205, 1.7)
      for (const a of [-1, 1]) {
        put('puff', 0x259d89, a * 1.42, 0.54, -0.6, 0.28, 0.62, 0.29, a * 0.32)
        put('puff', 0x97bf44, a * 1.67, 0.74, -0.45, 0.17, 0.92, 0.15, -a * 0.26)
      }
      put('puff', 0xf88e34, 0.04, 1.53, 0.08, 1.1, 0.89, 0.76)
      put('puff', coral, -0.15, 2.28, 0, 0.48, 0.29, 0.11, -0.18)
      for (const a of [-1, 1]) put('puff', coral, -1.13, 1.5 + a * 0.31, 0, 0.5, 0.275, 0.29, a * -0.57)
      put('puff', ivory, 0.58, 1.72, 0.665, 0.264, 0.292, 0.13)
      put('puff', 0x32325b, 0.61, 1.74, 0.788, 0.14, 0.165, 0.07)
      put('puff', coral, -0.18, 1.27, 0.768, 0.48, 0.25, 0.13, 0.36)
      for (const [x, y, r] of [
        [1.18, 2.17, 0.12],
        [1.49, 2.49, 0.17],
        [1.36, 2.91, 0.23],
      ])
        put('ring', ivory, x, y, 0, r, r, 1)
      break
    case 9:
      put('block', 0x64b6b8, 0, 1, 0, 1.46, 1, 0.78)
      for (const a of [-1, 1]) {
        put('block', 0xaccff0, a * 0.68, 0.77, 0.81, 0.49, 0.69, 0.07)
        put('block', ivory, a * 0.98, 0.79, 0.89, 0.045, 0.7, 0.04)
      }
      for (let j = -4; j <= 4; j++) {
        put('block', j % 2 ? ivory : coral, j * 0.36, 1.96, 0.48, 0.184, 0.11, 0.97, 0, 0, 0.31)
        put('puff', j % 2 ? ivory : coral, j * 0.36, 1.61, 1.39, 0.197, 0.192, 0.115)
      }
      put('post', bark, 0, 2.57, 0, 0.084, 0.35, 0.084)
      put('puff', 0xea9d42, 0, 2.97, 0, 0.87, 0.48, 0.26)
      for (let j = -1; j <= 1; j++) put('block', ivory, j * 0.32, 3, 0.24, 0.049, 0.22, 0.046, -0.44)
      break
    case 10:
      cottage(b, 0, 0, 1.25, 0xe07352, sea)
      put('block', bark, 0.74, 2.49, -0.33, 0.21, 0.62, 0.28)
      for (let j = 0; j < 3; j++)
        put('puff', ivory, 0.74 + j * 0.23, 3.13 + j * 0.275, -0.36, 0.21 + j * 0.064, 0.217, 0.208)
      for (let j = -4; j <= 4; j++)
        if (Math.abs(j) > 1) put('block', ivory, 0.39 * j, 0.23, 1.32, 0.129, 0.33, 0.079)
      break
    case 11:
      put('block', sun, -0.25, 1.13, 0, 1.31, 0.801, 0.758)
      for (const j of [-1, 0, 1])
        put('block', 0x4585a7, -0.25 + j * 0.82, 1.41, 0.75, 0.36, 0.356, 0.078)
      put('block', ivory, -0.24, 1.95, 0, 1.3, 0.107, 0.735)
      for (const j of [-1, 1]) {
        put('post', 0x30304c, -0.25 + j * 0.79, 0.484, 0.69, 0.362, 0.22, 0.36, 0, 0, 1.57)
        put('puff', ivory, -0.25 + j * 0.79, 0.484, 0.91, 0.164, 0.165, 0.07)
      }
      put('post', bark, 1.52, 1.34, -0.2, 0.076, 1.33, 0.071)
      put('block', 0x30304c, 1.52, 2.14, -0.19, 0.28, 0.78, 0.269)
      for (const j of [-1, 0, 1])
        put('puff', [0x55e6a5, sun, coral][j + 1], 1.52, 2.14 + j * 0.49, 0.086, 0.186, 0.19, 0.09)
      break
  }
}
// Keep the water in world coordinates. The moving reflections stop with
// the map clock, and the waves always meet the same shoreline after resize.
function seaSurface() {
  const clock = { value: 0 }
  const grid = { value: new T.Vector4() }
  const limits = { value: new T.Vector2() }
  const water = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.49 })
  water.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = clock
    shader.uniforms.isles = grid
    shader.uniforms.coastLimit = limits
    shader.vertexShader =
      'varying vec3 ocean;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ocean=(modelMatrix * vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'uniform vec2 coastLimit; uniform vec4 isles;uniform float seaTime; varying vec3 ocean;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        vec2 point=ocean.xz;
        vec2 p=point/isles.xy+isles.zw;
        vec2 coast=p-.5-clamp(floor(p),-coastLimit,coastLimit-vec2(1.,isles.w>.2 ? 0. : 1.));
        float t=seaTime*.57;
        vec2 q=point*vec2(1.1,2.71);
        float f=sin(q.x+sin(q.y*.47+t)+t)*sin(q.y+sin(q.x*.6-t)-t);
        float ripple=sin(3.17*q.y+t+1.15*f+sin(q.x*1.77-t));
        float foam=sin(q.x*2.24+f*4.+cos(q.y*1.73-t))*.47+sin(q.y*1.44+f*2.+t)*.53;
        float d=length(coast)+.009*f+.004*ripple;
        float beach=1.-smoothstep(.42,.62,d);
        float edge=1.-smoothstep(.61,1.,length(ocean.xz/vec2(isles.x*2.55,isles.y*3.99)));
        vec3 lagoon=mix(vec3(.014,.205,.494),vec3(.021,.456,.662),edge);
        lagoon=mix(lagoon,vec3(.145,.791,.68),beach*.88);
        lagoon*=.89+f*.115+ripple*.037;
        float lace=smoothstep(.83,.997,foam);
        float sun=max(0.,1.-abs(point.x+isles.x*.98)*.154);
        lagoon+=vec3(.47,.76,.62)*(.18*lace+.34*(1.-smoothstep(0.,.017,abs(d-.463))));
        lagoon+=vec3(.99,.91,.57)*smoothstep(1.31,1.61,ripple+.69*f)*(.15+sun);
        diffuseColor.rgb=lagoon;
      `,
      )
  }
  const plane = new T.Mesh(new T.PlaneGeometry(1, 1), water)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.625
  plane.receiveShadow = true
  return {
    plane,
    clock,
    grid,
    limits,
    dispose() {
      water.dispose()
      plane.geometry.dispose()
    },
  }
}

function bridge(b: Kit, x: number, z: number, length: number, across: boolean, s: number) {
  const at = (
    kind: Parameters<Kit['put']>[0],
    color: number,
    t: number,
    offset: number,
    y: number,
    a: number,
    h: number,
    r: number,
  ) => {
    b.put(
      kind,
      color,
      x + (across ? t * length : offset),
      y,
      z + (across ? offset : t * length),
      across ? a : r,
      h,
      across ? r : a,
    )
  }
  const depth = 0.392 * s
  for (let k = -4; k <= 4; k++) {
    const t = k * 0.045
    const height = 0.139 - 0.139 * (t / 0.19) ** 2
    at('block', k % 2 ? 0xe99d53 : 0xffc26f, t, 0, height, 0.021 * length, 0.086, depth)
    for (const sign of [-1, 1]) {
      if (k % 4 === 0) {
        at('post', 0x884331, t, depth * sign, height - 0.037, 0.077, 0.32, 0.077)
        at('puff', 0xffd782, t, depth * sign, height + 0.273, 0.087, 0.069, 0.087)
      }
      at('block', 0xb86735, t, depth * sign, height + 0.132, 0.024 * length, 0.031, 0.031)
    }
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
  const ocean = seaSurface()
  scene.add(main, wave, ocean.plane)
  const places = Array.from({ length: 12 }, (_, i) => {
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
    const H = small ? 33 : 16.5,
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
      dz = (H * (small ? 0.157 : 0.281)) / Math.sin(tilt)
    scale = Math.min(dx / 5.12, small ? 0.88 : 0.922)
    const z0 = small ? 0.54 : 0.64
    ocean.grid.value.set(dx, dz, 0, -z0 / dz + ((12 / n) % 2 === 1 ? 0.5 : 0))
    ocean.limits.value.set(n / 2, Math.floor(6 / n))
    ocean.plane.scale.set(W + 2, H / Math.sin(tilt) + 4, 1)
    const flowers = stream(851)
    for (let i = 0; i < 12; i++) {
      const x = ((i % n) - (n - 1) * 0.5) * dx,
        z = (Math.floor(i / n) - (12 / n - 1) * 0.5) * dz + z0
      const group = places[i].place
      group.position.set(x, 0.048, z - 0.21 * scale)
      group.scale.setScalar(scale)
      const r = dx * (0.364 + 0.029 * rng()),
        d = dz * (0.378 + 0.026 * rng())
      for (const [dy, bump, c] of [
        [-0.75, 0.68, 0x77ded5],
        [-0.638, 0.479, 0xffe2a4],
        [-0.505, 0.224, i === 7 ? 0xf19a49 : i === 8 ? 0x36adba : 0x479254],
        [
          -0.388,
          0.032,
          i === 8
            ? 0x59cdcf
            : i === 7
              ? 0xffd785
              : [
                  0x8acb62, 0xacd361, 0xf2c374, 0xa0cf6d, 0xb9b0e3, 0xf7cb7b, 0x99d6ad, 0xffcf9e,
                  0x96dbbd, 0x90ce80, 0xafd96b, 0xb2d691,
                ][i],
        ],
      ]) {
        put('puff', c, x, dy, z, r + bump, 0.442, d + bump)
      }
      if (i % n !== n - 1) bridge(ground, x + dx * 0.5, z + 0.26, dx, true, scale)
      if (i + n < 12) bridge(ground, x, z + dz * 0.5, dz, false, scale)
      // Small clusters break up the shoreline without crossing the nameplates.
      for (const a of [-1, 1]) {
        for (let j = 0; j < (lite ? 3 : 8); j++) {
          const theta = flowers() * 1.82 - 0.91
          const rr = (0.088 + 0.183 * flowers()) * scale
          const px = x + a * Math.cos(theta) * (r + 0.34),
            pz = z + Math.sin(theta) * (d + 0.29)
          put('bead', j % 3 === 1 ? 0xfed387 : 0xffecbb, px, -0.547, pz, rr * 1.35, rr, rr)
          if (!lite && j < 4) {
            const u = x + a * (0.59 + flowers() * 0.12) * r,
              v = z - (0.16 + 0.25 * flowers()) * d
            const size = scale * (0.23 + 0.18 * flowers())
            put(
              'crown',
              i === 8 ? 0x4ad9c3 : j % 2 ? 0x61aa51 : 0x94c64f,
              u,
              -0.068,
              v,
              size,
              size * 1.09,
              size,
            )
            bloom(ground, u + 0.092, v + 0.19, size * 1.66, [coral, 0xffdb57, ivory, 0xff7892][j], -0.04)
          }
        }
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
    const dt = Math.min(0.066, (t - last) * 0.001)
    last = t
    const clock = (ocean.clock.value += dt)
    wave.position.x = 0.23 * Math.sin(clock * 0.74)
    places.forEach(({ place }, k) => {
      const hot = k === hover.current
      const f = hot ? 1.09 : 1
      place.scale.setScalar(T.MathUtils.lerp(place.scale.x, f * scale, 0.15))
      const focus = (place.scale.x / scale - 1) / 0.09
      place.rotation.y = 0.247 * Math.sin(k * 1.72) + 0.094 * focus * Math.sin(clock * 2.9)
      place.rotation.z = k === 8 || k === 6 ? 0.047 * Math.sin(clock * 1.74 + k) : 0
      place.position.y =
        0.048 + focus * 0.097 + ([6, 8].includes(k) ? 0.051 * (1 + Math.sin(clock * 2.1 + k)) : 0)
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
    ocean.dispose()
    factory.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
