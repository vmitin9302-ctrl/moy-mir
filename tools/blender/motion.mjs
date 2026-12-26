import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { AnimationMixer, Vector3, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Exercise the exported skins in the actual runtime, without a WebGL context.
for (const id of ['luchik', 'tosha']) {
  const root = new URL('../../art/characters/' + id + '/', import.meta.url)
  const raw = await readFile(new URL(id + '.glb', root))
  const meta = JSON.parse(await readFile(new URL('asset.json', root), 'utf8'))
  assert.equal(meta.bytes, raw.byteLength)
  const { scene, animations } = await new GLTFLoader().parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '')
  assert.deepEqual(animations.map(a => a.name).sort(), meta.animations)
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene, true)
  console.log(id, 'size', bounds.getSize(new Vector3()).toArray())
  const skins = []
  scene.traverse(node => { if (node.isSkinnedMesh) skins.push(node) })
  assert.ok(skins.length)
  if (id === 'tosha') {
    for (const [name, radius] of [['wheel_front', 0.456], ['wheel_rear', 0.712]]) {
      const axle = scene.getObjectByName(name)
      assert.ok(axle?.isBone)
      const center = axle.getWorldPosition(new Vector3())
      assert.ok(Math.abs(center.y - radius) < 1e-5)
      const before = skins.map(mesh => Array.from({ length: mesh.geometry.attributes.position.count },
        (_, i) => mesh.getVertexPosition(i, new Vector3())))
      axle.rotation.x = Math.PI / 2
      scene.updateMatrixWorld(true)
      let moved = 0
      const axis = new Vector3(1, 0, 0)
      skins.forEach((mesh, m) => {
        const joint = mesh.skeleton.bones.indexOf(axle)
        before[m].forEach((original, i) => {
          if (mesh.geometry.attributes.skinIndex.getX(i) === joint) {
            original.sub(center).applyAxisAngle(axis, Math.PI / 2).add(center)
            moved++
          }
          assert.ok(mesh.getVertexPosition(i, new Vector3()).distanceTo(original) < 1e-5)
        })
      })
      assert.ok(moved > 0)
      console.log(name, 'vertices attached to axle', moved)
      axle.rotation.x = 0
      scene.updateMatrixWorld(true)
    }
  }
  const mixer = new AnimationMixer(scene)
  for (const clip of animations) {
    const action = mixer.clipAction(clip).play()
    let movement = 0
    let initial = []
    for (const phase of [0, 0.25, 0.5, 0.75]) {
      mixer.setTime(clip.duration * phase)
      scene.updateMatrixWorld(true)
      let i = 0
      for (const mesh of skins) {
        for (let v = 0; v < mesh.geometry.attributes.position.count; ++v) {
          const point = mesh.getVertexPosition(v, new Vector3())
          if (phase === 0) initial.push(point)
          else movement = Math.max(movement, point.distanceTo(initial[i]))
          i++
        }
      }
    }
    action.stop()
    console.log(clip.name, 'peak sampled displacement', movement)
    assert.ok(movement > 0.01 && movement < 2, clip.name)
  }
}
