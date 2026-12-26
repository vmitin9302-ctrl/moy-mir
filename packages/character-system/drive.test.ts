import { readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'
import { AnimationMixer, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { approach, bindWheels, pitch, yaw } from './drive'

it('проекция пути Тоши соответствует смещению на экране', () => {
  const { distance, rise } = approach(190)
  const path = new Vector3(0, 0, distance)
  path.applyAxisAngle(new Vector3(0, 1, 0), yaw)
  path.applyAxisAngle(new Vector3(1, 0, 0), pitch)
  expect(path.x).toBeCloseTo(-190)
  expect(path.y).toBeCloseTo(-rise)
})

it('обе оси GLB вращают шины с учётом радиуса и останавливаются в конце пути', async () => {
  const bytes = await readFile(new URL('../../art/characters/tosha/tosha.glb', import.meta.url))
  const { scene, animations } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(animations.find((clip) => clip.name === 'blink')!).play()
  scene.scale.setScalar(0.78)
  const spin = bindWheels(scene)
  expect(spin).toBeDefined()
  const axles = ['wheel_front', 'wheel_rear', 'wheel_trailer']
  function sample(distance: number) {
    mixer.update(0.02)
    spin!(distance)
    scene.updateMatrixWorld(true)
    const result = new Map<string, Vector3>()
    scene.traverse((mesh) => {
      if (!(mesh instanceof SkinnedMesh)) return
      const indices = mesh.geometry.attributes.skinIndex
      for (let i = 0; i < indices.count; i++) {
        const name = mesh.skeleton.bones[indices.getX(i)].name
        if (axles.includes(name) && !result.has(name)) {
          result.set(name, mesh.getVertexPosition(i, new Vector3()))
        }
      }
    })
    return result
  }
  const initial = sample(0)
  const moving = sample(0.45)
  for (const [i, name] of axles.entries()) {
    const angle = scene.getObjectByName(name)!.rotation.x
    expect(-angle * [0.456, 0.712, 0.37][i] * scene.scale.x).toBeCloseTo(0.45)
    expect(moving.get(name)!.distanceTo(initial.get(name)!)).toBeGreaterThan(0.05)
  }
  spin!(0.42, 0.5)
  expect(scene.getObjectByName('steer_front')!.rotation.y).toBeGreaterThan(0.1)
  expect(scene.getObjectByName('trailer')!.rotation.y).toBeLessThan(0)
  expect(sample(0)).toEqual(initial)
  expect(scene.getObjectByName('steer_front')!.rotation.y).toBeCloseTo(0)
})
