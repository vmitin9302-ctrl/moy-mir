import { readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'
import { AnimationMixer, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { approach, bindWheels, pitch, yaw, driveway } from './drive'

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
  const path = driveway(0.5, 18, 1.4)
  spin!(path.distance, 0.5, 0, path)
  expect(scene.getObjectByName('steer_l')!.rotation.y).toBeLessThan(
    scene.getObjectByName('steer_r')!.rotation.y,
  )
  expect(scene.getObjectByName('wheel_l')!.rotation.x).toBeLessThan(
    scene.getObjectByName('wheel_r')!.rotation.x,
  )
  expect(scene.getObjectByName('trailer')!.rotation.y).toBeCloseTo(path.hitch)
  expect(sample(0)).toEqual(initial)
  expect(scene.getObjectByName('steer_front')!.rotation.y).toBeCloseTo(0)
})

it('Тоша следует касательной траектории, тормозит у мишени, прицеп проходит поворот следом', () => {
  for (const [width, scale] of [
    [5.6, 0.51],
    [12, 0.92],
    [23, 1.4],
  ]) {
    const start = driveway(1, width, scale),
      end = driveway(0, width, scale)
    expect(start.x).toBeGreaterThan(width * 0.41)
    expect(end.heading).toBeCloseTo(yaw)
    expect(Math.hypot(end.x, end.z)).toBeCloseTo(0)
    expect(end.curvature).toBeCloseTo(0)
    expect(end.hitch).toBeCloseTo(0)
    const early = driveway(0.65, width, scale),
      late = driveway(0.35, width, scale)
    expect(early.curvature).toBeCloseTo(late.curvature)
    expect(Math.abs(late.hitch)).toBeGreaterThan(Math.abs(early.hitch))
    const axle = (p: ReturnType<typeof driveway>) => [
      p.x - 0.619 * scale * Math.sin(p.heading),
      p.z - 0.619 * scale * Math.cos(p.heading),
    ]
    const [x, z] = axle(early),
      [nextX, nextZ] = axle(driveway(0.649, width, scale))
    expect(Math.atan2(nextX - x, nextZ - z)).toBeCloseTo(early.heading, 3)
    expect(early.left).toBeGreaterThan(early.right)
  }
})
