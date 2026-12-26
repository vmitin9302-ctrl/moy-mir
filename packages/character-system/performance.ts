import { articulation, syllables, type SpeechWord } from './expression'
import * as T from 'three'

export type Signals = {
  picked?: number[]
  hover?: number
  scene: number
  fox: number
  tractor: number
  paused: boolean
  speaking?: 'fox' | 'tractor' | null
  speechWord?: SpeechWord | null
  mood?: 'neutral' | 'hint' | 'success'
}

const smooth = (v: number) => {
  const t = Math.min(1, Math.max(v, 0))
  return t * t * (3 - 2 * t)
}
const ease = (value: number, target: number, dt: number, speed = 9) =>
  value + (target - value) * (1 - Math.exp(-speed * dt))
const greeting = (scene: number) => scene === 1 || scene === 8
const blink = (time: number, period: number) => Math.min(2, (time % period) * 3.5)

// The lesson owns the clock. Neither speech synthesis nor browser timeouts advance a paused pose.
export function makeMotion(initial: Signals) {
  let time = 0,
    entered = 0,
    previous = { ...initial }
  let framing = greeting(initial.scene) ? 1 : 0
  let entry = initial.scene === 1 ? 1 : 0
  let wave = greeting(initial.scene) ? 0 : 2,
    nod = initial.scene === 8 ? 0 : 2
  let hint = 0,
    stretch = 0,
    foxSpeech = 0,
    tractorSpeech = 0,
    look = 0
  let joy = 0,
    listener = 0,
    open = 0,
    width = 1,
    wordStart = 0
  let vowels = syllables(initial.speechWord)
  function sample() {
    return {
      time,
      scene: previous.scene,
      age: time - entered,
      framing,
      entry,
      wave,
      nod,
      hint,
      stretch,
      joy,
      foxMouth: foxSpeech * open,
      tractorMouth: tractorSpeech * open,
      mouthWidth: width,
      foxGaze: look * 0.038,
      tractorGaze: -listener * 0.043,
      gazeHeight: stretch * 0.03 + joy * 0.013 - hint * 0.012,
      eyeHeight: 1 + hint * 0.1 - joy * 0.23,
      foxBlink: blink(time + 1.4, 4.85),
      tractorBlink: blink(time + 0.65, 5.62),
      headPitch: 0.05 * Math.sin(time * 1.8) + 0.063 * foxSpeech * Math.sin(time * 7) - 0.16 * stretch,
      headYaw: look * 0.26,
      headTilt: hint * 0.12 + 0.085 * Math.sin((wave * Math.PI) / 2),
      cabPitch: 0.024 * tractorSpeech * Math.sin(time * 6.1),
    }
  }
  return {
    sample,
    step(input: Signals, delta: number) {
      if (input.paused || delta <= 0) return sample()
      const dt = Math.min(0.08, delta)
      time += dt
      const changed = input.scene !== previous.scene
      if (changed) entered = time
      const age = time - entered
      const success = input.mood === 'success' && previous.mood !== 'success'
      const salute = changed && greeting(input.scene)
      // Let the current gesture finish rather than snapping back on a rapid second tap.
      if ((input.fox !== previous.fox || salute || success) && wave >= 2) wave = 0
      if ((input.tractor !== previous.tractor || (changed && input.scene === 8) || success) && nod >= 2)
        nod = 0
      wave = Math.min(2, wave + dt)
      nod = Math.min(2, nod + dt * 1.28)
      const goal = greeting(input.scene) ? 1 : 0
      framing = Math.abs(framing - goal) < 0.0001 ? goal : ease(framing, goal, dt)
      entry =
        input.scene === 1 && !changed && entry > 0
          ? Math.min(entry, 1 - smooth(age / 2))
          : ease(entry, 0, dt)
      hint = ease(hint, input.mood === 'hint' ? 1 : 0, dt, 6)
      const reaching = input.scene === 6 ? smooth(age / 1.1) * (1 - smooth((age - 2.2) / 1.2)) : 0
      stretch = ease(stretch, reaching, dt)
      foxSpeech = ease(foxSpeech, input.speaking === 'fox' ? 1 : 0, dt, 17)
      tractorSpeech = ease(tractorSpeech, input.speaking === 'tractor' ? 1 : 0, dt, 17)
      look = ease(
        look,
        input.speaking === 'tractor'
          ? 1
          : input.speaking === 'fox'
            ? 0
            : Math.max(hint * 0.82, [2, 3, 5, 7].includes(input.scene) && age < 1.3 ? 0.42 : 0),
        dt,
        5,
      )
      listener = ease(listener, input.speaking === 'fox' ? 1 : 0, dt, 8)
      joy = ease(joy, input.mood === 'success' ? 1 : 0, dt, 7)
      if (
        input.speaking !== previous.speaking ||
        changed ||
        input.speechWord?.index !== previous.speechWord?.index ||
        input.speechWord?.text !== previous.speechWord?.text
      ) {
        wordStart = time - dt
        vowels = syllables(input.speechWord)
      }
      const tempo = (input.speechWord?.rate ?? 0.9) / 0.9
      const shape = articulation(vowels, (time - wordStart) * tempo, time * tempo)
      open = ease(open, input.speaking ? shape.open : 0, dt, 32)
      width = ease(width, input.speaking ? shape.width : 1, dt, 22)
      previous = { ...input }
      return sample()
    },
  }
}
type Pose = ReturnType<ReturnType<typeof makeMotion>['sample']>

