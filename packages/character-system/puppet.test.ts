import { expect, it } from 'vitest'
import { guideIds } from './guideData'
import { palmX, pose } from './puppet'
import { sceneName, scenePose } from './vignette'

it('У каждого героя свой отклик с мягким возвращением в покой', () => {
  for (const action of ['wave', 'give_hint', 'happy']) {
    const responses = guideIds.map((id) => {
      const rest = pose(id, 'idle', 2, 0)
      const end = pose(id, action, 2, 0)
      for (const key of Object.keys(rest) as (keyof typeof rest)[])
        expect(end[key], id + ' ' + action + ' ' + key).toBeCloseTo(rest[key], 6)
      const { tilt, chin, ear, sway, wag, left, bob } = pose(id, action, 0.56, 0)
      return [tilt, chin, ear, sway, wag, left, bob].map((v) => v.toFixed(3)).join(',')
    })
    expect(new Set(responses).size).toBe(guideIds.length)
  }
})

it('В каждой сценке свой гость, а последовательность кадров не влияет на позу', () => {
  expect(new Set(guideIds.map(sceneName)).size).toBe(guideIds.length)
  for (const id of guideIds) {
    const atHand = scenePose(id, 4.55)
    expect(atHand.guest?.x).toBe(id === 'tosha' ? 113 : palmX)
    expect(atHand.rig.gaze).toBeCloseTo(1)
    if (id !== 'tosha') expect(atHand.rig.offer).toBeCloseTo(1)
    for (const t of [0, 2, 6, 8, 10]) expect(scenePose(id, t).guest).toBeUndefined()
    expect(scenePose(id, 4.55)).toEqual(atHand)
  }
})
it.each(guideIds)('%s · конечные координаты на всех кадрах и плавные стыки', (id) => {
  let invalid = false
  for (let f = 0; f <= 600; f++) {
    const { rig, guest } = scenePose(id, f / 60)
    if (!Object.values({ ...rig, ...guest }).every(Number.isFinite) || rig.wink < 0 || rig.wink > 1)
      invalid = true
  }
  expect(invalid).toBe(false)
  for (const t of [2, 4, 6, 8]) {
    const a = scenePose(id, t - 1e-6).rig,
      b = scenePose(id, t).rig
    for (const k of Object.keys(a) as (keyof typeof a)[]) {
      if (k !== 'drive') expect(Math.abs(a[k] - b[k]), k).toBeLessThan(0.001)
    }
  }
})
it('Лучик опирается на землю перед прыжком, в полёте и при приземлении позы разные', () => {
  const at = (t: number) => pose('luchik', 'celebrate', t, t)
  expect(at(0.28).lift).toBe(0)
  expect(at(0.28).compress).toBeGreaterThan(0.9)
  expect(at(0.85).lift).toBeGreaterThan(20)
  expect(at(1.41).compress).toBeGreaterThan(0.7)
  expect(at(1.41).lift).toBe(0)
  expect(pose('luchik', 'clap', 2 / 3, 0).reach).toBeCloseTo(1)
})
