import { it, expect } from 'vitest'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { makeMotion, bindPerformance, type Signals } from './performance'

const neutral: Signals = { scene: 2, fox: 0, tractor: 0, paused: false }

it('Пауза останавливает всё движение, включая жест, взгляд и речь', () => {
  const actor = makeMotion(neutral)
  const state: Signals = { ...neutral, fox: 1, speaking: 'fox', mood: 'hint' }
  const current = actor.step(state, 0.04)
  expect(current.foxMouth).toBeGreaterThan(0)
  expect(current.tractorMouth).toBe(0)
  expect(actor.step({ ...state, paused: true }, 100)).toEqual(current)
  const next = actor.step({ ...state, fox: 2 }, 0.04)
  expect(next.wave).toBeCloseTo(current.wave + 0.04)
  for (let i = 0; i < 60; i++) actor.step(neutral, 1 / 60)
  expect(actor.sample().foxMouth).toBeLessThan(0.001)
})

it('Приветствие переходит в задание плавно, растяжка завершается без повтора', () => {
  const motion = makeMotion({ ...neutral, scene: 1 })
  expect(motion.sample().entry).toBe(1)
  for (let i = 0; i < 140; i++) motion.step({ ...neutral, scene: 1 }, 1 / 60)
  expect(motion.sample().entry).toBe(0)
  const p = motion.step(neutral, 1 / 60)
  expect(p.framing).toBeGreaterThan(0.8)
  expect(p.framing).toBeLessThan(1)
  const pause = { ...neutral, scene: 6 }
  for (let i = 0; i < 120; i++) motion.step(pause, 1 / 60)
  expect(motion.sample().stretch).toBeGreaterThan(0.99)
  for (let i = 0; i < 200; i++) motion.step(pause, 1 / 60)
  expect(motion.sample().stretch).toBeLessThan(0.001)
})

it.each(['luchik', 'tosha'])(
  'GLB %s реагирует на ответ, речь и моргает независимо от жестов',
  async (name) => {
    const bytes = await readFile(
      new URL('../../art/characters/' + name + '/' + name + '.glb', import.meta.url),
    )
    const { scene, animations } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    )
    const fox = name === 'luchik'
    const actor = bindPerformance(scene, animations, fox)
    const state: Signals = { ...neutral, speaking: fox ? 'fox' : 'tractor', mood: 'success' }
    const clock = makeMotion(neutral)
    let lift = 0,
      blink = 1,
      voice = 0
    for (let i = 0; i < 340; i++) {
      const pose = clock.step(state, 1 / 60)
      actor.apply(pose)
      lift = Math.max(
        lift,
        fox
          ? scene.getObjectByName('arm1')!.rotation.z
          : Math.abs(scene.getObjectByName('body')!.scale.y - 1),
      )
      blink = Math.min(blink, scene.getObjectByName('eyes')!.scale.y)
      voice = Math.max(voice, scene.getObjectByName('voice')!.scale.y)
    }
    expect(lift).toBeGreaterThan(fox ? 1 : 0.05)
    expect(blink).toBeLessThan(0.15)
    expect(voice).toBeGreaterThan(0.04)
    expect(clock.sample().wave).toBe(2)
    expect(clock.sample().nod).toBe(2)
    actor.stop()
    expect(scene.getObjectByName('voice')).toBeUndefined()
  },
)
