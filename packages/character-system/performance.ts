import type { GuideGesture, GuideId } from './guideData'
import { articulation, speechTimeline, type SpeechWord } from './expression'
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
const blink = (time: number, period: number) =>
  Math.min(2, ((time + 0.077 * Math.sin(time * 1.58)) % period) * 1.49)
const pulse = (t: number, length: number) => Math.sin(Math.PI * smooth(t / length))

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
  let timeline = initial.speechWord?.timeline ?? speechTimeline(initial.speechWord?.text ?? '')
  let accent = 0,
    successAt = -10,
    hintAt = -10,
    aim = 0,
    bye = initial.scene === 8,
    wag = 0,
    mouthAge = 0
  let presenting = 0

  function sample() {
    const answer = time - successAt,
      clue = time - hintAt
    const nodBeat = pulse(answer, 0.46) - 0.45 * pulse(answer - 0.46, 0.38)
    const glance = pulse((time % 8.1) - 5.6, 0.84)
    const twitch = pulse((time % 6.1) - 2.11, 0.36)
    return {
      time,
      bye,
      aim,
      presenting,
      clapTime: Math.min(2, Math.max(0, (answer - 1.35) * 1.15)),
      wag,
      foxSpeech,
      tractorSpeech,
      foxAccent: accent * foxSpeech,
      tractorAccent: accent * tractorSpeech,
      ears: 0.114 * twitch + 0.157 * hint - 0.138 * pulse(answer, 0.63) + 0.063 * tractorSpeech,
      brow: 0.027 * pulse(clue, 0.78) + 0.022 * pulse(answer, 0.6),

      scene: previous.scene,
      age: time - entered,
      framing,
      entry,
      wave,
      nod,
      hint,
      stretch,
      joy,
      foxMouth: previous.speaking === 'tractor' ? 0 : foxSpeech * open,
      tractorMouth: previous.speaking === 'fox' ? 0 : tractorSpeech * open,
      mouthWidth: width,
      foxGaze: look * 0.038 - glance * 0.008 * (1 - look),
      tractorGaze: -listener * 0.043 - 0.012 * glance,
      gazeHeight: stretch * 0.03 + joy * 0.013 - hint * 0.012 - 0.012 * aim + 0.006 * glance,
      eyeHeight: 1 + hint * 0.1 - joy * 0.23,
      foxBlink: blink(time + 1.4, 4.85),
      tractorBlink: blink(time + 1.85, 5.62),
      headPitch:
        0.033 * Math.sin(time * 1.8) +
        0.041 * foxSpeech * Math.sin(time * 5.1) -
        0.16 * stretch +
        0.145 * nodBeat +
        0.075 * aim -
        0.059 * accent * foxSpeech +
        0.06 * pulse(clue, 0.9),
      headYaw: look * 0.26,
      headTilt: hint * 0.12 + 0.043 * tractorSpeech + 0.085 * Math.sin((wave * Math.PI) / 2),
      cabPitch:
        0.018 * tractorSpeech * Math.sin(time * 5.2) + 0.038 * nodBeat - 0.021 * tractorSpeech * accent,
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
      if (success) successAt = time
      if (input.mood === 'hint' && previous.mood !== 'hint') hintAt = time
      const salute = changed && greeting(input.scene)
      if (wave >= 2) bye = input.scene === 8
      aim = ease(
        aim,
        [2, 3, 5, 7].includes(input.scene) &&
          age < 1.78 &&
          input.mood !== 'success' &&
          input.mood !== 'hint'
          ? 1
          : 0,
        dt,
        6,
      )
      presenting = ease(presenting, wave < 2 ? 1 : 0, dt, 11)
      wag += dt * (0.47 + 0.43 * pulse(time - successAt, 2.14) + 0.14 * foxSpeech)
      // Let the current gesture finish rather than snapping back on a rapid second tap.
      if ((input.fox !== previous.fox || salute || success) && wave >= 2) wave = 0
      if ((input.tractor !== previous.tractor || (changed && input.scene === 8) || success) && nod >= 2)
        nod = 0
      wave = Math.min(2, wave + dt)
      nod = Math.min(2, nod + dt * 1.28)
      const goal = greeting(input.scene) ? 1 : 0
      framing = Math.abs(framing - goal) < 0.0001 ? goal : ease(framing, goal, dt)
      if (entry > 0) entry = 1 - smooth(time / 2)
      hint = ease(hint, input.mood === 'hint' ? 1 : 0, dt, 6)
      const reaching = input.scene === 6 ? smooth(age / 1.1) * (1 - smooth((age - 2.2) / 1.2)) : 0
      stretch = ease(stretch, reaching, dt)
      foxSpeech = ease(foxSpeech, input.speaking === 'fox' ? 1 : 0, dt, 17)
      tractorSpeech = ease(tractorSpeech, input.speaking === 'tractor' ? 1 : 0, dt, 17)
      look = ease(
        look,
        input.speaking === 'tractor'
          ? 1
          : Math.max(hint * 0.82, aim * (input.speaking === 'fox' ? 0.32 : 0.53)),
        dt,
        5,
      )
      listener = ease(listener, input.speaking === 'fox' ? 1 : 0, dt, 8)
      joy = ease(joy, input.mood === 'success' ? 1 : 0, dt, 7)
      if (input.speaking && previous.speaking !== input.speaking) {
        width = 1
        open = accent = 0
      }
      const word = input.speechWord
      if (
        input.speaking !== previous.speaking ||
        changed ||
        word?.index !== previous.speechWord?.index ||
        word?.text !== previous.speechWord?.text ||
        word?.timeline !== previous.speechWord?.timeline
      ) {
        wordStart = time - dt
        timeline = word?.timeline ?? speechTimeline(word?.text ?? '')
      }
      // Speech follows its own monotonic clock even on dropped frames and in gentle mode.
      const tempo = word?.pace ?? (word?.rate ?? 0.9) / 0.9
      const elapsed =
        word?.started === undefined ? time - wordStart : (performance.now() - word.started) / 1000
      const planned = word?.mediaTime?.() ?? elapsed * tempo + (word?.offset ?? 0)
      // Hold the mouth at rest for a late sentence boundary. A missing
      // callback cannot stall the rest of a phrase indefinitely.
      const stop = word?.pauseUntil
      const ageOfSound =
        stop !== undefined && planned >= stop ? Math.max(stop - 0.04, planned - 0.92) : planned
      const shape = word
        ? articulation(timeline.cues, ageOfSound)
        : {
            open: 0.44 + 0.29 * Math.sin(19 * ageOfSound) + 0.125 * Math.sin(32 * ageOfSound),
            width: 1 + 0.098 * Math.sin(13 * ageOfSound),
            accent: 0,
          }
      const voiceStep =
        word?.started === undefined ? dt : Math.min(0.1, Math.max(dt, ageOfSound - mouthAge))
      mouthAge = ageOfSound
      accent = ease(accent, input.speaking ? shape.accent : 0, voiceStep, 13)
      open = ease(open, input.speaking ? shape.open : 0, voiceStep, shape.open < 0.1 ? 52 : 37)
      width = ease(width, input.speaking ? shape.width : 1, voiceStep, 33)
      previous = { ...input }
      return sample()
    },
  }
}
type Pose = ReturnType<ReturnType<typeof makeMotion>['sample']>

