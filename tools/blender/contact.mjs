// Measure the exported skin, including tyre blocks, at subframes between Blender keys.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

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
  const url = new URL('../../art/characters/' + id + '/' + id + '.web.glb', import.meta.url)
  const raw = await readFile(url)
  assert.ok(!/[a-z]:[\\/]Users[\\/]|\/home\/|\/Users\//i.test(raw.toString('latin1')))
  const { scene, animations } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(raw).buffer, '')
  const mixer = new AnimationMixer(scene)
  scene.updateMatrixWorld(true)
  const v = new Vector3()
  function skin(name) {
    const joint = scene.getObjectByName(name)
    assert.ok(joint?.isBone, name)
    const verts = []
    scene.traverse((mesh) => {
      if (!mesh.isSkinnedMesh) return
      const index = mesh.skeleton.bones.indexOf(joint)
      const groups = mesh.geometry.attributes.skinIndex
      for (let i = 0; i < groups.count; i++) {
        if (groups.getX(i) === index) verts.push([mesh, i])
      }
    })
    assert.ok(verts.length, name)
    return {
      joint,
      radius() {
        const c = joint.getWorldPosition(new Vector3())
        let radius = 0
        for (const [mesh, i] of verts) {
          mesh.getVertexPosition(i, v).sub(c)
          radius = Math.max(radius, Math.hypot(v.y, v.z))
        }
        return radius
      },
      bottom() {
        let y = Infinity
        for (const [mesh, i] of verts) y = Math.min(y, mesh.getVertexPosition(i, v).y)
        return y
      },
    }
  }
  function sample(clip, check) {
    const action = mixer.clipAction(animations.find((c) => c.name === clip))
    action.setLoop(LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    for (let frame = 0; frame <= 192; frame++) {
      mixer.setTime(frame / 96)
      scene.updateMatrixWorld(true)
      check(frame)
    }
    action.stop()
    scene.updateMatrixWorld(true)
  }
  if (id === 'tosha') {
    const wheels = [
      ['wheel_l', 0.456],
      ['wheel_r', 0.456],
      ['wheel_rear', 0.712],
      ['wheel_trailer', 0.37],
    ]
    for (const [name, r] of wheels) {
      const tyre = skin(name)
      const radius = tyre.radius()
      assert.ok(Math.abs(radius - r) < 0.00001, 'tread radius ' + name)
      let min = Infinity,
        max = -Infinity
      const center = tyre.joint.getWorldPosition(new Vector3())
      sample('drive', (frame) => {
        const floor = tyre.bottom()
        min = Math.min(min, floor)
        max = Math.max(max, floor)
        if (name === 'wheel_l' || name === 'wheel_r') {
          assert.ok(
            center.distanceTo(tyre.joint.getWorldPosition(new Vector3())) < 0.00001,
            'steering pivot moved',
          )
          const u = frame / 192
          const distance = 4 * u * u * (3 - 2 * u)
          const actual = new Vector3(0, 1, 0).applyQuaternion(tyre.joint.quaternion)
          const expected = new Vector3(0, Math.cos(distance / r), Math.sin(distance / r))
          assert.ok(actual.distanceTo(expected) < 0.0035, 'incorrect front roll')
        }
      })
      console.log(name, 'radius', radius.toFixed(6), 'ground clearance', min.toFixed(6), max.toFixed(6))
      assert.ok(min > -0.00001 && max < 0.01, 'ground clearance ' + name)
    }
  } else {
    const feet = [skin('foot1'), skin('foot-1')]
    const floor = feet[0].bottom()
    for (const name of id === 'luchik'
      ? ['happy', 'celebrate', 'walk', 'run', 'sit', 'stand_up']
      : ['happy', 'celebrate', 'give_hint', 'wave', 'goodbye']) {
      let error = 0
      sample(name, () => {
        const y = feet.map((foot) => foot.bottom())
        error = Math.max(error, Math.abs(Math.min(...y) - floor))
        if (name !== 'walk' && name !== 'run') error = Math.max(error, Math.abs(Math.max(...y) - floor))
      })
      console.log(name, 'support deviation', error.toFixed(6))
      assert.ok(error < 0.00001, 'unstable sole ' + name)
    }
  }
  const upper = skin('lid_upper').joint
  const lower = skin('lid_lower').joint
  const gaze = skin('gaze').joint
  const pupil = gaze.matrixWorld.clone()
  sample('blink', (frame) => {
    assert.ok(gaze.matrixWorld.equals(pupil), 'pupil deformation')
    if (frame === 96)
      assert.ok(upper.rotation.x > 1.46 && lower.rotation.x < -1.18, 'lids did not close')
    if (frame < 78 || frame > 120)
      assert.ok(Math.abs(upper.rotation.x) + Math.abs(lower.rotation.x) < 0.0001)
  })
  console.log(id, 'blink checked at 96 fps')
}
