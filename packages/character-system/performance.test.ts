import { Mesh } from 'three'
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
it('Границы слов запускают слоги заново, рот закрывается между словами', () => {
  const actor = makeMotion(neutral)
  const say = (text: string, index: number, frames: number) => {
    for (let i = 0; i < frames; i++)
      actor.step({ ...neutral, speaking: 'fox', speechWord: { text, index } }, 1 / 60)
    return actor.sample()
  }
  const rounded = say('О', 0, 7)
  expect(rounded.mouthWidth).toBeLessThan(0.76)
  expect(rounded.foxMouth).toBeGreaterThan(0.5)
  expect(rounded.tractorGaze).toBeLessThan(0)
  expect(say('О', 0, 20).foxMouth).toBeLessThan(0.01)
  expect(say('О', 2, 7).foxMouth).toBeGreaterThan(0.5)
  expect(say('Миша', 4, 7).mouthWidth).toBeGreaterThan(1.1)
  expect(say('Миша', 4, 13).foxMouth).toBeGreaterThan(0.74)
})

it.each(['luchik', 'tosha'])(
  'GLB %s переводит взгляд и меняет выражение без накопления смещений',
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
    const clock = makeMotion(neutral)
    const eyes = scene.getObjectByName('eyes')!
    const start = eyes.position.clone()
    const expressions: Record<string, number[]> = {}
    scene.traverse((mesh) => {
      if (mesh instanceof Mesh && mesh.morphTargetDictionary)
        for (const key of Object.keys(mesh.morphTargetDictionary))
          expressions[key] = mesh.morphTargetInfluences!
    })
    for (let i = 0; i < 60; i++)
      actor.apply(clock.step({ ...neutral, mood: 'hint', speaking: fox ? 'tractor' : 'fox' }, 1 / 60))
    expect((eyes.position.x - start.x) * (fox ? 1 : -1)).toBeGreaterThan(0.03)
    if (fox) expect(expressions.curious[0]).toBeGreaterThan(0.98)
    for (let i = 0; i < 60; i++) actor.apply(clock.step({ ...neutral, mood: 'success' }, 1 / 60))
    expect(expressions.smile[0]).toBeGreaterThan(0.98)
    const height = eyes.scale.y
    for (let i = 0; i < 100; i++) actor.apply(clock.sample())
    expect(eyes.scale.y).toBeCloseTo(height)
    expect(height).toBeCloseTo(0.77)
    for (let i = 0; i < 120; i++) actor.apply(clock.step(neutral, 1 / 60))
    expect(eyes.position.distanceTo(start)).toBeLessThan(0.001)
    expect(expressions.smile[0]).toBeLessThan(0.001)
    actor.stop()
  },
)