// Blend limb channels independently of eyelids and articulation. Restore the
// bind transform before each procedural adjustment so repeated poses never drift.
export function bindPerformance(
  model: T.Object3D,
  clips: T.AnimationClip[],
  fox: boolean,
  id: GuideId = fox ? 'luchik' : 'tosha',
) {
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
  const hands = /^(arm|elbow|hand|paw|head|chest|tail|scarf|ear)/
  const cadence: Record<GuideId, number> = {
    luchik: 1,
    tosha: 0.91,
    sonya: 0.83,
    plyusha: 0.89,
    pryg: 1.19,
    bip: 1.02,
    murchik: 1.08,
    shurshik: 0.93,
    iskorka: 1.14,
    ponya: 0.74,
  }
  const tempo = cadence[id]
  // Explicit stage directions crossfade even if the child advances mid-gesture.
  // Speech, eyelids and planted feet remain independent.
  const cues = (['wave', 'talk', 'point_right', 'give_hint', 'think', 'happy', 'goodbye'] as const).map(
    (key) => ({
      key,
      weight: 0,
      start: 0,
      play: fox
        ? layer(key, hands)
        : layer(key === 'happy' || key === 'talk' ? key : 'wave', /^(pipe|body)/),
    }),
  )
  let current: GuideGesture | undefined,
    lastTime = 0
  const chest = bone('chest')
  const body = bone('body')
  const scarf = bone('scarf')
  const tilt = bone('tail_tip')
  const browLift = id === 'sonya' ? 0.038 : id === 'bip' ? 0.027 : 0.032
  const idle = layer('idle', /^(tail|ear|pipe|arm|head)/)
  const converse = layer('talk', fox ? /^(arm|elbow|hand|chest|ear)/ : /^body[.]quaternion/)
  const breath = layer('breathing', /^(chest|scarf)/)
  const blink = layer('blink', /^(eyes[.]scale|lid_(upper|lower)[.]quaternion)/)
  const wave = layer(fox ? 'wave' : 'happy', fox ? hands : /^body[.](scale|position)/)
  const point = layer('point_right', hands)
  const hint = layer('give_hint', hands)
  const clap = layer('clap', hands)
  const celebrate = layer('celebrate', hands)
  const goodbye = layer('goodbye', hands)
  const eyes = bone('eyes')!,
    gaze = bone('gaze')!,
    jaw = bone('jaw')!,
    head = bone('head')
  const upper = bone('lid_upper')
  const lower = bone('lid_lower')
  const start = gaze.position.clone()
  const ear = bone('ear-1')
  const rightEar = bone('ear1')
  const arms = [bone('arm-1'), bone('arm1')]
  const shoulder = id === 'bip' ? 0.24 : id === 'plyusha' ? 1.3 : 1
  const earFlex = id === 'bip' || id === 'plyusha' ? 0.21 : id === 'pryg' ? 1.29 : 0.81
  // Preserve the last unmodified mixer result. Three caches a sampled track
  // and skips writing it when time is unchanged (pause and precise seeking).
  const offsets = [head, chest, ear, rightEar, scarf, tilt, body, upper, lower, ...arms]
    .filter((node): node is T.Object3D => !!node)
    .map((node) => ({ node, q: node.quaternion.clone(), p: node.position.clone() }))
  const pipeWave = layer('wave', /^pipe/)
  const jawRest = jaw.position.clone()

  const accents = ['corner1', 'corner-1', 'brow1', 'brow-1']
    .map((name) => bone(name)!)
    .filter(Boolean)
    .map((obj) => ({ obj, x: obj.position.x, y: obj.position.y, brow: obj.name.startsWith('brow') }))
  let eyelid = 1
  let speechClock = 0
  return {
    apply(p: Pose, gesture?: GuideGesture) {
      const dt = Math.max(0, Math.min(0.1, p.time - lastTime))
      lastTime = p.time
      let think = 0,
        approval = 0,
        explain = 0,
        demonstrate = 0,
        tip = 0,
        manual = 0,
        hello = 0
      for (const cue of cues) {
        if (gesture === cue.key && current !== gesture) cue.start = p.time
        const repeating = cue.key === 'talk' && gesture === 'talk'
        const elapsed = (p.time - cue.start) * tempo
        const t = repeating ? elapsed % 2 : Math.min(2, elapsed)
        cue.weight = ease(cue.weight, gesture === cue.key && t < 2 ? 1 : 0, dt, 13)
        const power = cue.weight * pulse(t, 2)
        if (cue.key === 'think') think = power
        if (cue.key === 'happy') approval = power
        if (cue.key === 'talk') explain = power
        if (cue.key === 'point_right') demonstrate = power
        if (cue.key === 'give_hint') tip = power
        if (cue.key === 'wave' || cue.key === 'goodbye') hello += power
        const strength =
          fox || cue.key === 'wave' || cue.key === 'goodbye' || cue.key === 'happy' ? 1 : 0.33
        cue.play?.(t, cue.weight * strength)
        manual += cue.weight * (repeating ? 1 : 1 - smooth((t - 1.54) / 0.46))
      }
      current = gesture
      const auto = 1 - Math.min(manual, 1)
      const stretch = p.stretch * auto
      const salute = (p.wave < 2 ? 1 - smooth((p.wave - 1.62) / 0.38) : 0) * p.presenting
      const weight = p.joy * (1 - salute) * auto
      const saluteCab = p.nod < 2 ? 0.54 * pulse(p.nod, 2) : 0
      const busy = Math.min(1, manual + salute + p.hint + stretch + p.aim + weight)
      const speaking = fox ? p.foxSpeech : p.tractorSpeech
      const beat = fox ? p.foxAccent : p.tractorAccent
      speechClock = speaking > 0.01 ? speechClock + dt * tempo : 0
      converse?.(speechClock % 2, 0.69 * speaking * (1 - busy))
      idle?.((p.wag * tempo) % 2, fox ? 1 - 0.84 * busy : 1 - saluteCab)
      pipeWave?.(p.nod, saluteCab * auto)
      breath?.((p.time * 0.49 * tempo) % 2, 1 - 0.78 * busy)
      blink?.(fox ? p.foxBlink : p.tractorBlink)
      wave?.(fox ? p.wave : p.nod, (fox ? (p.bye ? 0 : salute) : Number(p.nod < 2)) * auto)
      goodbye?.(p.wave, p.bye ? salute * auto : 0)
      point?.(0.55 + 0.52 * smooth(p.age / 1.5), auto * p.aim * (1 - salute) * (1 - p.hint))
      hint?.(0.46 + 0.62 * p.hint, auto * p.hint * (1 - salute))
      celebrate?.(Math.min(1, p.age), stretch)
      clap?.(p.clapTime, weight)
      // Reset additive offsets before sampling another paused mixer frame.
      for (const { node, q, p: base } of offsets) {
        node.quaternion.copy(q)
        node.position.copy(base)
      }
      eyes.scale.y = eyelid
      mixer.update(0)
      for (const { node, q, p: base } of offsets) {
        q.copy(node.quaternion)
        base.copy(node.position)
      }
      const cycle = p.time * tempo
      const bounce = Math.sin(cycle * 2.55)
      const rest = (1 - busy) * (1 - speaking)
      // A fixation leads the head. Hold the eyes on the target between
      // saccades instead of constantly sliding both pupils side to side.
      const attend = (t: number) =>
        smooth((t - 1.67) / 0.115) -
        smooth((t - 2.52) / 0.16) -
        0.79 * (smooth((t - 5.83) / 0.12) - smooth((t - 6.49) / 0.17))
      const beatTime = cycle % 8.74
      const glance = attend(beatTime) * rest
      const following = attend(beatTime - 0.17) * rest
      const breathe = Math.sin(cycle * 1.57 - 0.29)
      const swing = rest * shoulder
      if (arms[0]) arms[0].rotation.z -= 0.058 * swing * (1 + breathe)
      if (arms[1]) arms[1].rotation.x -= 0.083 * swing * Math.sin(cycle * 1.57 - 0.86)
      if (chest) {
        chest.position.y += 0.013 * breathe * shoulder + 0.023 * beat * shoulder
        chest.rotation.y += 0.042 * swing * Math.sin(cycle * 1.16) + 0.028 * beat
        chest.rotation.z += 0.027 * swing * Math.sin(cycle * 1.28 - 0.52)
        const shift = id === 'plyusha' ? 0.026 : id === 'bip' ? 0.003 : 0.013
        chest.position.x += Math.sin(cycle * 1.87) * shift + 0.028 * p.aim - 0.022 * p.hint
      }
      if (scarf) {
        if (id === 'pryg') scarf.rotation.set(0, 0, 0)
        else
          scarf.rotation.x += 0.047 * Math.sin(cycle * 2.55 - 0.64) + 0.067 * hello + 0.047 * p.foxAccent
      }
      if (tilt) {
        tilt.rotation.y += 0.082 * Math.sin(cycle * 2.16 - 0.5) - 0.047 * p.hint
      }
      if (!fox && body) {
        body.rotation.z +=
          0.038 * think - 0.026 * tip + 0.031 * hello - 0.028 * demonstrate + 0.008 * explain
        body.rotation.y += 0.038 * following - 0.034 * demonstrate
        body.rotation.x += p.cabPitch
        body.position.y += 0.012 * beat + 0.006 * breathe
      }
      eyelid = eyes.scale.y
      eyes.scale.y = eyelid * p.eyeHeight
      // Narrow the visible aperture for a smile while the pupil stays round.
      const aperture = (1 - p.eyeHeight + 0.17 * approval + 0.075 * think) * Math.max(0, eyelid - 0.055)
      if (upper) upper.rotation.x += 0.67 * aperture
      if (lower) lower.rotation.x -= 1.53 * aperture
      gaze.position.set(
        start.x +
          0.019 * glance +
          0.022 * demonstrate -
          0.017 * think +
          0.019 * tip +
          (fox ? p.foxGaze : -Math.abs(p.tractorGaze)) * 0.58,
        start.y + 0.008 * Math.abs(glance) + p.gazeHeight * 0.54 + 0.019 * think - 0.014 * demonstrate,
        start.z,
      )
      // Speech owns consonant closures. A silent smile may broaden into a
      // laugh, but it cannot reopen a closed /m/, /p/ or /b/ during speech.
      const laugh = Math.min(
        0.69,
        0.51 * approval + 0.3 * hello + 0.31 * salute + 0.52 * p.joy * pulse(p.clapTime, 1.72),
      )
      const amount = Math.max(fox ? p.foxMouth : p.tractorMouth, laugh * (1 - speaking) ** 3)
      const spread = (p.mouthWidth - 1) * Math.min(1, amount * 3.8) * speaking
      jaw.scale.set(1 + spread, 1 + 6.5 * amount, 1)
      jaw.position.y = jawRest.y - 0.006 * amount
      jaw.position.z = jawRest.z + Math.max(0, -spread) * 0.019
      if (ear)
        ear.rotation.z += earFlex * (p.ears * tempo + 0.081 * hello - 0.091 * think + 0.046 * approval)
      if (rightEar)
        rightEar.rotation.x +=
          earFlex * (0.069 * beat - 0.049 * hello + 0.12 * pulse(beatTime - 2.14, 0.49))
      const browCue = browLift * (0.91 * hello + 0.88 * tip + 0.73 * approval + think + 0.47 * explain)

      for (const { obj, x, y, brow } of accents) {
        if (!brow) obj.position.x = x * (1 + 0.53 * spread)
        obj.position.y =
          y +
          (brow
            ? (0.035 * p.hint + p.brow + browCue) * (obj.name === 'brow1' ? 1 : 0.61) + 0.029 * beat
            : 0.04 * p.joy +
              0.033 * approval +
              0.012 * hello +
              0.027 * spread -
              0.011 * amount * speaking)
      }
      if (head) {
        const turn = id === 'sonya' ? 0.102 : id === 'bip' ? 0.014 : 0.035
        head.rotation.set(
          head.rotation.x +
            p.headPitch +
            0.047 * following -
            0.016 * breathe +
            0.09 * explain +
            0.107 * demonstrate -
            0.067 * think +
            0.035 * bounce * (id === 'shurshik' ? 1 : 0.21),
          head.rotation.y + p.headYaw + 0.112 * following + turn * Math.sin(cycle * 1.41),
          head.rotation.z +
            p.headTilt -
            0.041 * beat -
            0.064 * following +
            0.041 * bounce * (id === 'ponya' ? 1 : 0.25),
        )
      }
    },
    stop() {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
    },
  }
}
