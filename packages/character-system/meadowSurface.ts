import * as T from 'three'
import { stream } from './garden'

// A seamless colour tile. The samples stay in world units across
// camera changes. Mipmaps prevent small clumps from shimmering at a distance.
let grains: Uint8Array | undefined
const side = 256
function topsoil() {
  if (grains) return grains
  const random = stream(96004)
  const field = new Float32Array(side * side)
  for (let n = 4; n <= side; n *= 2) {
    const noise = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const sample = (x: number, y: number) => noise[(y % n) * n + (x % n)]
    const m = n / side,
      k = n === side ? 86 : n === 4 ? 50 : 31
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const i = Math.floor(x * m),
          j = Math.floor(y * m)
        const a = x * m - i,
          b = y * m - j
        field[y * side + x] +=
          k *
          ((sample(i, j) * (1 - a) + sample(i + 1, j) * a) * (1 - b) +
            (sample(i, j + 1) * (1 - a) + sample(i + 1, j + 1) * a) * b)
      }
  }
  const data = new Uint8Array(field.length * 4)
  for (let i = 0; i < field.length; i++) {
    const c = Math.min(255, Math.max(104, 207 + field[i]))
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = c
    data[i * 4 + 3] = 255
  }
  return (grains = data)
}

function soil() {
  const texture = new T.DataTexture(topsoil(), side, side)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function road(width: number, z: number) {
  const t = (z + 8) / 37
  const center = Math.max(0, 1 - t * 1.7) * Math.sin(z * 0.33) * Math.min(width * 0.22, 4)
  const radius =
    (0.83 + t * 4.35 + 0.124 * Math.sin(z * 1.875) + 0.061 * Math.sin(z * 4.5)) * Math.min(1, width / 13)
  return { center, radius }
}

// Seeded groups of tiny blades share one draw call, with a clear space
// under the paws and tyres. The ground texture continues between groups.
function blades(width: number) {
  const positions = [],
    colors = []
  const random = stream(715633)
  const tone = new T.Color()
  const count = Math.max(1700, Math.round(114 * width))
  for (let i = 0; i < count; i++) {
    const z = -4 + random() * 27
    const { center, radius } = road(width, z)
    const x =
      i % 4 === 0
        ? center + (i % 8 === 0 ? 1 : -1) * (radius + random() * 0.32)
        : (random() - 0.5) * width
    if (Math.abs(x - center) < radius - 0.03 || Math.abs(x) > width * 0.51) continue
    if (z > 13 && z < 20 && Math.abs(x) < 0.43 * width && Math.abs(x) > 0.14 * width) continue
    const h = (0.035 + random() * 0.094) * (z < 4 ? 0.65 : 1),
      w = 0.163 * h
    tone.setHex([0x7bc646, 0xb9dd64, 0x81c143, 0xaada61, 0x67b646][i % 5])
    for (let j = -1; j <= 1; j++) {
      const x0 = x + j * w
      const lean = (j * 0.61 + random() * 0.31) * h
      const left = x0 - w,
        right = x0 + w,
        middle = x0 + lean * 0.24
      const apex = h * (1.17 - 0.26 * Math.abs(j))
      // Leaf blades bend outward from a dark crease at the base.
      positions.push(
        left,
        0.002,
        z,
        right,
        0.002,
        z,
        middle + 0.76 * w,
        0.61 * apex,
        z + 0.014,
        middle + 0.76 * w,
        0.61 * apex,
        z + 0.014,
        middle - 0.76 * w,
        0.61 * apex,
        z + 0.014,
        left,
        0.002,
        z,
        middle - 0.76 * w,
        0.61 * apex,
        z + 0.014,
        middle + 0.76 * w,
        0.61 * apex,
        z + 0.014,
        x0 + lean,
        apex,
        z + 0.037,
      )
      for (const f of [0.54, 0.61, 1.06, 1.06, 0.88, 0.54, 0.88, 1.06, 1.33])
        colors.push(tone.r * f, tone.g * f, tone.b * f)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }))
}

export function lawn(scene: T.Scene, width: number, lite: boolean) {
  const map = lite ? null : soil()
  const plane = new T.PlaneGeometry(Math.max(48, width * 1.7), 39, 32, 24).rotateX(-Math.PI / 2)
  const colors: number[] = []
  const meadow = (x: number, z: number) => {
    const c = new T.Color(0xc9e472).lerp(new T.Color(0x51b556), Math.min(1, (z + 10) / 34))
    c.multiplyScalar(0.94 + 0.058 * Math.sin(z * 0.67 + x * 0.32) + 0.05 * Math.sin(z * 1.4 + x * 0.4))
    const distance = Math.abs(x) / Math.max(1, width)
    const shade = T.MathUtils.smoothstep(distance, 0.26, 0.54)
    const canopy = Math.max(
      0,
      Math.sin(x * 1.07 + Math.cos(z * 0.88)) * 0.4 + Math.cos(z * 0.63 + x * 0.17) * 0.47 + 0.32,
    )
    c.lerp(new T.Color(0x2a965d), Math.min(0.43, (0.19 + 0.24 * canopy) * shade))
    c.multiplyScalar(1 - 0.19 * canopy * shade)
    return c
  }
  for (let i = 0; i < plane.attributes.position.count; i++) {
    const p = plane.attributes.position,
      x = p.getX(i),
      z = p.getZ(i) + 10
    const c = meadow(x, z)
    plane.attributes.uv.setXY(i, x * 0.19, z * 0.19)
    colors.push(c.r, c.g, c.b)
  }
  plane.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const grass = new T.Mesh(
    plane,
    new T.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.97 }),
  )
  // Reuse the seeded height texture for tiny, mip-filtered roughness variation.
  if (map) {
    grass.material.bumpMap = map
    grass.material.bumpScale = 0.086
  }
  grass.position.z = 10
  grass.receiveShadow = true
  const sand = new T.PlaneGeometry(1, 1, 24, 150).rotateX(-Math.PI / 2)
  const p = sand.attributes.position
  const tracks: number[] = []
  const random = stream(92)
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) * 37 + 10
    const u = p.getX(i) * 2
    const { center, radius } = road(width, z)
    const x = center + u * radius
    const edge = T.MathUtils.smoothstep(Math.abs(u), 0.895, 1)
    // Muted ruts blend into the grass verge.
    const groove = Math.exp(-Math.pow((Math.abs(u) - 0.6) * 7.5, 2))
    const clay = new T.Color(0xffc482).lerp(meadow(x, z), edge * 0.86)
    clay.multiplyScalar(1 - 0.115 * groove - 0.074 * edge + 0.065 * (random() - 0.5))
    tracks.push(clay.r, clay.g, clay.b)
    sand.attributes.uv.setXY(i, x * 0.242, z * 0.242)
    p.setXYZ(i, x, 0.014, z)
  }
  sand.setAttribute('color', new T.Float32BufferAttribute(tracks, 3))
  const path = new T.Mesh(sand, new T.MeshStandardMaterial({ vertexColors: true, map, roughness: 1 }))
  if (map) {
    path.material.bumpMap = map
    path.material.bumpScale = 0.048
    path.material.roughness = 0.891
  }
  path.receiveShadow = true
  const parts = [grass, path, ...(lite ? [] : [blades(width)])]
  scene.add(...parts)
  return () => {
    scene.remove(...parts)
    for (const o of parts) {
      o.geometry.dispose()
      o.material.dispose()
    }
    map?.dispose()
  }
}
