import * as T from 'three'

export type SpeechWord = { index: number; text: string; rate?: number }

// Word boundaries provide real onset times. Estimate syllables between those events.
export function syllables(word?: SpeechWord | null) {
  return word?.text.toLowerCase().match(/[аеёиоуыэюя]/gu) ?? []
}

export function articulation(vowels: string[], age: number, time: number) {
  if (!vowels.length)
    return {
      open: 0.48 + 0.31 * Math.sin(21 * time) + 0.16 * Math.sin(35 * time),
      width: 1 + 0.11 * Math.sin(15 * time),
    }
  const progress = age / 0.214
  const vowel = vowels[Math.floor(progress)]
  if (!vowel) return { open: 0, width: 1 }
  const rounded = 'оуёю'.includes(vowel)
  const wide = 'иеыэ'.includes(vowel)
  return {
    open: Math.sin(Math.PI * (progress % 1)) * (wide ? 0.54 : rounded ? 0.83 : 1),
    width: rounded ? 0.63 : wide ? 1.22 : 1,
  }
}

// Blender batches parts by material. Isolate only the smile and brow regions
// in bind space. Add relative targets before the first draw, leaving GLBs intact.
export function expressionTargets(model: T.Object3D, fox: boolean) {
  const targets: { mesh: T.SkinnedMesh; brow: boolean }[] = []
  model.traverse((mesh) => {
    if (!(mesh instanceof T.SkinnedMesh) || Array.isArray(mesh.material)) return
    const brow = fox && mesh.material.name === '74392b'
    if (!brow && mesh.material.name !== '22213c') return
    const geometry = mesh.geometry
    if (geometry.morphAttributes.position?.length) return
    const positions = geometry.getAttribute('position')
    const delta = new T.BufferAttribute(new Float32Array(positions.count * 3), 3)
    let found = false
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        y = positions.getY(i),
        z = positions.getZ(i)
      if (brow) {
        if (y < 2.46 || z < 0.53) continue
        delta.setY(i, x > 0 ? 0.052 : 0.012)
      } else {
        const width = fox ? 0.127 : 0.245
        if (
          Math.abs(x) > width + 0.04 ||
          Math.abs(z - (fox ? 0.797 : 1.416)) > 0.03 ||
          y < (fox ? 1.86 : 1.06) ||
          y > (fox ? 1.97 : 1.22)
        )
          continue
        delta.setXYZ(i, x * 0.11, 0.038 * Math.min(1, (x / width) ** 2), 0)
      }
      found = true
    }
    if (!found) return
    delta.name = brow ? 'curious' : 'smile'
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = [delta]
    mesh.updateMorphTargets()
    targets.push({ mesh, brow })
  })
  return (joy: number, hint: number) => {
    for (const { mesh, brow } of targets) mesh.morphTargetInfluences![0] = brow ? hint : joy
  }
}