// Blend limb channels independently of eyelids and articulation. Restore the
// bind transform before each procedural adjustment so repeated poses never drift.
export function bindPerformance(model: T.Object3D, clips: T.AnimationClip[], fox: boolean) {
  const mixer = new T.AnimationMixer(model)
  const bone = (name: string) => model.getObjectByName(name)
  function layer(name: string, pattern: RegExp) {
    const source = clips.find((c) => c.name === name)
    if (!source) return
    const clip = new T.AnimationClip(
      name,
      source.duration,
      source.tracks.filter((t) => pattern.test(t.name)),
    )
    if (!clip.tracks.length) return
    const a = mixer.clipAction(clip).play()
    a.paused = true
    return (t: number, weight = 1) => {
      a.time = t
      a.setEffectiveWeight(weight)
    }
  }
  const hands = /^(arm|elbow|hand|paw)/
  const idle = layer('idle', /^(tail|ear)/)
  const breath = layer('breathing', /^(chest|scarf)/)
  const blink = layer('blink', /^eyes[.]scale/)
  const wave = layer(fox ? 'wave' : 'happy', fox ? hands : /^body[.]scale/)
  const point = layer('point_right', hands)
  const hint = layer('give_hint', hands)
  const clap = layer('clap', hands)
  const celebrate = layer('celebrate', hands)
  const goodbye = layer('goodbye', hands)
  const eyes = bone('eyes')!,
    gaze = bone('gaze')!,
    jaw = bone('jaw')!,
    head = bone('head')
  const start = gaze.position.clone()
  const accents = ['corner1', 'corner-1', 'brow1', 'brow-1']
    .map((name) => bone(name)!)
    .filter(Boolean)
    .map((obj) => ({ obj, y: obj.position.y }))
  let eyelid = 1
  return {
    apply(p: Pose) {
      const stretch = p.stretch
      const playing = p.wave < 2
      const bye = p.scene === 8
      const aim =
        ([2, 3, 5, 7].includes(p.scene) ? 1 : 0) *
        smooth(p.age / 0.32) *
        (1 - smooth((p.age - 1.8) / 0.6)) *
        (1 - p.hint) *
        (1 - p.joy)
      const salute = playing ? 1 - smooth((p.wave - 1.62) / 0.38) : 0
      const weight = p.joy * (1 - salute)
      idle?.((p.time * 0.47) % 2)
      breath?.((p.time * 0.41) % 2)
      blink?.(fox ? p.foxBlink : p.tractorBlink)
      wave?.(fox ? p.wave : p.nod, fox ? (bye ? 0 : salute) : 1)
      goodbye?.(p.wave, bye ? salute : 0)
      point?.(Math.min(1, p.age * 1.6), aim * (1 - salute))
      hint?.(1, p.hint * (1 - salute))
      celebrate?.(Math.min(1, p.age), stretch)
      clap?.((p.time * 1.4) % 2, weight)
      eyes.scale.y = eyelid
      mixer.update(0)
      eyelid = eyes.scale.y
      eyes.scale.y = eyelid * p.eyeHeight
      gaze.position.set(
        start.x + (fox ? p.foxGaze : -Math.abs(p.tractorGaze)) * 0.58,
        start.y + p.gazeHeight * 0.54,
        start.z,
      )
      const amount = fox ? p.foxMouth : p.tractorMouth
      jaw.scale.set(p.mouthWidth, 1 + 5.4 * amount, 1)
      for (const { obj, y } of accents)
        obj.position.y = y + (obj.name.startsWith('brow') ? 0.035 * p.hint : 0.04 * p.joy)
      if (head) head.rotation.set(p.headPitch, p.headYaw, p.headTilt)
    },
    stop() {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
    },
  }
}
