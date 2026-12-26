import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { AnimationMixer, Vector3, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Exercise the exported skins in the actual runtime, without a WebGL context.
for (const id of [
  'luchik',
  'tosha',
  'sonya',
  'plyusha',
  'pryg',
  'bip',
  'murchik',
  'shurshik',
  'iskorka',
  'ponya',
]) {
  const root = new URL('../../art/characters/' + id + '/', import.meta.url)
  const raw = await readFile(new URL(id + '.glb', root))
  const meta = JSON.parse(await readFile(new URL('asset.json', root), 'utf8'))
  assert.equal(meta.bytes, raw.byteLength)
  const { scene, animations } = await new GLTFLoader().parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    '',
  )
  assert.deepEqual(animations.map((a) => a.name).sort(), meta.animations)
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene, true)
  console.log(id, 'size', bounds.getSize(new Vector3()).toArray())
  const skins = []
  scene.traverse((node) => {
    if (node.isSkinnedMesh) skins.push(node)
  })
  assert.ok(skins.length)
  for (const skin of skins) {
    const weights = skin.geometry.attributes.skinWeight
    for (let i = 0; i < weights.count; i++) {
      const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i)
      assert.ok(Math.abs(sum - 1) < 1e-5, 'unnormalized weights')
    }
  }
  if (id === 'tosha') {
    assert.equal(scene.getObjectByName('wheel_front').parent.name, 'steer_front')
    assert.equal(scene.getObjectByName('wheel_trailer').parent.name, 'trailer')
    for (const [name, radius] of [
      ['wheel_front', 0.456],
      ['wheel_rear', 0.712],
      ['wheel_trailer', 0.37],
    ]) {
      const axle = scene.getObjectByName(name)
      assert.ok(axle?.isBone)
      const center = axle.getWorldPosition(new Vector3())
      assert.ok(Math.abs(center.y - radius) < 1e-5)
      const before = skins.map((mesh) =>
        Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) =>
          mesh.getVertexPosition(i, new Vector3()),
        ),
      )
      axle.rotation.x = Math.PI / 2
      scene.updateMatrixWorld(true)
      let moved = 0
      const axis = new Vector3(1, 0, 0)
      skins.forEach((mesh, m) => {
        const joint = mesh.skeleton.bones.indexOf(axle)
        before[m].forEach((original, i) => {
          if (mesh.geometry.attributes.skinIndex.getX(i) === joint) {
            original
              .sub(center)
              .applyAxisAngle(axis, Math.PI / 2)
              .add(center)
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
    assert.equal(clip.duration, 2)
    if (['walk', 'run', 'sit', 'stand_up'].includes(clip.name)) {
      const position = { walk: [0.51, 2], run: [0.924, 3] }[clip.name]
      const speed = position ? 2 * 0.329 * Math.sin(position[0]) * position[1] : 0
      for (const side of [-1, 1]) {
        const foot = scene.getObjectByName('foot' + side)
        let contact
        for (let frame = 0; frame < 48; frame++) {
          mixer.setTime(frame / 24)
          const p = foot.getWorldPosition(new Vector3())
          p.z += (speed * frame) / 24
          assert.ok(p.y >= 0.2079, 'foot below rest height')
          if (p.y < 0.2081) {
            if (contact) assert.ok(p.distanceTo(contact) < 0.0001, clip.name + ' support foot sliding')
            contact = p
          } else contact = undefined
        }
      }
    }
    if (clip.name === 'blink') {
      mixer.setTime(1)
      assert.ok(scene.getObjectByName('eyes').scale.y < 0.06)
    }
    if (clip.name === 'drive') {
      for (let frame = 0; frame < 48; frame++) {
        mixer.setTime(frame / 24)
        const u = frame / 48
        const distance = 4 * u * u * (3 - 2 * u)
        for (const [axle, radius] of [
          ['front', 0.456],
          ['rear', 0.712],
          ['trailer', 0.37],
        ]) {
          const wheel = scene.getObjectByName('wheel_' + axle)
          const spoke = new Vector3(0, 1, 0).applyQuaternion(wheel.quaternion)
          const angle = distance / radius
          assert.ok(
            spoke.distanceTo(new Vector3(0, Math.cos(angle), Math.sin(angle))) < 0.00001,
            'wrong roll: ' + axle,
          )
        }
      }
    }
    if (clip.name === 'talk') {
      mixer.setTime(0.5)
      assert.ok(scene.getObjectByName('jaw').scale.y > 4, 'closed jaw during vowel')
    }
    if (clip.name === 'clap') {
      mixer.setTime(2 / 3)
      const hand = scene.getObjectByName('hand1').getWorldPosition(new Vector3())
      assert.ok(hand.x > 0 && hand.x < 0.25 && hand.z > 0.4)
    }
    let movement = 0
    let initial = []
    for (const phase of [0, 0.125, 0.25, 0.5, 0.75, 0.875]) {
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
