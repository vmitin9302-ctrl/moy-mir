import { lawn } from './meadowSurface'
import { wax } from './surfaces'
import * as T from 'three'
import { stream, studio, cottage, sapling, bloom, type Kit } from './garden'
import type { Item } from '../lesson-engine/engine'
export const slope = 0.232
const tilt = Math.asin(slope)
const peach = 0xffaf41,
  willow = 0x91bd37,
  walnut = 0x955130,
  cream = 0xffefc9
type Factory = ReturnType<typeof studio>
function fence(b: Kit, x: number, z: number, n: number) {
  for (let i = 0; i <= n; i++) {
    const X = x + i * 1.35
    b.put('block', cream, X, 0.49, z, 0.099, 0.5, 0.095)
    b.put('post', 0xae7351, X, 0.65, z + 0.115, 0.032, 0.025, 0.032, 0, 0, Math.PI / 2)
    b.shadow(X, z, 0.42, 0.32)
    if (i < n)
      for (const h of [0.34, 0.68]) b.put('block', 0xffdda1, X + 0.67, h, z - 0.03, 0.69, 0.075, 0.049)
  }
}
function crate(b: Kit, x: number, z: number, s: number) {
  b.shadow(x, z, s * 1.45, s)
  for (let i = 0; i < 3; i++) {
    b.put(
      'block',
      i === 1 ? 0xba7436 : 0xd38e4f,
      x,
      (0.15 + i * 0.29) * s,
      z,
      0.89 * s,
      0.126 * s,
      0.6 * s,
    )
  }
  for (const a of [-1, 1]) {
    b.put('block', 0xffb963, x + a * 0.72 * s, 0.46 * s, z + 0.61 * s, 0.084 * s, 0.46 * s, 0.05 * s)
    b.put('bead', walnut, x + a * 0.72 * s, 0.72 * s, z + 0.665 * s, 0.036 * s, 0.036 * s, 0.02 * s)
  }
  for (let i = 0; i < 6; i++)
    b.put(
      'puff',
      i % 3 ? peach : 0xc62d23,
      x + ((i % 3) - 1) * 0.52 * s,
      (i < 3 ? 0.89 : 1.04) * s,
      z + (i < 3 ? 0.24 : -0.26) * s,
      0.26 * s,
      0.255 * s,
      0.26 * s,
    )
}
// Animate instances about their own lower endpoints. Compose from their
// rest pose every frame so the root doesn't wander during a long lesson.
export function foliage(group: T.Group, grass = false) {
  const twist = new T.Matrix4(),
    around = new T.Matrix4(),
    restore = new T.Matrix4()
  const batches = group.children
    .filter((m): m is T.InstancedMesh => m instanceof T.InstancedMesh)
    .map((mesh) => {
      const sprigs = []
      for (let i = 0; i < mesh.count; i++) {
        const rest = new T.Matrix4()
        mesh.getMatrixAt(i, rest)
        const a = rest.elements
        // Leave the trunk, roots and flat contact shadows stationary.
        if (!grass && a[13] < 1.5) continue
        const x = a[12] - a[4],
          y = a[13] - a[5]
        const radius = Math.hypot(a[4], a[5], a[6])
        const gain = grass ? 0.127 : radius < 0.32 ? 0.138 : radius < 0.62 ? 0.042 : 0.013
        sprigs.push({ rest, x, y, gain, i, phase: a[12] * 0.57 + a[14] * 0.29 + i * 0.04 })
      }
      if (sprigs.length) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      return { mesh, sprigs }
    })
    .filter((batch) => batch.sprigs.length)
  let calm = true
  return (t: number, strength: number) => {
    if (strength === 0 && calm) return
    calm = strength === 0
    for (const { mesh, sprigs } of batches) {
      for (const { rest, x, y, gain, i, phase } of sprigs) {
        const angle = gain * strength * (Math.sin(t * 1.52 + phase) + 0.19 * Math.sin(t * 2.95 - phase))
        twist.makeRotationZ(angle)
        around
          .makeTranslation(x, y, 0)
          .multiply(twist)
          .multiply(restore.makeTranslation(-x, -y, 0))
          .multiply(rest)
        mesh.setMatrixAt(i, around)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
export function pasture(scene: T.Scene, factory: Factory, width: number, lite: boolean) {
  const rng = stream(4192),
    b = factory.batch(scene),
    { put } = b
  const clean = [lawn(scene, width, lite)]
  const size = Math.min(1, width / 14)
  for (let j = 0; j < 2; j++) {
    for (let i = -7; i <= 7; i++) {
      const dist = j === 0
      put(
        'puff',
        dist ? 0x56acbd : i % 2 === 0 ? 0x65ad57 : 0x82bb49,
        i * 3.83,
        -0.77 - rng() * 0.5,
        dist ? -10 : -8,
        3.2 + rng() * 3,
        1.1 + rng() * 1.15,
        3.18,
      )
    }
  }
  for (let i = 0; i < 36; i++)
    sapling(b, (rng() - 0.5) * width * 1.3, -6 + rng() * 1.3, 0.32 + rng() * 0.45, i + 300, 0, true)
  cottage(b, width * 0.336, -1.15, 1.19 * size, 0xd24a30, 0x34617a, true)
  cottage(b, -width * 0.319, -1.72, 1.07 * size, 0xffdf9f, 0xe85a32)
  for (let i = 0; i < 11; i++) {
    const side = i % 2 ? 1 : -1
    const u = i < 4 ? 0.185 + rng() * 0.04 : 0.46 + 0.125 * rng()
    const s = (i < 4 ? 0.62 : 1.3) * Math.min(1, width / 12)
    sapling(b, width * side * u, -2.2 + i * 0.47, s, i * 1203 + 1)
  }
  for (const x of [-width * 0.64, width * 0.155]) fence(b, x, 4.28, Math.ceil((width * 0.425) / 1.35))
  for (let i = 0; i < (lite ? 20 : 68); i++) {
    const x = (rng() - 0.5) * width * 1.17,
      z = 1 + rng() * 8
    if (Math.abs(x) < width * 0.145) continue
    const s = 0.12 + rng() * 0.4
    put('puff', i % 2 ? 0x8fc83d : 0x3e9b51, x, 0.06, z, s * 1.16, s * 0.65, s)
  }
  for (let i = 0; i < (lite ? 44 : 216); i++) {
    const x = (rng() - 0.5) * width,
      z = 5 + rng() * 18
    if (Math.abs(x) < 1.1 + (z + 8) * 0.12 || (z > 16 && Math.abs(x) < width * 0.43)) continue
    const s = 0.5 + rng() * 0.75
    if (i % 6 === 0) bloom(b, x, z, s, [0xffe567, 0xfffbe4, 0xff7863][(i % 5) % 3])
    for (let j = -1; j <= 1; j++)
      put(
        'bead',
        i % 2 ? 0x7dab2e : 0xbdda38,
        x + j * 0.072,
        0.1 * s,
        z,
        0.041 * s,
        0.163 * s,
        0.062 * s,
        -j * 0.55,
      )
  }
  for (let i = 0; i < 48; i++) {
    const z = 6 + rng() * 16
    put(
      'bead',
      i % 3 ? 0xe09e5b : 0xffcc86,
      (i % 2 ? 1 : -1) * (0.6 + (z + 8) * 0.115 - rng() * 0.83) * Math.min(1, width / 13),
      0.027,
      z,
      0.053 + rng() * 0.2,
      0.018,
      0.144,
    )
  }
  crate(b, -width * 0.42, 9, 0.92 * size)
  crate(b, width * 0.41, 8, 0.76 * size)
  const cloud = new T.Group()
  scene.add(cloud)
  const cb = factory.batch(cloud)
  for (const x of [-0.42, -0.224, 0.21, 0.433]) {
    const y = 2.76 + rng() * 1.1
    for (let j = -2; j <= 2; j++)
      cb.put(
        'puff',
        0xffffff,
        x * width + j * 0.48 * size,
        y - 0.064 * j * j + 0.18,
        -3,
        0.72 * size,
        (0.55 - 0.13 * Math.abs(j)) * size,
        0.52 * size,
      )
  }
  clean.push(cb.finish(), b.finish())
  const breeze = new T.Group()
  scene.add(breeze)
  const leaves = factory.batch(breeze)
  for (let i = 0; i < 58; i++) {
    const x = width * (i % 2 === 0 ? 1 : -1) * (0.445 + rng() * 0.107),
      z = 6 + rng() * 16
    if (width < 11 && z > 13) continue
    leaves.put('puff', i % 3 ? 0x97d14a : 0x629b37, x, 0.36, z, 0.112, 0.51, 0.159, (rng() - 0.5) * 1.45)
  }
  clean.push(leaves.finish())
  const sway = foliage(breeze, true)
  return {
    wind(t: number, strength: number) {
      cloud.position.x = Math.sin(t * 0.17) * 0.5
      sway(t, strength)
    },
    dispose() {
      clean.forEach((f) => f())
      scene.remove(breeze, cloud)
    },
  }
}
export function appleTree(b: Kit, span: number, scale: number) {
  const { put, shadow } = b,
    rng = stream(3682)
  const z = 5.2
  // Central bough, with a fan of smaller forks behind the picking plane.
  shadow(0, z, span * 1.6, 2.8)
  put('post', walnut, 0, 1.38, z, 0.34, 1.47, 0.31, -0.055)
  for (const a of [-1, 1]) {
    put(
      'post',
      walnut,
      a * span * 0.48,
      1.69,
      z,
      0.145,
      Math.hypot(0.94, span * 0.52),
      0.17,
      -a * Math.atan(span * 0.55),
    )
    put('post', 0xb87139, a * span * 0.79, 2.76, z, 0.083, 0.59, 0.093, a * 0.21)
  }
  for (let i = 0; i < 26; i++) {
    const u = (i / 25 - 0.5) * 2.45,
      y = 3.04 - 0.4 * u * u + rng() * 0.39
    const r = 0.74 + rng() * 0.57
    put(
      'puff',
      [0x3ba455, 0x71b937, 0x4a9d33, 0xa6cd32][i % 4],
      u * span,
      y,
      4.66 + rng() * 0.71,
      r * Math.min(1, span * 0.65),
      r * 0.91,
      r * 0.88,
    )
  }
  for (let i = 0; i < 54; i++) {
    const x = (rng() - 0.5) * 2.45 * span
    put(
      'puff',
      i % 3 ? 0x86ce39 : 0xbcd843,
      x,
      3.32 - 0.051 * x * x + rng() * 0.83,
      6.07 + 0.067 * Math.sin(x * 3),
      0.081 + rng() * 0.049,
      0.174 + rng() * 0.097,
      0.075,
      rng() * 3.14,
    )
  }
  for (let i = -1; i <= 1; i++) {
    // Join each fruit stem to the canopy in 3D, including the smaller
    // apples on a narrow screen. Rotation order in the studio is YXZ.
    const angle = i * 0.08
    const x = (0.092 * Math.cos(angle) - 0.85 * Math.sin(angle)) * scale
    const y = 1.67 + (0.092 * Math.sin(angle) + 0.85 * Math.cos(angle)) * scale
    const dy = 3.28 - y
    const dz = -0.71
    put(
      'post',
      0x844329,
      i * span + x / 2,
      y + dy / 2,
      7 + dz / 2,
      0.043,
      Math.hypot(x, dy, dz) * 0.5,
      0.045,
      Math.atan2(x, dy),
      0,
      Math.atan2(dz, Math.hypot(x, dy)),
    )
    for (let j = 0; j < 6; j++)
      put(
        'puff',
        j % 3 === 0 ? 0x60a926 : 0x319343,
        i * span + (rng() - 0.5) * 0.91,
        3.15 + rng() * 0.29,
        6.6,
        0.15,
        0.27,
        0.1,
        rng() * 3.14,
      )
  }
}
export function basket(b: Kit) {
  const { put } = b
  put('post', 0xad5c24, 0, 0.4, 0, 1.08, 0.42, 0.83)
  for (let i = 0; i < 6; i++)
    put(
      'ring',
      i % 2 ? 0xd8873e : 0xffb14e,
      0,
      0.103 + i * 0.134,
      0,
      0.93 + 0.048 * i,
      0.68 + 0.031 * i,
      1.1,
      0,
      0,
      Math.PI / 2,
    )
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8
    put(
      'post',
      0xe99e4b,
      Math.sin(a) * 1.08,
      0.386,
      Math.cos(a) * 0.789,
      0.045,
      0.331,
      0.041,
      -Math.sin(a) * 0.24,
      0,
      Math.cos(a) * 0.19,
    )
  }
  put('ring', 0x9d542a, 0, 0.65, -0.24, 1.07, 1, 1.26)
  put('ring', 0xf6b343, 0, 0.65, -0.164, 1.07, 1, 1.05)
  put('post', 0x713823, 0, 0.82, 0, 1.12, 0.032, 0.81)
  put('ring', 0xffbc5a, 0, 0.86, 0, 1.162, 0.906, 1.3, 0, 0, Math.PI / 2)
  b.shadow(0, 0, 1.76, 1.47)
}
export function fruit(factory: Factory, item: Item, lite = false) {
  const g = new T.Group(),
    b = factory.batch(g),
    { put } = b
  const carrot = item === 'carrot'
  const profile =
    item === 'cucumber'
      ? [
          [0.001, -0.84],
          [0.22, -0.77],
          [0.34, -0.42],
          [0.29, 0.41],
          [0.24, 0.68],
          [0.01, 0.76],
        ]
      : carrot
        ? [
            [0.001, -0.9],
            [0.09, -0.836],
            [0.4, 0.262],
            [0.395, 0.48],
            [0.29, 0.57],
            [0.01, 0.61],
          ]
        : item === 'pear'
          ? [
              [0.001, -0.58],
              [0.28, -0.64],
              [0.56, -0.48],
              [0.63, -0.22],
              [0.53, 0.04],
              [0.29, 0.38],
              [0.23, 0.61],
              [0.01, 0.67],
            ]
          : [
              [0.001, -0.48],
              [0.29, -0.56],
              [0.49, -0.47],
              [0.686, -0.02],
              [0.695, 0.256],
              [0.588, 0.502],
              [0.356, 0.6],
              [0.13, 0.542],
              [0.001, 0.41],
            ]
  const shape = new T.LatheGeometry(
    new T.SplineCurve(profile.map(([x, y]) => new T.Vector2(x, y))).getPoints(27),
    36,
  )
  const pos = shape.attributes.position
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      lobe = Math.cos(5 * Math.atan2(x, z))
    pos.setXYZ(i, x * (1 + 0.023 * lobe), y * (1 + 0.041 * lobe), z * (1 + 0.023 * lobe))
    const color = new T.Color(
      {
        red: 0xc40920,
        gold: 0xff8605,
        green: 0x69b600,
        pear: 0xfab407,
        carrot: 0xed5909,
        cucumber: 0x439942,
      }[item],
    )
    const tint = {
      red: 0xff4238,
      gold: 0xffeb29,
      green: 0xcbf331,
      pear: 0xffeb46,
      carrot: 0xffa214,
      cucumber: 0x9be94f,
    }[item]
    color.lerp(new T.Color(tint), Math.max(0, y + 0.18))
    colors.push(color.r, color.g, color.b)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const normals = shape.attributes.normal
  for (let i = 0; i < 28; i++) {
    const j = i + 36 * 28
    const v = new T.Vector3()
      .fromBufferAttribute(normals, i)
      .add(new T.Vector3().fromBufferAttribute(normals, j))
      .normalize()
    for (const k of [i, j]) normals.setXYZ(k, v.x, v.y, v.z)
  }
  const mat = new T.MeshStandardMaterial({ roughness: 0.27, vertexColors: true })
  if (!lite) wax(mat)
  const body = new T.Mesh(shape, mat)
  body.castShadow = true
  body.receiveShadow = true
  g.add(body)
  if (item === 'cucumber') {
    for (let i = 0; i < 12; i++)
      put(
        'bead',
        0xa1c947,
        ((i % 3) - 1) * 0.131,
        i * 0.091 - 0.51,
        0.306 - 0.009 * (i % 3),
        0.024,
        0.035,
        0.027,
      )
    g.rotation.z = 0.51
  } else if (carrot) {
    for (let i = -1; i <= 1; i++)
      put('puff', 0x58b135, i * 0.145, 0.79, 0, 0.106, 0.29, 0.085, -i * 0.47)
    g.rotation.z = -0.42
  } else {
    put('post', 0x73371c, 0.049, 0.686, 0, 0.045, 0.246, 0.05, -0.23)
    put('puff', 0x388c23, 0.305, 0.802, 0.059, 0.29, 0.113, 0.104, 0.47)
    put('puff', 0x9cce3e, 0.274, 0.814, 0.141, 0.218, 0.018, 0.012, 0.48)
  }
  if (lite)
    put('puff', 0xfff9ee, -0.344, 0.328, carrot ? 0.2 : 0.535, 0.076, 0.132, 0.021, -0.54, -0.54, -0.33)
  const release = b.finish()
  return {
    g,
    dispose() {
      release()
      g.removeFromParent()
      mat.dispose()
      shape.dispose()
    },
  }
}
export { tilt }
