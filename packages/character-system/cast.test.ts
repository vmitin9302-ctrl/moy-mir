import { readFile } from 'node:fs/promises'
import { describe, it, expect } from 'vitest'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { bindGuide, guideIds, guideNames, guidePics, gestureNames, type GuideGesture } from './cast'
import { makeMotion, type Signals } from './performance'
import { finishActor } from './surfaces'
import { AnimationMixer, Box3, LoopOnce, SkinnedMesh, Vector3 } from 'three'

describe('Десять героев уроков', () => {
  it('Показывает имя и статичное изображение каждого персонажа', () => {
    expect(guideIds).toHaveLength(10)
    expect(new Set(Object.values(guideNames)).size).toBe(10)
    for (const id of guideIds) expect(guidePics[id]).toContain('/' + id + '/quiet.webp')
  })
  it.each(guideIds)('%s — материал, непрерывность поз и направление подсказки', async (id) => {
    const bytes = await readFile(
      new URL('../../art/characters/' + id + '/' + id + '.web.glb', import.meta.url),
    )
    const { scene, animations } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(bytes).buffer, '')
    let shaded = 0
    scene.traverse((mesh) => {
      if (!(mesh instanceof SkinnedMesh)) return
      const { color, position } = mesh.geometry.attributes
      expect(color.count).toBe(position.count)
      for (let i = 0; i < color.count; i++) if (color.getX(i) < 0.85) shaded++
    })
    expect(shaded).toBeGreaterThan(200)
    const mixer = new AnimationMixer(scene)
    const gaze = scene.getObjectByName('gaze')!
    const origin = gaze.position.clone()
    for (const clip of animations) {
      expect(clip.duration).toBe(2)
      const action = mixer.clipAction(clip).setLoop(LoopOnce, 1)
      action.clampWhenFinished = true
      action.play()
      const feet = ['walk', 'run'].includes(clip.name)
        ? [scene.getObjectByName('foot1')!, scene.getObjectByName('foot-1')!]
        : []
      const contact = feet.map(() => [] as Vector3[])
      let distance = 0
      for (let frame = 0; frame <= 48; frame++) {
        mixer.setTime(frame / 24)
        scene.updateMatrixWorld(true)
        if (frame === 6 && /^(look|point)_(left|right)$/.test(clip.name)) {
          const direction = clip.name.endsWith('right') ? 1 : -1
          expect((gaze.position.x - origin.x) * direction).toBeGreaterThan(0.02)
        }
        if (frame === 24 && ['give_hint', 'point_down'].includes(clip.name))
          expect(gaze.position.y).toBeLessThan(origin.y - 0.01)
        if (clip.name === 'drive')
          for (const axis of ['steer_l', 'steer_r', 'trailer'])
            expect(Math.abs(scene.getObjectByName(axis)!.rotation.y)).toBeLessThan(0.00001)
        for (const [i, foot] of feet.entries()) contact[i].push(foot.getWorldPosition(new Vector3()))
        distance = Math.max(distance, gaze.position.distanceTo(origin))
      }
      expect(Number.isFinite(distance)).toBe(true)
      expect(distance).toBeLessThan(0.05)
      expect(gaze.position.distanceTo(origin)).toBeLessThan(0.00001)
      for (const samples of contact) {
        // A foot lifting off or landing keeps its direction for the first frame of the swing.
        for (let k = 0; k < 48; k++) {
          const [left, middle, right] = [samples[(k + 47) % 48], samples[k], samples[k + 1]]
          if (middle.y < 0.2081 && (left.y > 0.2081 || right.y > 0.2081)) {
            expect((middle.z - left.z) * (right.z - middle.z)).toBeGreaterThan(0)
          }
        }
      }
      action.stop()
    }
    mixer.uncacheRoot(scene)
  })
  it.each(guideIds)(
    '%s — мех следует за костью, а речь управляет губами даже при улыбке',
    async (id) => {
      const file = await readFile(
        new URL('../../art/characters/' + id + '/' + id + '.web.glb', import.meta.url),
      )
      const { scene, animations } = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(Uint8Array.from(file).buffer, '')
      finishActor(scene, id === 'luchik', id, false)
      expect(scene.getObjectByName('Pile')).toBeUndefined()
      finishActor(scene, id === 'luchik', id)
      const cab = id === 'tosha'
      const coat = scene.getObjectByName('Pile') as SkinnedMesh | undefined
      expect(Boolean(coat)).toBe(!cab && id !== 'bip')
      let root = -1
      if (coat) {
        const indices = coat.geometry.attributes.skinIndex
        expect(indices.count % 3).toBe(0)
        root = Array.from({ length: indices.count / 3 }, (_, i) => 3 * i).find(
          (i) => coat.skeleton.bones[indices.getX(i)].name === 'head',
        )!
        expect(root).toBeGreaterThanOrEqual(0)
        expect(indices.getX(root)).toBe(indices.getX(root + 2))
      }
      const player = bindGuide(scene, animations, id)
      const jaw = scene.getObjectByName('jaw')!
      const state: Signals = { scene: 0, fox: 0, tractor: 0, paused: false }
      const clock = makeMotion(state)
      const tip = () => coat?.getVertexPosition(root + 2, new Vector3())!
      scene.updateMatrixWorld(true)
      const initial = tip()
      for (let i = 0; i < 54; i++) player.apply(clock.step(state, 1 / 60), 'happy')
      scene.updateMatrixWorld(true)
      if (coat) expect(tip().distanceTo(initial)).toBeGreaterThan(0.01)
      expect(jaw.scale.y).toBeGreaterThan(2)
      const line: Signals = {
        ...state,
        speaking: cab ? 'tractor' : 'fox',
        speechWord: { index: 0, text: 'М', mediaTime: () => 0 },
      }
      for (let i = 0; i < 22; i++) player.apply(clock.step(line, 1 / 60), 'happy')
      expect(jaw.scale.y).toBeCloseTo(1, 4)
      const pose = clock.sample()
      const closed = jaw.scale.y
      for (let i = 0; i < 18; i++) player.apply(pose, 'happy')
      expect(jaw.scale.y).toBe(closed)
      player.stop()
    },
  )

  it.each(guideIds)('%s — загрузка, смена жестов, пауза и реакция на речь', async (id) => {
    const bytes = await readFile(
      new URL('../../art/characters/' + id + '/' + id + '.web.glb', import.meta.url),
    )
    const { scene, animations } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(bytes).buffer, '')
    const cab = id === 'tosha'
    expect(animations).toHaveLength(cab ? 10 : id === 'luchik' ? 23 : 17)
    const bounds = new Box3().setFromObject(scene, true)
    expect(Math.abs(bounds.min.y)).toBeLessThan(0.02)
    expect(bounds.max.y).toBeLessThan(3.8)
    const player = bindGuide(scene, animations, id)
    const input: Signals = { scene: 0, paused: false, fox: 0, tractor: 0 }
    const motion = makeMotion(input)
    const bone = (name: string) => scene.getObjectByName(name)!
    const foot = bone(cab ? 'wheel_l' : 'foot1')
    const rest = foot.getWorldPosition(new Vector3())
    const jaw = bone('jaw')
    let seen = 0
    for (const gesture of Object.keys(gestureNames) as GuideGesture[]) {
      for (let i = 0; i < 43; i++) {
        const pose = motion.step(input, 1 / 48)
        player.apply(pose, gesture)
        if (gesture === 'wave') seen = Math.max(seen, Math.abs(bone(cab ? 'pipe' : 'arm1').rotation.z))
      }
      const pose = motion.sample()
      player.apply(pose, gesture)
      scene.updateMatrixWorld(true)
      const copy = bone(cab ? 'pipe' : 'hand1').matrixWorld.clone()
      for (let i = 0; i < 30; i++) player.apply(pose, gesture)
      scene.updateMatrixWorld(true)
      expect(bone(cab ? 'pipe' : 'hand1').matrixWorld.elements).toEqual(
        copy.elements.map((n) => expect.closeTo(n, 6)),
      )
      expect(foot.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(1e-5)
    }
    expect(seen).toBeGreaterThan(cab ? 0.12 : 0.65)
    for (let i = 0; i < 8; i++) {
      const pose = motion.step(
        { ...input, speaking: cab ? 'tractor' : 'fox', speechWord: { index: 0, text: 'А' } },
        1 / 60,
      )
      player.apply(pose, 'talk')
    }
    expect(jaw.scale.y).toBeGreaterThan(5)
    for (let i = 0; i < 130; i++) player.apply(motion.step(input, 1 / 30), 'idle')
    expect(jaw.scale.y).toBeCloseTo(1)
    expect(Math.abs(bone(cab ? 'pipe' : 'arm1').rotation.z)).toBeLessThan(0.01)
    player.stop()
  })
})
