import * as T from 'three'
import type { GuideId } from '../../packages/character-system/guideData'

// Only the coat, ears and muzzle grow pile. Clothes, eyes and enamel keep
// their own finish, even where they share a joint with the coat.
const fur: Partial<Record<GuideId, string[]>> = {
  luchik: ['f97824', 'fff0ce', '74392b', 'ad5027'],
  sonya: ['8565aa', '513964', 'fff0ce'],
  plyusha: ['c37543', '894632', 'ffe0b0'],
  pryg: ['c1dbea', 'fffbef'],
  murchik: ['9e8bd2', '67559e', 'fff4dd'],
  shurshik: ['efc794', 'ffe5b6', '68404a', '8f5446'],
  iskorka: ['ce5428', '8d3430', 'ffdda0'],
  ponya: ['fff9ee', '373951'],
}

export function groom(group: T.Group, id: GuideId) {
  const coat = fur[id]
  if (!coat) return
  let seed = 48123
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    joints: number[] = []
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    p = a.clone(),
    n = a.clone(),
    side = a.clone(),
    tip = a.clone()
  let skin: T.SkinnedMesh | undefined
  group.traverse((mesh) => {
    if (!(mesh instanceof T.SkinnedMesh) || !coat.includes(mesh.material.name)) return
    const { position, normal, color, skinIndex, skinWeight } = mesh.geometry.attributes
    const index = mesh.geometry.index
    if (!index) return
    skin = mesh
    // Restrict roots to rigid patches. All three vertices travel with the
    // same bone so a stretching elbow cannot pull the fibres apart.
    for (let i = 0; i < index.count; i += 3) {
      const ia = index.getX(i),
        ib = index.getX(i + 1),
        ic = index.getX(i + 2)
      const joint = skinIndex.getX(ia)
      if (
        skinWeight.getX(ia) < 0.999 ||
        skinWeight.getX(ib) < 0.999 ||
        skinWeight.getX(ic) < 0.999 ||
        skinIndex.getX(ib) !== joint ||
        skinIndex.getX(ic) !== joint
      )
        continue
      const name = mesh.skeleton.bones[joint].name
      if (!/^(head|ear|body|tail|arm|hand|leg|chest)/.test(name)) continue
      a.fromBufferAttribute(position, ia)
      b.fromBufferAttribute(position, ib).sub(a)
      c.fromBufferAttribute(position, ic).sub(a)
      const samples = Math.floor(side.crossVectors(b, c).length() * 510 + random())
      for (let j = 0; j < samples; j++) {
        const u = Math.sqrt(random()),
          v = random() * u
        p.copy(a)
          .addScaledVector(b, u - v)
          .addScaledVector(c, v)
        if (p.y < 0.24 || (name === 'head' && p.z > 0.4 && Math.abs(p.x) < 0.63 && p.y < 2.72)) continue
        n.fromBufferAttribute(normal, ia)
          .multiplyScalar(1 - u)
          .addScaledVector(side.fromBufferAttribute(normal, ib), u - v)
          .addScaledVector(side.fromBufferAttribute(normal, ic), v)
          .normalize()
        const length = (0.011 + random() * 0.017) * (id === 'shurshik' ? 0.68 : 1)
        side
          .set(random() - 0.5, random() - 0.5, random() - 0.5)
          .cross(n)
          .normalize()
          .multiplyScalar(0.002 + random() * 0.005)
        tip.copy(p).addScaledVector(n, length)
        tip.y += length * (p.y > 2.72 ? 0.47 : -0.58)
        tip.x += length * (random() - 0.5 + 0.16 * Math.sign(p.x))
        p.addScaledVector(n, -0.005)
        positions.push(
          p.x - side.x,
          p.y - side.y,
          p.z - side.z,
          p.x + side.x,
          p.y + side.y,
          p.z + side.z,
          tip.x,
          tip.y,
          tip.z,
        )
        const dye = mesh.material.color
        const brightness = 0.88 + 0.21 * random()
        for (let k = 0; k < 3; k++) {
          const shade = brightness * (k === 2 ? 1.18 : 0.97)
          colors.push(
            dye.r * color.getX(ia) * shade,
            dye.g * color.getY(ia) * shade,
            dye.b * color.getZ(ia) * shade,
          )
          normals.push(n.x, n.y, n.z)
          joints.push(joint, 0, 0, 0)
        }
      }
    }
  })
  if (!skin || !positions.length) return
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  const weights = new Uint8Array(joints.length)
  for (let i = 0; i < weights.length; i += 4) weights[i] = 1
  geometry.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights, 4))
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    forceSinglePass: true,
  })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float rim = 1. - clamp(abs(normal.z),0.,1.);
      outgoingLight += vec3(.48,.268,.136)*rim*rim*(.5+.5*normal.y);
      #include <opaque_fragment>
    `,
      )
  }
  const fluff = new T.SkinnedMesh(geometry, mat)
  fluff.name = 'Pile'
  fluff.bind(skin.skeleton, skin.bindMatrix)
  fluff.frustumCulled = false
  group.add(fluff)
}
