import { readFile } from 'node:fs/promises'
import { describe, it, expect } from 'vitest'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { bindGuide, guideIds, guideNames, guidePics, gestureNames, type GuideGesture } from './cast'
import { makeMotion, type Signals } from './performance'
import { Box3, Vector3 } from 'three'

describe('Десять героев уроков', () => {
  it('Показывает имя и статичное изображение каждого персонажа', () => {
    expect(guideIds).toHaveLength(10)
    expect(new Set(Object.values(guideNames)).size).toBe(10)
    for (const id of guideIds) expect(guidePics[id]).toContain('/' + id + '/quiet.webp')
  })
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
