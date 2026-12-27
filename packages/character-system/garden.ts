import { softboxes } from './surfaces'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function stream(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function studio(high: boolean, light = false) {
  // A folded leaf with a raised midrib and a tapered point. Reuse the topology
  // across garden foliage, seagrass, flowers and decorative fabric.
  const leaf = new T.SphereGeometry(1, light ? 8 : 14, light ? 6 : 10)
  const crown = new T.SphereGeometry(1, light ? 10 : 20, light ? 7 : 15)
  for (const shape of [leaf, crown]) {
    const pos = shape.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      if (shape === leaf) {
        const width = (1.03 - 0.24 * y) * Math.sqrt(Math.max(0.1, 1 - y * y))
        const curl = -1.38 * y * y + 0.41 * Math.abs(x) + 0.23 * Math.sin(3 * y) + 0.31
        pos.setXYZ(i, x * width, y, z * 0.39 + curl)
      } else {
        const noise =
          1 + 0.056 * Math.sin(9 * x + 4 * z) * Math.cos(8 * y + 4 * x) + 0.04 * Math.sin(11 * z - 4 * x)
        pos.setXYZ(i, x * noise * (1 - 0.13 * y), y * noise, z * noise)
      }
    }
    shape.computeVertexNormals()
  }
  const sail = new T.SphereGeometry(1, 10, 8)
  const cloth = sail.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const y = cloth.getY(i),
      u = (1 - y) * 0.5
    const x = Math.cos(sail.attributes.uv.getX(i) * 2 * Math.PI)
    cloth.setXYZ(i, (0.5 + 0.5 * x) * u - 0.5, y, cloth.getZ(i) * 0.24 + u * (1 - u))
  }
  sail.computeVertexNormals()
  const geo = {
    leaf,
    crown,
    sail,
    puff: new T.SphereGeometry(1, light ? 8 : high ? 18 : 12, light ? 6 : high ? 12 : 9),
    bead: new T.IcosahedronGeometry(1, 1),
    block: new RoundedBoxGeometry(2, 2, 2, 1, 0.18),
    post: new T.CylinderGeometry(0.86, 1, 2, light ? 8 : 14),
    peak: new T.ConeGeometry(1, 2, 12),
    ring: new T.TorusGeometry(1, 0.066, 7, 36),
  }
  // Small dimples in the painted clay. Share one tiled height field per set.
  const glaze =
    high && !light ? new T.DataTexture(new Uint8Array(64 * 64), 64, 64, T.RedFormat) : undefined
  if (glaze) {
    const random = stream(3182)
    for (let i = 0; i < 64 * 64; i++) glaze.image.data![i] = Math.floor(112 + random() * 32)
    glaze.wrapS = glaze.wrapT = T.RepeatWrapping
    glaze.magFilter = T.LinearFilter
    glaze.minFilter = T.LinearMipmapLinearFilter
    glaze.generateMipmaps = true
    glaze.repeat.set(4, 4)
    glaze.needsUpdate = true
  }
  const chalk = new T.MeshStandardMaterial({
    roughness: light ? 0.85 : 0.69,
    vertexColors: true,
    bumpMap: glaze ?? null,
    bumpScale: 0.018,
  })
  for (const [name, g] of Object.entries(geo)) {
    const pos = g.attributes.position
    const col = []
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i),
        x = pos.getX(i)
      const k =
        name === 'puff' || name === 'bead' || name === 'crown' || name === 'leaf'
          ? 0.78 + 0.22 * y - 0.036 * x
          : 0.895 + 0.105 * y
      const vein = name === 'leaf' ? Math.pow(Math.max(0, 1 - Math.abs(x)), 17) * 0.28 : 0
      col.push(k + vein, k + vein, 0.95 * k + 0.05 + 0.84 * vein)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.48, '#ffffffab')
  grad.addColorStop(1, '#ffffff00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 96, 96)
  const atlas = new T.CanvasTexture(canvas)
  const shade = new T.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    color: 0x372646,
  })
  const quad = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
  function batch(parent: T.Object3D) {
    const groups = new Map<T.BufferGeometry, { m: T.Matrix4; c: number }[]>()
    const parts: T.InstancedMesh[] = []
    function put(
      kind: keyof typeof geo | 'shadow',
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rz = 0,
      ry = 0,
      rx = 0,
    ) {
      const g = kind === 'shadow' ? quad : geo[kind]
      const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d))
      if (!groups.has(g)) groups.set(g, [])
      groups.get(g)!.push({ m, c })
    }
    function shadow(x: number, z: number, w: number, d: number, y = 0.028) {
      put('shadow', 0xffffff, x, y, z, w, 1, d)
    }
    function finish() {
      for (const [g, items] of groups) {
        const mesh = new T.InstancedMesh(g, g === quad ? shade : chalk, items.length)
        items.forEach(({ m, c }, i) => {
          mesh.setMatrixAt(i, m)
          mesh.setColorAt(i, new T.Color(c))
        })
        mesh.receiveShadow = mesh.castShadow = g !== quad
        parent.add(mesh)
        parts.push(mesh)
      }
      groups.clear()
      return () =>
        parts.forEach((p) => {
          parent.remove(p)
          p.dispose()
        })
    }
    return { put, shadow, finish }
  }
  function dispose() {
    Object.values(geo).forEach((g) => g.dispose())
    chalk.dispose()
    glaze?.dispose()
    shade.dispose()
    atlas.dispose()
    quad.dispose()
  }
  return { batch, dispose }
}
export type Kit = ReturnType<ReturnType<typeof studio>['batch']>
export function lightRig(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  high: boolean,
  width = 25,
  reflections = true,
) {
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.04
  const sky = new T.HemisphereLight(0xc4dfff, 0xffcaac, 1.62)
  const key = new T.DirectionalLight(0xfff1dc, 2.61)
  key.position.set(-16, 22, 14)
  const bounce = new T.DirectionalLight(0xffdfae, 2.54)
  bounce.position.set(6, 5, -9)
  if (high) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    key.castShadow = true
    key.shadow.mapSize.setScalar(width < 6 ? 1024 : 1536)
    const c = key.shadow.camera
    Object.assign(c, { left: -width, right: width, top: width, bottom: -width, far: 80 })
    c.updateProjectionMatrix()
    key.shadow.normalBias = 0.025
    key.shadow.bias = -0.00035
    key.shadow.radius = width < 6 ? 5 : 3
  }
  scene.add(sky, key, bounce)
  const studioLight =
    reflections && high && renderer.extensions.has('EXT_color_buffer_float')
      ? softboxes(scene)
      : undefined
  if (studioLight) sky.intensity = 1.28
  return () => {
    key.shadow.dispose()
    studioLight?.()
  }
}
export function cottage(
  b: Kit,
  x: number,
  z: number,
  s: number,
  c: number,
  roof: number,
  barn = false,
  y = 0,
) {
  const { put, shadow } = b
  const cream = 0xfff1cc,
    wood = 0x8c5038
  function block(
    color: number,
    u: number,
    v: number,
    w: number,
    h: number,
    d: number,
    t = 0,
    angle = 0,
  ) {
    put('block', color, x + u * s, y + v * s, z + t * s, w * s, h * s, d * s, angle)
  }
  shadow(x, z, 2.35 * s, 2.1 * s, y + 0.04)
  block(c, 0, 0.75, 1, 0.75, 0.86)
  for (let k = -4; k <= 4; k++)
    block(k % 2 ? c : barn ? 0xc04229 : 0xffd389, k * 0.217, 0.752, 0.097, 0.725, 0.024, 0.858)
  for (let k = 0; k < 4; k++) block(cream, -0.64 + k * 0.415, 0.102, 0.19, 0.065, 0.055, 0.888)
  for (const side of [-1, 1]) {
    block(cream, 0.92 * side, 0.76, 0.057, 0.75, 0.048, 0.865)
    block(roof, 0.566 * side, 1.82, 0.735, 0.105, 1.04, 0, -side * 0.62)
    block(cream, 0.566 * side, 1.79, 0.735, 0.056, 0.04, 1.04, -side * 0.62)
  }
  // close the gable with stacked clapboards
  for (let i = 0; i < 8; i++) block(c, 0, 1.49 + i * 0.086, 1 - i * 0.118, 0.061, 0.84)
  block(roof, 0, 2.228, 0.113, 0.086, 1.075)
  if (barn) {
    block(cream, 0, 0.62, 0.63, 0.62, 0.064, 0.886)
    block(0xa73f29, 0, 0.6, 0.54, 0.55, 0.045, 0.958)
    for (const sign of [-1, 1]) block(cream, 0, 0.61, 0.043, 0.745, 0.037, 1.015, sign * 0.77)
    block(cream, 0, 0.61, 0.035, 0.56, 0.038, 1.021)
  } else {
    block(cream, -0.39, 0.58, 0.38, 0.58, 0.071, 0.86)
    block(wood, -0.39, 0.55, 0.318, 0.55, 0.077, 0.926)
    put('bead', 0xffc33c, x - 0.213 * s, y + 0.55 * s, z + 1.02 * s, 0.049 * s, 0.049 * s, 0.048 * s)
    block(wood, -0.39, 0.062, 0.42, 0.065, 0.128, 1.048)
    block(cream, 0.429, 0.858, 0.317, 0.37, 0.068, 0.87)
    block(0x418699, 0.429, 0.858, 0.247, 0.3, 0.05, 0.95)
    block(cream, 0.429, 0.858, 0.027, 0.31, 0.028, 1)
    block(cream, 0.429, 0.858, 0.245, 0.027, 0.028, 1)
    block(wood, 0.42, 0.47, 0.37, 0.054, 0.16, 1)
    for (let i = 0; i < 4; i++)
      put(
        'bead',
        i % 2 ? 0xff6a58 : 0xffc737,
        x + (0.22 + 0.138 * i) * s,
        y + 0.57 * s,
        z + 1.028 * s,
        0.09 * s,
        0.087 * s,
        0.09 * s,
      )
    block(0xba6246, 0.64, 1.99, 0.12, 0.33, 0.16, -0.28)
    block(cream, 0.64, 2.33, 0.17, 0.07, 0.195, -0.28)
  }
  put('post', cream, x, y + 1.716 * s, z + 0.877 * s, 0.224 * s, 0.05 * s, 0.224 * s, 0, 0, Math.PI / 2)
  put(
    'post',
    0x2a657e,
    x,
    y + 1.716 * s,
    z + 0.946 * s,
    0.151 * s,
    0.045 * s,
    0.151 * s,
    0,
    0,
    Math.PI / 2,
  )
  for (const a of [0, Math.PI * 0.5]) block(cream, 0, 1.716, 0.02, 0.149, 0.023, 0.994, a)
}
export function sapling(b: Kit, x: number, z: number, s: number, seed: number, y = 0, pine = false) {
  const rng = stream(seed),
    { put, shadow } = b
  shadow(x, z, s * 1.45, s * 1.04, y + 0.045)
  put('post', 0x9e6943, x, y + 0.88 * s, z, 0.14 * s, 0.91 * s, 0.14 * s)
  if (pine) {
    for (let i = 0; i < 3; i++)
      put(
        'peak',
        [0x278068, 0x31926e, 0x58ad6a][i],
        x,
        y + (1.21 + i * 0.52) * s,
        z,
        (0.8 - i * 0.12) * s,
        0.74 * s,
        (0.8 - i * 0.12) * s,
      )
  } else {
    for (let i = -1; i <= 1; i++) {
      const a = (0.69 + rng() * 0.2) * s
      put(
        'crown',
        [0x87c53e, 0x56ac42, 0xa1ce43, 0x4aa660][Math.floor(rng() * 4)],
        x + i * 0.43 * s,
        y + (i === 0 ? 2.08 : 1.66) * s,
        z + (i === 0 ? -0.2 : 0.18) * s,
        a * 0.82,
        a,
        a * 0.79,
        i * 0.36,
      )
    }
  }
}
export function bloom(b: Kit, x: number, z: number, s: number, color: number, y = 0) {
  const { put } = b
  put('post', 0x507d34, x, y + 0.19 * s, z, 0.021 * s, 0.22 * s, 0.021 * s)
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 0.4
    put(
      'leaf',
      color,
      x + 0.088 * Math.sin(a) * s,
      y + (0.44 + 0.084 * Math.cos(a)) * s,
      z,
      0.068 * s,
      0.096 * s,
      0.046 * s,
      -a,
    )
  }
  put('bead', 0xffab12, x, y + 0.44 * s, z + 0.048 * s, 0.069 * s, 0.068 * s, 0.048 * s)
}
