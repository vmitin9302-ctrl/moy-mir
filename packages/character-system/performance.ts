import { articulation, syllables, expressionTargets, type SpeechWord } from './expression'
import * as T from 'three'

export type Signals = {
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
        input.speaking === 'tractor' ? 1 : input.speaking === 'fox' ? 0 : hint * 0.82,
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
      const shape = articulation(vowels, time - wordStart, time)
      open = ease(open, input.speaking ? shape.open : 0, dt, 32)
      width = ease(width, input.speaking ? shape.width : 1, dt, 22)
      previous = { ...input }
      return sample()
    },
  }
}
type Pose = ReturnType<ReturnType<typeof makeMotion>['sample']>

export function setMouth(mesh: T.Mesh, amount: number, width: number, radius = 0.12) {
  mesh.scale.x = width * radius
  mesh.visible = amount > 0.025
  mesh.scale.y = Math.max(0.001, amount * 0.076)
}

// Blender samples every bone for every action. Keep only intentional motion so
// that blinking, greeting and the wheel rotation never overwrite one another.
export function bindPerformance(model: T.Object3D, clips: T.AnimationClip[], fox: boolean) {
  const mixer = new T.AnimationMixer(model)
  function layer(name: string, tracks: string[]) {
    const source = clips.find((c) => c.name === name)
    if (!source) return
    const clip = new T.AnimationClip(
      name,
      source.duration,
      source.tracks.filter((t) => tracks.includes(t.name)),
    )
    const action = mixer.clipAction(clip).play()
    action.paused = true
    return action
  }
  const blink = layer('blink', ['eyes.scale'])
  const idle = layer('idle', ['tail.quaternion', 'ear1.quaternion'])
  const gesture = fox ? layer('wave', ['arm1.quaternion']) : layer('happy', ['body.scale'])
  const head = model.getObjectByName('head')
  const left = model.getObjectByName('arm-1')
  const right = model.getObjectByName('arm1')
  const ear = model.getObjectByName('ear-1')
  const face = fox ? head : model.getObjectByName('body')
  const mouth = new T.Mesh(
    new T.SphereGeometry(1, 20, 12),
    new T.MeshStandardMaterial({ color: 0x352036 }),
  )
  mouth.name = 'voice'
  mouth.position.set(0, fox ? 0.423 : 1.094, fox ? 0.805 : 1.426)
  mouth.scale.set(fox ? 0.102 : 0.147, 0.04, 0.015)
  mouth.visible = false
  face?.add(mouth)
  const emotion = expressionTargets(model, fox)
  const eyes = model.getObjectByName('eyes')
  const eyeBase = eyes?.position.clone()
  let blinkHeight = eyes?.scale.y ?? 1
  const waveBase = new T.Quaternion()
  return {
    apply(p: Pose) {
      // Restore the last sampled orientation even when the mixer skips identical keyframes.
      right?.quaternion.copy(waveBase)
      if (blink) blink.time = fox ? p.foxBlink : p.tractorBlink
      if (idle) idle.time = (p.time * 0.58) % idle.getClip().duration
      if (gesture) gesture.time = fox ? p.wave : p.nod
      if (eyes) eyes.scale.y = blinkHeight
      mixer.update(0)
      if (eyes && eyeBase) {
        blinkHeight = eyes.scale.y
        eyes.scale.y = blinkHeight * p.eyeHeight
        eyes.position.x = eyeBase.x + (fox ? p.foxGaze : p.tractorGaze)
        eyes.position.y = eyeBase.y + p.gazeHeight
      }
      emotion(p.joy, p.hint)
      if (right) {
        waveBase.copy(right.quaternion)
        const lift = p.stretch * 1.47 + (1 - p.stretch) * p.hint * 0.81
        right.rotation.z = Math.max(right.rotation.z, lift)
      }
      if (left) left.rotation.z = -p.stretch * 1.47
      if (head) head.rotation.set(p.headPitch, p.headYaw, p.headTilt)
      if (ear) ear.rotation.z = 0.105 * p.hint + 0.045 * Math.sin(p.time * 2.3)
      setMouth(mouth, fox ? p.foxMouth : p.tractorMouth, p.mouthWidth, fox ? 0.102 : 0.147)
    },
    stop() {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
      mouth.removeFromParent()
      mouth.geometry.dispose()
      mouth.material.dispose()
    },
  }
}
