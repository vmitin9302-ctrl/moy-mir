import { pen, type Paper, ink, cream, tau, sun, coral, teal } from './ink'
import type { GuideId } from './guideData'
const { sin, cos, PI } = Math
const palettes: Record<GuideId, [string, string, string, string, string, number]> = {
  // fur, shade, line, scarf, iris, tempo
  luchik: ['#ff9546', '#e46538', '#8b422e', teal, '#93442e', 1],
  tosha: ['#51c7ac', '#208786', '#21576a', '#ffba3d', '#23778a', 0.86],
  sonya: ['#ac85cf', '#775aab', '#51386d', '#35b598', '#226960', 0.74],
  plyusha: ['#c88450', '#985337', '#733d33', '#4585ca', '#986229', 0.78],
  pryg: ['#fffcf0', '#e8dbde', '#876278', '#e75b5b', '#576c9c', 1.2],
  bip: ['#ffeccd', '#ffbc55', '#364568', teal, '#268896', 1.06],
  murchik: ['#b4a1e9', '#826abc', '#52447d', '#2db9ac', '#1c908a', 0.99],
  shurshik: ['#dc9157', '#965035', '#703b37', '#85b755', '#986229', 0.85],
  iskorka: ['#ef7744', '#cb4531', '#903830', '#41aa8d', '#974427', 1.16],
  ponya: ['#fff8e7', '#403752', '#393149', '#53b998', '#894b84', 0.73],
}
const smooth = (x: number) => {
  const v = Math.max(0, Math.min(x, 1))
  return v * v * (3 - 2 * v)
}
const pulse = (t: number, from: number, to: number) => sin(PI * smooth((t - from) / (to - from)))
export function pose(id: GuideId, act: string, t: number, time: number, still = false) {
  const speed = palettes[id][5]
  const wave = act === 'wave' || act === 'goodbye'
  const happy = act === 'happy' || act === 'celebrate'
  const hint = act === 'give_hint'
  const down = act === 'look_at_object' || act === 'point_down'
  const show = act.startsWith('point_') || hint
  const think = act === 'think'
  const walk = act === 'walk' || act === 'run'
  const talk = act === 'talk'
  const jump = act === 'jump' || act === 'celebrate'
  const b = still ? 0 : time * speed
  const hold = (start: number, full: number, end: number, rest: number) =>
    smooth((t - start) / (full - start)) * smooth((rest - t) / (rest - end))
  const p = hold(0, 0.44, 1.51, 2)
  const ready = pulse(t, 0, 0.26)
  const settle = pulse(t, 1.63, 2)
  const twitch = still ? 0 : pulse((b + 1.81) % 5.9, 3.4, 3.86)
  const breath = sin(b * 2.47)
  const nod = pulse(t, 0.23, 0.86) - 0.48 * pulse(t, 0.86, 1.48)
  const reply = happy || wave ? nod : hint || show ? nod * 0.53 : 0
  const delay = sin(b * 2.47 - 0.74) * (still ? 0 : 1)
  const peek = think || act.endsWith('_left') ? -1 : act === 'look_right' || (show && !down) ? 1 : 0
  const glance = still ? 0 : 0.22 * (pulse(b % 9, 3.4, 5.2) - pulse(b % 9, 7.1, 8.5))
  const gaze = peek * hold(0, 0.23, 1.51, 1.88) + glance * (1 - p)
  const joy = happy ? p : 0
  const surprised = act === 'surprise' ? hold(0.07, 0.34, 1.33, 1.88) : 0
  const beat = sin((t - 0.27) * tau * (act === 'goodbye' ? 1.55 : 1.07))
  const salute = wave ? hold(0.11, 0.47, 1.48, 1.94) : 0
  const clap = act === 'clap' ? hold(0.04, 0.32, 1.65, 2) : 0
  const reach = clap * Math.pow(0.5 + 0.5 * cos((t - 2 / 3) * tau * 1.5), 1.65)
  const rapid = act === 'run'
  const phase = t * tau * (rapid ? 1.5 : 1)
  const stride = walk ? sin(phase) * p : 0
  const sit =
    act === 'sit'
      ? smooth((t - 0.09) / 1.16)
      : act === 'stand_up'
        ? 1 - smooth((t - 0.14) / 1.18)
        : 0
  const compress = jump ? pulse(t, 0.04, 0.51) + 0.82 * pulse(t, 1.18, 1.63) : 0
  // A ballistic flight between the two planted poses.
  const flight = jump ? Math.max(0, 1 - ((t - 0.85) / 0.38) ** 2) : 0
  const lift = flight * (id === 'pryg' ? 31 : 23) + (rapid ? 6 * stride ** 2 : 0)
  const rise = act === 'breathing' ? pulse(t, 0, 2) : 0
  const shrug = joy * (jump ? flight : 0.5 + 0.5 * beat)
  const spring = pulse(t, 0.22, 0.62) - 0.6 * pulse(t, 1.58, 1.94)
  const wiggle = salute * sin((t - 0.37) * tau * (act === 'goodbye' ? 1.55 : 1.07))
  const sway = 2.3 * sin(b * 1.71) + 4.5 * stride - 5 * salute + 6 * gaze + joy * 3 * beat
  const wink =
    act === 'blink' ? pulse(t, 0.8, 1.2) : still ? 0 : pulse((b + 1.28) % 4.79, 3.94, 4.24)
  const rig = {
    flick: reply + 0.22 * delay,
    breath,
    sparkle: still ? 0 : pulse((b + 1.1) % 7.4, 4.34, 5.16),
    lift,
    sway,
    wiggle,
    salute,
    reach,
    clap,
    rise,
    compress,
    flight,
    follow:
      0.09 * sin(b * 2.47 - 0.48) * (still ? 0 : 1) +
      0.17 * stride +
      0.18 * spring * (wave || happy ? 1 : 0) +
      0.24 * compress -
      0.12 * flight,
    bob:
      -2.25 * breath -
      5 * stride ** 2 +
      sit * 21 +
      10 * compress -
      4 * shrug -
      7 * surprised -
      8 * rise +
      (wave || happy || show ? 3 * ready - 2 * settle : 0) +
      1.8 * reach,
    tilt:
      0.024 * sin(b * 1.94) +
      stride * 0.064 +
      peek * 0.082 * p +
      (think ? -0.122 * p : 0) +
      (wave ? -0.105 * salute + 0.04 * wiggle + 0.05 * ready : 0) +
      0.095 * joy * beat +
      surprised * 0.063,
    gaze,
    chin:
      p * (down ? 6 : think ? -4 : talk ? 1.9 * sin(12 * t) : 0) +
      2.3 * compress -
      2.6 * flight +
      2.6 * reach,
    eyeY: down ? p : think ? -0.78 * p : -0.55 * flight,
    wink: Math.max(wink, joy * pulse(t, 1.13, 1.52)),
    joy,
    surprised,
    sit,
    stride,
    brow: think ? p : 0,
    mouth: talk
      ? p * (0.55 + 0.36 * sin(17 * t))
      : surprised * 0.93 +
        p * (wave ? 0.38 : act === 'smile' ? 0.53 : happy ? 0.76 : clap ? 0.34 : 0),
    width: 1 - 0.49 * surprised,
    wag:
      0.12 * sin(b * 2.13) +
      salute * (0.07 + 0.16 * sin(7 * t)) +
      0.22 * joy * sin(10 * t) -
      0.12 * compress +
      0.09 * flight,
    ear:
      0.043 * sin(b * 2.1) +
      0.12 * surprised +
      0.12 * compress -
      0.1 * flight +
      0.064 * joy * sin(12 * t),
    twitch,
    left: 0.3 + 0.047 * breath - stride * 0.61,
    right: 0.3 - 0.047 * breath + stride * 0.61,
    offer: 0,
    point: show ? (peek < 0 ? -p : p) : 0,
    drive: act === 'drive' ? smooth(t / 2) : 0,
  }
  if (wave) rig.right += salute * (1.81 + 0.34 * beat)
  if (think) rig.left -= p * 2.7
  if (talk) rig.right += p * (0.62 + 0.35 * sin(6 * t))
  if (show) rig[peek < 0 ? 'left' : 'right'] += p * (down ? 0.16 : hint ? 1.01 : 1.31)
  if (happy || surprised) {
    const sweep =
      joy * (jump ? 1.46 + 0.53 * flight - 0.81 * compress : 1.17 + 0.23 * beat) + 1.14 * surprised
    rig.left += sweep
    rig.right += sweep
  }
  if (clap) {
    const fold = 0.4 * clap + 0.7 * reach
    rig.left -= fold
    rig.right -= fold
  }
  // Anticipation, contact and recovery are sampled from the same clock as the limbs.
  // Each silhouette has a different centre of motion. Feet stay planted for ordinary praise.
  switch (id) {
    case 'luchik':
      rig.wag += 0.21 * reply + 0.05 * delay
      rig.sway -= 4 * reply
      rig.ear += 0.08 * reply
      break
    case 'tosha':
      rig.tilt += 0.077 * reply
      rig.bob += 9 * reply
      rig.right += 0.28 * reply
      break
    case 'sonya':
      rig.chin += 6 * reply
      rig.tilt -= 0.11 * reply
      rig.left += joy * 0.34 * sin(8 * t)
      rig.right += joy * 0.34 * sin(8 * t)
      break
    case 'plyusha':
      rig.sway += 8 * reply
      rig.left -= 0.61 * joy
      rig.chin += 4.5 * reply
      break
    case 'pryg':
      rig.ear += 0.15 * reply + 0.09 * delay
      rig.bob -= 6 * reply
      rig.follow += 0.18 * reply
      break
    case 'bip':
      rig.tilt += 0.12 * reply
      rig.sway += 5 * reply
      rig.left += 0.37 * reply
      break
    case 'murchik':
      rig.wag -= 0.24 * reply + 0.08 * delay
      rig.tilt -= 0.13 * reply
      rig.left += 0.45 * joy
      break
    case 'shurshik':
      rig.chin += 7 * reply
      rig.bob += 4 * reply
      rig.left -= 0.86 * joy
      break
    case 'iskorka':
      rig.follow += 0.23 * reply
      rig.wag += 0.14 * reply
      rig.sway += 6 * joy * sin(6 * t)
      rig.tilt += 0.09 * reply
      break
    case 'ponya':
      rig.tilt -= 0.085 * reply
      rig.clap += 0.86 * joy
      rig.reach += joy * (0.74 + 0.23 * nod)
      rig.chin += 4 * reply
      break
  }
  return rig
}
export const palmX = 126
export type Pose = ReturnType<typeof pose>
export function shadow(c: Paper, id: GuideId, rig: Pose) {
  const { oval, at, glow } = pen(c)
  const k = 1 - rig.lift * 0.008
  at(0, 1, 0, (id === 'tosha' ? 165 : 99) * k, 14 * k, () => {
    oval(0, 0, 1, 1, glow(0, 0, 1, '#512c4c57', '#67344536', '#6a364800'))
  })
  if (id !== 'tosha')
    for (const s of [-1, 1])
      oval(
        (31 + 11 * rig.sit) * s,
        1,
        22 * k,
        4.8 * k,
        rig.lift > 1 || s * rig.stride > 0.12 ? '#7431500b' : '#74315029',
      )
}
export function drawActor(c: Paper, id: GuideId, rig: Pose, barePaws = false) {
  c.save()
  c.translate(0, -rig.lift)
  const squeeze = 0.045 * rig.compress - 0.016 * rig.flight
  c.scale(1 + squeeze, 1 - squeeze)
  paintCharacter(c, id, rig, barePaws)
  c.restore()
}
function paintCharacter(c: Paper, id: GuideId, rig: Pose, barePaws: boolean) {
  const { oval: e, box: r, at, path: p, line: l, star, flower, wash, glow } = pen(c)
  const [fur, dark, edge, accent, iris] = palettes[id]
  const a = rig,
    fox = id === 'luchik',
    owl = id === 'sonya',
    bear = id === 'plyusha',
    rabbit = id === 'pryg',
    bot = id === 'bip',
    cat = id === 'murchik',
    hedge = id === 'shurshik',
    squirrel = id === 'iskorka',
    panda = id === 'ponya'
  const outline = 4
  const sides = [-1, 1]
  const eyeInk = '#352339'
  const light = fox
    ? '#ffd578'
    : owl
      ? '#edc6ff'
      : bear
        ? '#ffcb81'
        : cat
          ? '#e6dbff'
          : squirrel
            ? '#ffc263'
            : hedge
              ? '#ffcb77'
              : id === 'tosha'
                ? '#94ffd9'
                : '#fffef6'
  const shade = panda ? '#e7c4b7' : rabbit ? '#dfbcd2' : hedge ? '#df8b58' : dark
  const bodyTone = panda ? '#635575' : bot ? '#6ef1dc' : bear ? '#77c7f4' : light
  const velvet = wash(
    -49,
    104,
    bodyTone,
    panda ? '#403950' : bot ? '#229d9d' : bear ? '#4585ca' : fur,
    panda ? '#262234' : bot ? '#1b577b' : bear ? '#2c5295' : dark,
  )
  function mirror(s: number, fn: () => void) {
    at(0, 0, 0, s, 1, fn)
  }
  function blush(x: number, y: number, size: number) {
    at(x, y, 0, size, size * 0.66, () => {
      e(0, 0, 23, 23, glow(0, 0, 23, '#ff7979f2', '#ff8e8597', '#ff889000'))
      e(-3, -4, 5, 1.9, '#fff8dfa0', '', 0, -0.15)
      e(8, 0, 1.9, 2.6, '#fff3cea8')
    })
  }
  function eyes(s: number, x: number, y: number, scale = 1) {
    at(x * s, y, 0, scale, scale, () => {
      if (panda) e(0, 2, 30, 35, wash(-30, 62, '#32233c', '#594464'), '', 0, -s * 0.46)
      if (owl) {
        e(0, 1, 35, 35, '#ffffeb', '#195360', 5)
        e(0, 1, 34, 34, '', '#ffc64d', 3.4)
        l('M-26 -15Q-18 -31 -1 -30', '#ffffd7', 2.4)
      }
      const blink = a.wink,
        joy = a.joy,
        lift = 3.3 * a.surprised,
        dx = 4.8 * a.gaze - s * 1.0,
        dy = a.eyeY * 4.5 - 1,
        h = 23 + lift - 1.8 * joy,
        open = 1 - blink,
        y0 = 3 - joy * 5,
        bend = blink * (8 - 17 * joy),
        top = y0 - 1.37 * (h + 2) * open + bend,
        bottom = y0 + 1.33 * (h - 2) * open + bend
      const lid = 'M-19.6 1C-19 ' + top + ' 19 ' + top + ' 19.6 1'
      if (blink < 0.986) {
        const aperture = lid + 'C19 ' + bottom + ' -19 ' + bottom + ' -19.6 1Z'
        p(aperture, wash(-20, 42, '#d9cbde', '#fffefa', '#fff2e2'), eyeInk, 3)
        c.save()
        c.clip(new Path2D(aperture))
        const tint =
          owl || cat || bot || id === 'tosha' ? '#8effde' : rabbit || panda ? '#e3bbff' : '#ffd57c'
        e(dx, dy + 0.4, 15.8, 19.7, wash(-19, 38, eyeInk, iris, iris, tint), eyeInk, 2.3)
        e(dx, dy - 2, 12.6, 15.2, glow(dx, dy - 5, 20, '#22192c', '#30203c', '#543154'))
        e(dx, dy - 7, 11.6, 6.5, '#bed7ff29')
        l('M-10 11Q0 19 10 11', '#ffefb636', 2.5)
        e(dx + 8, dy + 9, 4.7, 2, '#ffe6c458', '', 0, -0.65)
        e(dx - 5.3, dy - 8.5, 5.4, 5.4, '#fff')
        star(dx + 5.1, dy - 3.1, 3.4 + 2.6 * a.sparkle + 1.7 * joy, '#fff9f1', 4, 0.38)
        e(dx + 4.5, dy + 13, 4.8, 1.7, '#fff6ceaa', '', 0, -0.34)
        c.restore()
      }
      l(lid, eyeInk, blink > 0.91 ? 4.3 : 3.6)
      if (owl || squirrel || panda || cat) mirror(s, () => l('M18 -1q6 -1 8 -6', eyeInk, 3.5))
      if (owl && a.sparkle > 0) star(-22, -21, a.sparkle * 8, '#fff', 4, 0.28)
      if (!owl)
        at(
          0,
          -31 - 6 * a.surprised + 2.4 * joy + 4 * a.brow * s,
          0.125 * s + 0.22 * a.tilt - 0.13 * a.brow,
          1,
          1,
          () => l('M-9 1Q-3 -5 10 -1', panda ? '#9c786e' : edge, 3.8),
        )
    })
  }
  function smile(y: number) {
    at(0, y, 0, a.width, 1, () => {
      const amount = Math.min(1, Math.max(0, a.mouth))
      const half = 14 + 4 * amount - 7 * a.surprised
      const h = 6 + amount * 18 - a.joy * 2
      const lip = 'M' + -half + ' 0Q0 ' + (10 - 8 * amount - 12 * a.surprised) + ' ' + half + ' 0'
      if (amount > 0.03) {
        const d =
          lip + ' C' + (half - 1) + ' ' + h + ' ' + (1 - half) + ' ' + h + ' ' + -half + ' 0Z'
        p(d, wash(0, h, '#491e37', '#9e374a'))
        c.save()
        c.clip(new Path2D(d))
        e(0, h * 0.84, 12, h * 0.42, '#ff8998')
        e(-3, h * 0.47, 5, 1.5, '#ffb2b3')
        if (rabbit || squirrel) r(-5, -2, 10, 9, 2, '#fffefa')
        c.restore()
        l(d, eyeInk, 2.9)
      } else l(lip, eyeInk, 3.6)
    })
  }
  function wheel(x: number, y: number, size: number) {
    at(x, y, -a.drive * tau * Math.round(2 / size), size, size, () => {
      for (let i = 0; i < 12; i++)
        at(0, 0, (i * tau) / 12, 1, 1, () => r(-10, -45, 20, 17, 4, '#2f364f'))
      e(0, 0, 40, 40, '#4a5269', '#30364a', 4)
      e(0, 0, 33, 33, '', '#798796', 2)
      e(0, 0, 28, 28, glow(-4, -8, 33, '#fff6b5', sun, '#fb9433'), ink, 3.5)
      e(0, 0, 19, 19, '#f29640')
      for (let i = 0; i < 5; i++) e(14 * cos((i * tau) / 5), 14 * sin((i * tau) / 5), 3, 3, cream)
      e(0, 0, 8, 8, teal, edge)
    })
  }
  function tractor() {
    const roll = a.drive
    const bounce = sin(roll * 8 * PI)
    c.translate(-13 * sin(PI * roll), 0)
    r(68, -92, 76, 65, 12, '#b86541', ink, 4)
    r(66, -75, 79, 14, 6, sun, ink)
    at(0, -2 * sin(PI * roll), 0, 1, 1, () => {
      at(73, -134 + bounce * 1.9, a.tilt * 0.35 + 0.025 * bounce, 1, 1, () => {
        r(3, -13, 70, 64, 10, wash(-12, 60, '#ffcd86', '#d97945', '#a84732'), ink, 4)
        l('M7 16H69M7 34H69', '#9f4132', 2)
        l('M16 9V43M58 9V43', '#ffbf69', 6)
        for (const n of [0, 1, 2]) {
          e(23 + 17 * n, -14 - (n % 2) * 8, 14, 14, [coral, '#ffb635', '#81b34e'][n], ink, 2.5)
          l(`M${23 + 17 * n} ${-24 - (n % 2) * 8}l4 -10`, '#52824c', 5)
        }
        r(3, -14, 75, 14, 6, sun, ink)
      })
      r(-96, -86, 193, 49, 16, dark, edge, 5)
      at(-13 + a.sway, -85 + a.bob * 0.56 + 2 * bounce, a.tilt * 0.7 + 0.018 * bounce, 1, 1, () => {
        at(82, -59, 0.29 + (a.right - 0.3) * 0.26 + a.wiggle * 0.14, 1, 1, () => {
          r(-9, -91, 18, 99, 7, '#668699', '#284663', 4)
          r(-15, -92, 30, 21, 7, '#bad9d9', '#284663', 4)
          l('M3 -49V-15', '#c8e4e6', 3)
          at(0, -84, 0.28 * a.breath + 0.7 * a.flick + a.drive * tau * 2, 1.1, 1.1, () => {
            for (let i = 0; i < 4; i++)
              at(0, 0, (i * Math.PI) / 2, 1, 1, () =>
                p('M0 0L-6 -19Q5 -25 14 -16L7 -1Z', i % 2 ? coral : '#ffde77', edge, 2),
              )
            e(0, 0, 6, 6, cream, edge, 2)
          })
        })
        r(-78, -156, 149, 151, 22, wash(-154, 139, light, fur, dark), edge, 5)
        r(-65, -146, 122, 105, 22, wash(-146, 105, '#6eb9c8', '#b6edec', '#e5fff1'), edge, 4)
        p('M-54 -140H-21L-59 -99V-126Z M-13 -139H-2L-59 -80V-93Z', '#fff')
        at(a.gaze * 3, a.eyeY * 1.6, 0, 1, 1, () => {
          eyes(-1, 28, -103, 0.94)
          eyes(1, 28, -103, 0.94)
          for (const s of sides) blush(s * 42, -77, 0.65)
          smile(-76)
        })
        r(-88, -174, 166, 32, 15, wash(-174, 32, '#fff1a6', sun, '#f49036'), ink, 5)
        l('M-72 -164L60 -164', '#fff2b1', 5)
        for (const s of sides) {
          e(-6 + s * 67, -157, 4, 4, cream, '#c96b28', 1.5)
          l('M' + (-6 + s * 44) + ' -158h15', '#ef9232', 3)
        }
        e(-7, -156, 17, 17, teal, edge)
        star(-7, -156, 12, cream)
        r(-96, -50, 175, 58, 17, wash(-50, 58, '#acffe4', fur, dark), edge, 4)
        r(-46, -42, 79, 31, 10, dark, edge, 3)
        for (let x = -33; x <= 21; x += 11) l(`M${x} -34v15`, '#a4e6cb', 3)
        for (const s of sides) {
          if (a.joy) e(-6 + 60 * s, -26, 27, 27, glow(-6 + 60 * s, -26, 27, '#fff4ad', '#ffe95000'))
          e(-6 + 60 * s, -26, 15, 15, sun, edge)
          e(-7 + 60 * s, -28, 10, 10, cream)
          e(-10 + 60 * s, -31, 5, 4, '#fff')
        }
        r(-91, 2, 172, 17, 8, sun, ink)
      })
    })
    wheel(-83, -43, 0.96)
    wheel(61, -49, 1.09)
    wheel(132, -28, 0.61)
  }
  if (id === 'tosha') {
    tractor()
    return
  }
  const body = panda ? dark : bot ? '#1c9d9b' : bear ? accent : fur
  if (fox || cat || squirrel) {
    const swish = -0.7 * a.wag - a.follow * 0.4
    const turn = cat ? swish : 0.07 + 0.21 * Math.tanh(swish * 1.9)
    at(-36 + a.sway * 0.44, -45 + a.bob, turn, cat ? 1 : 0.9, 1, () => {
      if (cat) {
        l('M5 2 C-98 26 -102 -43 -77 -57 Q-53 -73 -53 -44', edge, 27)
        l('M5 2 C-98 26 -102 -43 -77 -57 Q-53 -73 -53 -44', fur, 20)
        l('M-81 -18l15 -6M-64 2l11 -10M-90 -39l20 2', dark, 8)
        l('M-88 -50Q-71 -70 -59 -48', '#faebcf', 13)
        l('M-42 0Q-62 -1 -74 -18', '#fff8fa75', 3)
      } else if (fox) {
        p(
          'M5 0Q-70 29 -104 -47Q-116 -74 -112 -112 Q-94 -91 -75 -91C-21 -86 -50 -38 5 -42Z',
          wash(-93, 105, light, fur, dark),
          edge,
          4,
        )
        p('M-110 -106 Q-94 -88 -76 -89 L-90 -70 -73 -67 -85 -48 -103 -48Q-114 -76 -110 -106', cream)
        l('M-88 -26Q-65 -4 -42 -5', dark, 5)
        p('M-98 -81Q-60 -86 -45 -52L-63 -63L-57 -50Q-75 -72 -98 -81', '#ffdb8d')
        l('M-108 -92Q-112 -73 -104 -59', '#fffef9', 4)
      } else {
        p(
          'M0 2C-103 38 -149 -62 -115 -136 C-82 -199 -16 -157 -40 -113C-60 -85 -64 -140 -74 -108Q-82 -73 -32 -54Q-12 -46 0 2',
          wash(-158, 161, light, fur, dark),
          edge,
          5,
        )
        l('M-15 -11C-106 1 -138 -131 -72 -149', '#ffb456', 12)
        l('M-38 -26Q-80 -43 -84 -92', dark, 7)
        l('M-110 -130Q-87 -166 -56 -145M-102 -64Q-96 -40 -77 -30', '#fff1ae97', 6)
      }
    })
  }
  for (const s of sides) {
    mirror(s, () => {
      const step = Math.max(0, s * a.stride)
      const x = 27 + 11 * a.sit + step * 6 + s * a.sway * 0.25
      const y = -18 - 13 * step - 5 * a.flight
      const leg =
        'M' +
        (23 + s * a.sway * 0.65) +
        ' ' +
        (-54 + a.bob) +
        ' Q' +
        (x + 7 * a.sit) +
        ' ' +
        (y - 23) +
        ' ' +
        x +
        ' ' +
        y
      l(leg, edge, 33)
      l(leg, body, 25)
      at(x, y, -step * 0.28 - 0.15 * a.flight, 1 + a.sit * 0.08, 1 + 0.31 * a.sit, () => {
        const boot = (rabbit && !barePaws) || bot
        const paw = boot ? accent : owl ? '#ffb745' : panda ? dark : fur
        e(
          4,
          1,
          23,
          15,
          wash(
            -14,
            30,
            boot ? '#ffe3ad' : panda ? '#765973' : light,
            paw,
            paw,
            boot ? edge : panda ? '#2e253c' : shade,
          ),
          edge,
          outline,
        )
        if (boot) {
          l('M-14 8Q6 14 23 6', cream, 5)
          l('M0 -10l-2 5M7 -9l-2 4', cream, 2.4)
        } else if (!panda) l('M8 13v-6M17 11v-5', edge, 2)
      })
    })
  }
  at(
    a.sway * 0.57,
    -86 + a.bob,
    a.tilt * 0.39,
    1 + 0.033 * a.rise + 0.012 * a.breath,
    1 + 0.045 * a.rise,
    () => {
      p('M-31 -49C-60 -21 -64 37 -32 50 Q0 60 32 50 C65 36 59 -22 31 -49Z', velvet, edge, outline)
      l('M-39 21 Q-36 39 -16 42', '#ffefc150', 5)
      if (bot) {
        r(-32, -10, 64, 42, 12, edge, cream)
        for (let i = -2; i <= 2; i++) {
          const bar = 8 + 8 * cos(i * 0.9) + 5 * a.mouth * cos(i) + 2 * a.breath * sin(i)
          r(i * 10 - 3, 22 - bar, 6, bar, 3, i % 2 ? sun : i ? '#69f4de' : '#ff9986')
        }
      } else if (bear || rabbit) {
        r(-35, -23, 70, 59, 17, rabbit ? '#fff9ed' : '#4685ce', edge)
        for (const s of sides) {
          r(26 * s - 6, -40, 12, 44, 6, rabbit ? accent : '#355eae', edge, 2)
          e(26 * s, -5, 5, 5, sun)
        }
        l('M-26 6V19Q-26 30 -15 30H15Q27 30 27 19V6', '#ffffff8a', 2)
        if (rabbit) {
          at(0, 12, 0.4 + a.follow * 0.42, 1, 1, () => {
            l('M-1 -6L-8 -15M0 -6L3 -18M1 -6L9 -13', '#55a257', 5)
            p('M-10 -4Q0 -9 10 -4Q8 8 0 17Q-7 11 -10 -4', '#ff9533', '#ae513a', 2)
            l('M-7 0H0M1 6H5', '#fff6b3', 2)
          })
        } else {
          p('M-17 4H17Q17 31 0 31Q-17 31 -17 4', '#285699')
          e(0, 15, 10, 10, '#ffc858', '#fa9c37', 2)
          for (const s of sides) e(s * 9, 11, 5, 7, cream, '', 0, 0.63 * s)
          l('M-5 11H5M-6 17H6', edge, 3)
        }
      } else {
        e(0, 5, 32, 40, cream)
        if (owl) for (const s of [-0.5, 0.5]) l('M' + (s * 16 - 5) + ' 18q5 10 10 0', '#e9b976', 3)
        if (owl) for (const s of [-1, 0, 1]) l(`M${s * 16 - 5} 5q5 10 10 0`, '#d6a261', 3)
        if (hedge) {
          l('M31 -31L-32 36', '#955039', 9)
          at(-17, 16, -0.12 + a.flick * 0.16, 1, 1, () => {
            r(-24, -6, 49, 36, 9, '#af653d', edge)
            r(-26, -8, 53, 21, 6, wash(-7, 20, '#ffdd83', '#ec8b3c'), edge)
            l('M-18 20H18', '#ffb45d', 2)
            e(0, 11, 10, 10, cream, edge, 2)
            p('M-5 15L4 4L1 13Z', '#d84d4d')
            p('M-5 15L1 13L-4 18Z', teal)
          })
        }
      }
      if (fox) {
        p(
          'M-44 -28Q-34 5 -5 22Q14 11 37 -30Z',
          wash(-26, 48, '#195978', '#138886', '#62d9c2'),
          edge,
        )
        l('M-33 -10Q-20 6 -6 14L14 -2', '#fff3ae', 3)
        at(24, -30, -0.28 + a.wag * 0.55 + a.follow * 0.65, 1, 1, () => {
          p('M-10 0H10Q3 26 17 49L4 46L-6 55Q-18 28 -10 0', accent, edge)
          l('M-10 34L9 30M-9 40L11 36', cream, 3)
        })
        p(
          'M-52 -49Q0 -23 52 -48L49 -24Q0 1 -49 -26Z',
          wash(-39, 26, '#215267', accent, '#50cfb2'),
          edge,
          4,
        )
        l('M-42 -28 Q-14 -17 8 -21', '#fff6ce8c', 2.5)
        e(19, -23, 15, 15, wash(-38, 30, '#ffeb8d', '#dc7338'), edge, 3)
        e(19, -23, 11, 11, accent, edge, 1.8)
        star(19, -23, 10, sun, 8, 0.62)
        e(18, -24, 4, 4, cream)
      }
      if (cat) {
        for (const s of sides)
          mirror(s, () => {
            p('M0 -18L38 -46L50 -16L0 11Z', '#2a70a7', edge)
            l('M4 -1L43 -21M10 2L43 -15', '#fff4ca', 2)
          })
        at(0, -6, 0.18 * a.flick, 1, 1, () => {
          p('M0 0Q-16 15 -14 36L0 27L13 36Q10 11 0 0', coral, '#96383b')
          e(0, 0, 9, 8, sun, edge)
        })
      }
      if (squirrel || panda) {
        const apron = panda ? '#44b8a4' : '#5672ba'
        p(
          'M-22 -37H22L29 1L48 36Q0 61 -48 36L-29 1Z',
          wash(-32, 77, apron, panda ? '#80ddbb' : '#85b7e9', apron),
          edge,
        )
        l('M-40 33Q0 51 40 33', cream, 3)
        if (panda) {
          p('M0 23Q-25 5 -13 0Q-5 -4 0 4Q8 -5 15 1Q24 8 0 23', '#ff7b92', '#b43f68', 2)
          for (const s of sides)
            mirror(s, () => p('M0 -21Q41 -44 36 -14Q29 1 0 -21', '#ff94a8', '#8f485d', 3))
          e(0, -19, 9, 8, sun, edge, 2)
        } else {
          l('M-25 -31L-15 -6M25 -31L15 -6', '#304983', 7)
          e(-15, -5, 4, 4, sun)
          e(15, -5, 4, 4, sun)
          e(1, 16, 21, 13, cream, '#714248', 2.5, -0.22)
          for (const [i, tint] of [coral, '#faac2f', teal].entries())
            e(-11 + 10 * i, 16 - 3 * i, 4, 4, tint)
          e(9, 20, 3, 3, '#4887b8')
        }
      }
      if (owl || bear) {
        p(
          'M0 -22 Q-40 -44 -30 -10Q-24 3 0 -17Q34 6 32 -25Q31 -43 0 -22',
          owl ? accent : coral,
          edge,
        )
        e(0, -20, 10, 9, sun, edge)
        l('M-26 -20L-15 -19M26 -20L15 -19', '#fffbcca1', 2.5)
        e(-3, -23, 4, 2.5, cream)
      }
    },
  )

  function hand(s: number) {
    const angle = s > 0 ? a.right : a.left
    const salute = s > 0 ? a.salute : 0,
      hold = s > 0 ? a.offer : 0
    const point = Math.max(0, s * a.point)
    const blend = (x: number, y: number, w: number) => x + (y - x) * w
    mirror(s, () => {
      const start = 41 + s * a.sway * 0.5,
        shoulder = -108 + a.bob
      const up = smooth((angle - 1.5) / 0.55)
      let x = start + sin(angle) * 53 + up * 24
      let y = shoulder + cos(angle) * 54
      x = blend(x, 116 + 14 * a.wiggle, salute)
      y = blend(y, shoulder - 37 + 7 * a.wiggle, salute)
      x = blend(x, start + sin(angle) * 74, point)
      y = blend(y, shoulder + cos(angle) * 71, point)
      x = blend(x, 39 - 22 * a.reach, a.clap)
      y = blend(y, shoulder + 13 + 6 * (1 - a.reach), a.clap)
      x = blend(x, palmX, hold)
      y = blend(y, shoulder - 13, hold)
      const elbow = (start + x) / 2 + 13 + 12 * a.reach
      const bend =
        (shoulder + y) / 2 + 8 + salute * 27 + hold * 25 + a.brow * (s < 0 ? 29 : 0) + 26 * a.clap
      const under = bot ? '#208588' : panda ? '#2e253c' : rabbit ? '#d5b6c6' : dark
      const limb = bot ? '#55c9b7' : panda ? dark : fur
      const path = 'M' + start + ' ' + shoulder + ' Q' + elbow + ' ' + bend + ' ' + x + ' ' + y
      l(path, edge, owl ? 37 : 32)
      l(path, under, owl ? 30 : 25)
      l(path, owl ? dark : limb, owl ? 24 : 20)
      if (bot || squirrel)
        at((x + elbow) * 0.5, (y + bend) * 0.5, Math.atan2(bend - y, elbow - x), 1, 1, () => {
          r(-6, -16, 14, 32, 5, accent, edge, 2)
          l('M0 -12V10', sun, 2.5)
        })
      const turn = blend(-angle * 0.72, -2.65 + 0.52 * a.wiggle, salute) + 0.16 * a.flick
      at(x, y, blend(turn, -1.86, hold), 1, 1, () => {
        if (owl) {
          p(
            'M-16 -10 Q3 -25 18 -12 Q26 10 0 28 Q-21 15 -16 -10',
            wash(-14, 41, fur, dark, '#573b80'),
            edge,
            3,
          )
          l('M-10 -2Q-6 9 1 2Q6 8 12 -1M-6 10Q0 17 6 10', '#f6d6f6', 2.6)
          l('M-10 -11Q0 -16 12 -10', '#fcdfac', 4)
          return
        }
        const palm = Math.max(hold, salute, a.reach, smooth((angle - 0.65) / 0.64))
        const pad = bot ? '#2b9999' : panda ? '#e4949f' : '#ff9997'
        const mitt = bot ? fur : limb
        if (palm > 0.05) e(15, 0, 7 * palm, 9 * palm, mitt, edge, 3, -0.3)
        const toe = 4 * palm
        p(
          'M-18 -1C-18 -25 15 -26 18 -4Q22 12 12 16Q5 ' + (23 + toe) + ' -6 18 Q-20 17 -18 -1',
          glow(
            -6,
            -9,
            30,
            bot ? '#fffdf1' : panda ? '#705975' : light,
            mitt,
            bot ? '#ffbf6a' : under,
          ),
          edge,
          3.5,
        )
        c.globalAlpha *= 1 - palm
        l('M-6 16l-1 -6M4 17l1 -6', panda ? '#aaa0ac' : edge, 2)
        c.globalAlpha = 1
        if (palm > 0) {
          c.globalAlpha = palm
          e(0, -3, 9, 7.5, pad, '#75364862', 1.6)
          for (const dx of [-9, 0, 9])
            e(dx, 11 - Math.abs(dx) * 0.37, 3.35, 3.5, pad, '#75364862', 1.1)
          e(-3, -6, 3, 1.4, '#fff9eda0')
        }
      })
    })
  }
  for (const s of sides) if (s > 0 || a.left >= -1.4) hand(s)
  at(a.sway + a.gaze * 3, -192 + a.bob + a.chin, a.tilt, 1, 1, () => {
    if (hedge) {
      at(0, -6, 0.048 * a.flick, 1, 1, () => {
        star(0, 0, 112, wash(-105, 200, '#cb7645', '#8e4634', '#602e37'), 18, 0.86, edge)
        at(0, 0, 0.18, 1, 1, () => star(0, 0, 98, '#af5938', 18, 0.84))
        for (let i = 0; i < 18; i++) {
          at(0, 0, (i * tau) / 18, 1, 1, () => {
            p('M-7 -91L0 -106L1 -99L8 -88Z', '#ffc66c99')
            l('M-4 -83L-1 -91', '#ffcc9280', 3)
          })
        }
      })
    }
    for (const s of sides)
      mirror(s, () =>
        at(
          59,
          -41,
          0.12 + a.ear + 0.4 * a.follow * s + a.twitch * (s > 0 ? 0.13 : -0.08),
          1,
          1,
          () => {
            if (bot) {
              r(22, 15, 25, 66, 11, sun, edge, 4)
              r(37, 26, 16, 44, 7, wash(26, 44, '#80eff6', '#5aa3cd', '#655098'), edge)
              l('M44 35V50', '#fff5d8', 3)
            } else if (bear || panda || hedge) {
              e(11, -14, 30, 30, panda ? dark : fur, edge, 4)
              e(11, -13, 18, 18, panda ? '#655777' : '#ef9782')
            } else if (rabbit) {
              at(-19, 1, 0.14 + a.flick * (s > 0 ? 0.22 : -0.17), 1, 1, () => {
                e(0, -33, 22, 68, glow(-7, -72, 92, light, fur, shade), edge, 4)
                e(0, -38, 12, 49, wash(-83, 79, '#f68fa3', '#ffbcab', '#ffe9c7'))
                l('M-5 -62Q-6 -74 -2 -79', '#ffe9da', 3.4)
              })
            } else if (owl) {
              p('M-51 9 Q-1 -7 18 -47 Q36 -3 19 37Z', dark, edge, 4)
              l('M-11 3Q7 -2 13 -20', '#d8aedf', 5)
            } else {
              p(
                'M-47 -4 Q-12 -53 19 -65 Q28 -68 30 -53Q40 10 12 44Z',
                wash(-65, 95, light, fur, dark),
                edge,
                4,
              )
              p('M-25 -3Q-4 -36 17 -46Q25 -22 12 22Z', cat ? '#ffaba7' : cream, edge, 2.5)
              p('M-9 -12L9 -34 14 -10Z', cat ? '#f58ba1' : '#ffb183')
              p('M-7 -6L0 -27 4 -18 14 -29 13 -13 25 -17 17 -3Z', cream)
              if (squirrel) p('M10 -62l-6 -19 16 13 7 -5 1 23', dark, edge)
            }
          },
        ),
      )
    if (bot) {
      at(0, -70, a.follow + a.tilt * -1.1 + 0.32 * a.flick, 1, 1, () => {
        l('M0 0V-35', edge, 7)
        star(0, -35, 16 + 2 * a.joy, wash(-49, 28, '#fffca4', sun, '#f37539'), 5, 0.64, edge)
        e(-3, -38, 4, 4, cream)
      })
      r(-94, -77, 188, 149, 41, wash(-77, 149, '#fffff7', fur, '#ffbf62'), edge, 5)
      r(-80, -55, 160, 106, 32, wash(-55, 106, '#5cbec6', '#b7f0e5', '#e2ffed'), edge, 4)
      l('M-64 -28Q-61 -44 -41 -44H12', '#ffffffa0', 5)
      l('M47 41Q70 41 70 24', '#4aafc86e', 4)
      for (let i = -1; i <= 1; i++) r(i * 13 - 3, -68, 7, 8, 3, accent)
    } else {
      const colour = hedge ? '#ffd793' : fur
      const head =
        fox || squirrel
          ? 'M-85 -9 C-84 -102 84 -102 85 -9 Q87 8 98 15L90 17L95 27C85 51 44 72 0 72C-45 72 -85 51 -95 27L-90 17L-98 15Q-87 8 -85 -9Z'
          : 'M-86 -7 C-86 -102 86 -102 86 -7 C106 37 68 72 0 72 C-68 72 -106 37 -86 -7Z'
      p(head, glow(-25, -36, 129, light, colour, colour, shade), edge, 4.6)
      l('M-77 -30 Q-66 -59 -33 -65', '#fff7cd8c', 4)
      l('M-67 -34L-64 -40', '#fffaf18c', 3)
      if (!owl)
        for (const s of sides)
          mirror(s, () => {
            l('M69 -14L75 -20M74 -5L80 -9', '#fff3ca7a', 3.5)
            l('M21 58Q31 60 44 53', '#fffcdf60', 3)
          })
      if (owl)
        for (const i of [-1, 0, 1])
          at(i * 18, -60 + 5 * Math.abs(i), 0.19 * i, 1, 1, () =>
            p('M-6 0Q0 -4 6 0Q1 22 -6 0', '#ffe3ad'),
          )
      if (panda || bear || hedge)
        for (const i of [-1, 0, 1])
          at(i * 9, -50 + Math.abs(i) * 5, 0.2 * i, 1, 1, () => l('M-2 -4L0 2', '#fff1bba3', 3))
      if (fox || squirrel || cat) {
        const mask = cat
          ? 'M-88 12Q-67 8 -50 21Q-20 33 0 18Q20 33 50 21Q67 8 88 12C89 48 57 69 0 69 C-57 69 -89 48 -88 12'
          : 'M-91 19 Q-74 8 -57 17 Q-34 27 -20 19 Q0 6 20 19 Q34 27 57 17 Q74 8 91 19 L85 21 L90 26 C78 51 38 69 0 69 C-38 69 -78 51 -90 26 L-85 21Z'
        p(mask, wash(11, 62, '#fffdf3', '#fff1d7', '#ffd0a2'))
        if (fox || squirrel)
          for (const s of sides) mirror(s, () => l('M48 -27Q59 -35 67 -24', '#fff1caaf', 5))
        if (cat)
          for (let i = -1; i <= 1; i++)
            at(i * 24, -64, i * 0.18, 1, 1, () => p('M-7 0 Q0 45 7 0Z', dark))
        else
          at(0, -61, a.follow * 0.55, 1, 1, () => {
            p(
              'M-24 3 Q-35 -21 -12 -26L-13 -14Q-3 -31 14 -26L8 -18Q31 -23 31 0',
              wash(-24, 30, light, fur),
              edge,
              3.5,
            )
            l('M-21 -10Q-20 -17 -16 -18', '#fff4af', 3)
          })
      } else if (owl) {
        for (const s of sides) e(38 * s, 1, 48, 55, '#ffddae')
        e(0, 32, 48, 32, cream)
      } else if (bear || hedge || rabbit || panda)
        e(0, 32, 39, 32, wash(3, 65, '#fffef8', '#fff2df', bear || hedge ? '#ffc685' : '#ffeddd'))
      if (rabbit) {
        p(
          'M-68 -41Q-87 -58 -37 -63L43 -61Q80 -57 72 -42Q0 -52 -68 -41',
          wash(-62, 23, '#ffaf74', accent),
          edge,
        )
        p('M-62 -43Q-88 -33 -83 -31 Q-46 -27 54 -41Q3 -56 -62 -43', coral, edge)
        l('M-53 -53Q-22 -58 14 -54M-66 -35L-24 -38', '#fff0b2', 3)
        star(47, -53, 11, sun)
      }
      if (cat) {
        at(-6, -63, -0.16 + a.flick * 0.055, 1, 1, () => {
          p(
            'M-48 -3Q-81 -41 -26 -37Q16 -56 50 -31Q67 -20 44 -2Z',
            wash(-40, 42, '#fffffa', '#fff6db', '#e7bca4'),
            edge,
            3.5,
          )
          p('M-48 -8Q-4 -18 48 -8L45 6Q-1 -3 -46 6Z', '#346da5', edge, 3)
          l('M-38 -17Q-50 -24 -39 -28M-18 -31Q-8 -40 9 -38', '#fff', 4)
          e(0, -12, 15, 15, '#28497b', sun, 2.8)
          e(0, -19, 3, 3, '', cream, 2.6)
          l('M0 -17V-4M-8 -11Q0 2 8 -11M-5 -14H5', cream, 2.6)
        })
      }
      if (owl) {
        at(-9, -65, -0.065 + 0.075 * a.flick, 1, 1, () => {
          p('M-43 -17Q-9 -5 41 -14L38 7Q0 -6 -40 9Z', '#494084', edge)
          p('M-81 -22L-6 -43L79 -24L0 -4Z', wash(-42, 38, '#7b71b7', '#3a3170'), '#392a65', 4)
          l('M-1 -23L-58 -14L-63 5', sun, 3.6)
          e(0, -23, 6, 4, sun)
          at(-63, 4, 0.32 * a.flick - a.tilt, 1, 1, () => {
            p('M-2 0L-11 23Q1 29 10 23L2 0Z', wash(0, 24, '#f59934', '#ffdf71'), '#87452a', 2)
            e(0, 1, 5, 5, sun, edge, 2)
            l('M-1 8L-3 20', cream, 2)
          })
        })
      }
      if (bear) {
        at(0, -60, -0.12, 1, 1, () => {
          p(
            'M-72 1 Q-74 -41 3 -39 Q69 -41 72 4Z',
            wash(-39, 44, '#82d7ff', accent, '#255392'),
            edge,
            4,
          )
          l('M3 -36Q-17 -21 -18 0M3 -36Q39 -21 36 0', '#84c8eb', 3)
          e(3, -40, 8, 6, sun, edge)
          p('M-70 3Q-43 -9 58 0Q32 17 -70 9Z', '#345897', edge, 3)
          star(1, -16, 13, sun, 5, 0.55, edge)
          l('M-56 3Q-31 3 -6 7', '#93e2fb', 2.3)
        })
      }
      if (panda || squirrel || hedge) {
        const y = hedge ? -75 : -58
        at(49, y, 0.37 + 0.55 * a.follow + 0.19 * a.flick, 1, 1, () => {
          e(-18, -7, 20, 8, '#58a370', edge, 2, 0.28)
          e(7, -15, 9, 18, '#76b45c', edge, 2, 0.64)
          if (hedge) {
            e(-9, 1, 10, 11, coral, edge)
            e(8, 1, 10, 11, '#f24552', edge)
            e(-12, -2, 3, 2, cream)
            e(5, -2, 3, 2, cream)
          } else {
            if (squirrel) {
              l('M-16 10L-37 -17', '#713c29', 7)
              l('M-35 -16L-45 -24', sun, 9)
              p('M-48 -18Q-62 -19 -64 -40Q-58 -35 -49 -34Q-40 -30 -42 -24Z', '#5ccbc9', edge, 2.3)
            }
            if (panda) {
              p('M-11 2L-21 29L-8 24L-3 31L4 7', '#f782a0', edge, 2.2)
              flower(-1, 0, 23, '#d95787')
            }
            flower(0, 0, 19, panda ? '#fa97b7' : '#fff5e0')
            flower(22, 9, 11, panda ? '#ffcd68' : '#ffb4ae')
            e(-2, -2, 3, 2, cream)
          }
        })
      }
    }
    at(a.gaze * 3.4, a.eyeY * 1.7, 0, 1, 1, () => {
      for (const s of sides) {
        eyes(s, owl ? 38 : bot ? 36 : 39, 0, owl ? 1.03 : 1)
        blush(s * (owl ? 67 : 61), owl ? 31 : 26, owl ? 0.72 : 0.94)
        if (fox || squirrel || hedge)
          for (const z of [0, 1, 2]) e(s * (45 + z * 7), 34 - (z % 2) * 4, 1.7, 1.6, '#b9594b8f')
        if (cat) mirror(s, () => l('M66 23L98 14M68 31L102 32M65 38L91 48', edge, 2.5))
        if (owl) mirror(s, () => l('M69 -9L85 -17', teal, 5))
      }
      if (!bot) {
        if (owl) {
          l('M-4 2Q0 -3 4 2', '#ab6934', 3.5)
          p('M-10 21Q0 12 10 21Q6 34 0 34Q-6 34 -10 21', sun, ink, 2.6)
        } else {
          p(
            'M-11 21C-13 11 13 11 11 21Q0 38 -11 21',
            cat || rabbit ? '#da777a' : eyeInk,
            eyeInk,
            2.5,
          )
          e(-3, 18, 4, 2, '#ffffffad')
        }
      }
      smile(bot ? 24 : owl ? 35 : 34)
    })
  })
  if (a.left < -1.4) hand(-1)
}
