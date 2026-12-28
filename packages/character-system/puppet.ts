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
  const show =
    act === 'point_right' || act === 'point_left' || act === 'point_down' || act === 'give_hint'
  const direction = act.endsWith('left') ? -1 : 1
  const think = act === 'think'
  const walk = act === 'walk' || act === 'run'
  const look = act.startsWith('look_')
  const down = act === 'look_at_object' || act === 'point_down'
  const talk = act === 'talk'
  const b = still ? 0 : time * speed
  const p = t < 0.42 ? smooth(t / 0.42) : smooth((2 - t) / 0.38)
  const speedup = act === 'run' ? 3 : 2
  const stride = walk ? sin(t * PI * speedup) * p : 0
  const sit =
    act === 'sit' ? smooth((t - 0.16) / 1.25) : act === 'stand_up' ? 1 - smooth((t - 0.16) / 1.25) : 0
  const beat = sin((t - 0.26) * tau * (act === 'goodbye' ? 1.48 : 1.15))
  const joy = happy ? p : 0
  const clap = act === 'clap' ? Math.pow(0.5 + 0.5 * cos((t - 2 / 3) * tau * 1.5), 1.75) * p : 0
  const peek = look || show ? direction : think ? -1 : 0
  const k = still ? 0 : sin(b * 2.64)
  const lift = act === 'jump' || act === 'celebrate' ? Math.max(0, 1 - ((t - 0.92) / 0.5) ** 2) : 0
  const squash =
    act === 'jump' || act === 'celebrate' ? pulse(t, 0.1, 0.51) + 0.78 * pulse(t, 1.31, 1.7) : 0
  const surprised = act === 'surprise' ? p : 0
  const hint = act === 'give_hint'
  const wink = act === 'blink' ? pulse(t, 0.73, 1.27) : still ? 0 : pulse((b + 1.25) % 4.37, 3.87, 4.13)
  const rig = {
    lift: 26 * lift,
    bob:
      -2.35 * k -
      6 * Math.abs(stride) +
      sit * 17 +
      8 * squash +
      joy * 4 * sin(t * tau * 1.5) -
      6 * surprised,
    tilt:
      0.024 * sin(b * 1.94) +
      p * (think ? -0.185 : wave ? -0.105 : hint ? 0.115 : happy ? 0.112 * beat : peek * 0.068) +
      stride * 0.06,
    gaze: peek * smooth((t + 0.08) / 0.29) * smooth((2 - t) / 0.25),
    chin: p * (down ? 7 : think ? -6 : talk ? 2 * sin(12 * t) : 0),
    wink,
    joy,
    surprised,
    sit,
    stride,
    mouth: talk
      ? p * (0.55 + 0.36 * sin(17 * t))
      : (wave
          ? 0.32
          : act === 'smile'
            ? 0.51
            : happy
              ? 0.8
              : act === 'clap'
                ? 0.4
                : surprised
                  ? 0.96
                  : 0) * p,
    width: surprised ? 1 - 0.48 * surprised : 1,
    wag: 0.11 * sin(b * 2.13) + p * (wave ? 0.19 * sin(7 * t) : happy ? 0.22 * sin(11 * t) : 0.07),
    ear: 0.06 * sin(b * 2.1) + 0.2 * surprised + 0.09 * joy * sin(12 * t),
    left: 0.3 + 0.045 * k - stride * 0.46,
    right: 0.3 - 0.045 * k + stride * 0.46,
    reach: clap,
    drive: act === 'drive' ? smooth(t / 2) : 0,
  }
  if (wave) rig.right += p * (1.86 + 0.44 * beat)
  if (think) rig.left -= p * 2.7
  if (talk) rig.right += p * (0.56 + 0.38 * sin(6 * t))
  if (show) rig[direction < 0 ? 'left' : 'right'] += p * (down ? 0.25 : hint ? 1.08 : 1.35)
  if (happy || surprised) {
    const a = p * ((act === 'celebrate' ? 1.93 : 1.23) + 0.18 * beat)
    rig.left += a
    rig.right += a
  }
  if (act === 'clap') rig.left = rig.right = 0.3 - p * 0.46 - 0.79 * clap
  if (act === 'breathing') rig.bob -= 10 * pulse(t, 0, 2)
  return rig
}
export type Pose = ReturnType<typeof pose>
export function drawActor(c: Paper, id: GuideId, rig: Pose) {
  c.save()
  c.translate(0, -rig.lift)
  paintCharacter(c, id, rig)
  c.restore()
}
function paintCharacter(c: Paper, id: GuideId, rig: Pose) {
  const { oval: e, box: r, at, path: p, line: l, star, flower, wash } = pen(c)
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
  const eyeInk = '#352639'
  function mirror(s: number, fn: () => void) {
    at(0, 0, 0, s, 1, fn)
  }
  function eyes(s: number, x: number, y: number, scale = 1) {
    at(x * s, y, 0, scale, scale, () => {
      const blink = Math.min(1, a.wink)
      if (panda) e(0, 2, 29, 34, dark, '', 0, -s * 0.46)
      if (owl) e(0, 0, 35, 35, cream, '#2a7974', 4)
      const lift = 4 * a.surprised
      at(0, -lift * 0.4, 0, 1, 1 - blink * 0.96, () => {
        e(0, 0, 18, 22 + lift, '#fffdf2', eyeInk, 3.5)
        const dx = a.gaze * 4 - s * 1.3,
          dy = a.chin * 0.45
        e(dx, dy, 14.1, 18, iris, eyeInk, 2)
        e(dx, dy - 3, 11.8, 14, eyeInk)
        e(dx - 4, dy - 9, 5.3, 5.3, '#fff')
        e(dx + 5, dy + 6, 2.5, 2.5, '#fff')
        l('M-17 -7Q-12 -27 5 -22 Q15 -20 18 -8', eyeInk, 3)
        if (owl || squirrel || panda) l(`M${15 * s} -11 q${6 * s} -1 ${8 * s} -7`, eyeInk, 3.5)
      })
      if (blink > 0.63) l('M-17 0Q0 9 17 0', eyeInk, 5)
      if (!owl)
        at(0, -31 - 6 * a.surprised, 0.12 * s + 0.2 * a.tilt, 1, 1, () =>
          l('M-9 0Q0 -6 10 -1', panda ? '#986a60' : edge, 4.2),
        )
    })
  }
  function smile(y: number) {
    at(0, y, 0, a.width, 1, () => {
      const d = 5 + 18 * a.mouth
      if (a.surprised > 0.3) e(0, 8, 10, 6 + 10 * a.surprised, '#6d3043', eyeInk, 2.5)
      else if (a.mouth > 0.09) {
        p(`M-17 0Q0 5 17 0 C14 ${d + 4} -14 ${d + 4} -17 0Z`, '#763449', eyeInk, 2.8)
        p(`M-10 ${d * 0.62} Q0 ${d * 0.22} 10 ${d * 0.62} Q0 ${d + 0.8} -10 ${d * 0.62}Z`, '#ff9292')
      } else l('M-13 0Q0 12 13 0', eyeInk, 3.8)
    })
  }
  function wheel(x: number, y: number, size: number) {
    at(x, y, a.drive * tau * 2, size, size, () => {
      for (let i = 0; i < 12; i++)
        at(0, 0, (i * tau) / 12, 1, 1, () => r(-10, -45, 20, 17, 4, '#2f364f'))
      e(0, 0, 40, 40, '#4a5269', '#30364a', 4)
      e(0, 0, 28, 28, sun, ink, 3.5)
      e(0, 0, 19, 19, '#f29640')
      for (let i = 0; i < 5; i++) e(14 * cos((i * tau) / 5), 14 * sin((i * tau) / 5), 3, 3, cream)
      e(0, 0, 8, 8, teal, edge)
    })
  }
  function tractor() {
    const roll = a.drive
    r(68, -92, 76, 65, 12, '#b86541', ink, 4)
    r(66, -75, 79, 14, 6, sun, ink)
    at(0, -2 * sin(PI * roll), 0, 1, 1, () => {
      at(73, -134, a.tilt * 0.35, 1, 1, () => {
        r(3, -13, 70, 64, 10, '#e88741', ink, 4)
        for (const n of [0, 1, 2]) {
          e(23 + 17 * n, -14 - (n % 2) * 8, 14, 14, [coral, '#ffb635', '#81b34e'][n], ink, 2.5)
          l(`M${23 + 17 * n} ${-24 - (n % 2) * 8}l4 -10`, '#52824c', 5)
        }
        r(3, -14, 75, 14, 6, sun, ink)
      })
      r(-96, -86, 193, 49, 16, dark, edge, 5)
      at(-13, -85 + a.bob * 0.54 + 2 * sin(roll * 8 * PI), a.tilt * 0.7, 1, 1, () => {
        at(79, -59, (a.right - 0.3) * 0.35, 1, 1, () => {
          r(-9, -78, 18, 85, 7, '#668699', '#284663', 4)
          r(-15, -82, 30, 21, 7, '#bad9d9', '#284663', 4)
        })
        r(-78, -156, 149, 151, 22, fur, edge, 5)
        r(-65, -146, 122, 105, 22, '#dff8f3', edge, 4)
        p('M-54 -140H-21L-59 -99V-126Z M-13 -139H-2L-59 -80V-93Z', '#fff')
        eyes(-1, 28, -103, 0.94)
        eyes(1, 28, -103, 0.94)
        for (const s of sides) e(42 * s, -76, 10, 6, '#ffa18b')
        smile(-76)
        r(-88, -174, 166, 32, 15, sun, ink, 5)
        l('M-72 -164L60 -164', '#fff2b1', 5)
        e(-7, -156, 17, 17, teal, edge)
        star(-7, -156, 12, cream)
        r(-96, -50, 175, 58, 17, fur, edge, 4)
        r(-46, -42, 79, 31, 10, dark, edge, 3)
        for (let x = -33; x <= 21; x += 11) l(`M${x} -34v15`, '#a4e6cb', 3)
        for (const s of sides) {
          e(-6 + 60 * s, -26, 15, 15, sun, edge)
          e(-7 + 60 * s, -28, 10, 10, cream)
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
  if (fox || cat || squirrel)
    at(-38, -45 + a.bob, -a.wag, 1, 1, () => {
      if (cat) {
        l('M5 2 C-98 26 -102 -43 -77 -57 Q-53 -73 -53 -44', edge, 27)
        l('M5 2 C-98 26 -102 -43 -77 -57 Q-53 -73 -53 -44', fur, 20)
        l('M-81 -18l15 -6M-64 2l11 -10M-90 -39l20 2', dark, 8)
      } else if (fox) {
        p(
          'M5 0Q-70 29 -104 -47Q-116 -74 -112 -112 Q-94 -91 -75 -91C-21 -86 -50 -38 5 -42Z',
          fur,
          edge,
          4,
        )
        p('M-110 -106 Q-94 -88 -76 -89 L-90 -70 -73 -67 -85 -48 -103 -48Q-114 -76 -110 -106', cream)
        l('M-88 -26Q-65 -4 -42 -5', dark, 5)
      } else {
        p(
          'M0 2C-103 38 -149 -62 -115 -136 C-82 -199 -16 -157 -40 -113C-60 -85 -64 -140 -74 -108Q-82 -73 -32 -54Q-12 -46 0 2',
          fur,
          edge,
          5,
        )
        l('M-15 -11C-106 1 -138 -131 -72 -149', '#ffb456', 12)
        l('M-38 -26Q-80 -43 -84 -92', dark, 7)
      }
    })
  for (const s of sides)
    mirror(s, () => {
      at(
        27 + 14 * a.sit + s * a.stride * 21,
        -19 - 14 * Math.max(0, s * a.stride),
        s * a.stride * 0.22,
        1,
        1,
        () => {
          r(-15, -36, 30, 44, 14, body, edge, outline)
          e(4, 2, 23, 15, rabbit || bot ? accent : owl ? '#ffb745' : panda ? dark : fur, edge, outline)
          if (rabbit || bot) l('M-14 7H22', cream, 5)
          else if (!panda) l('M8 10v-6M17 9v-5', edge, 2)
        },
      )
    })
  at(0, -86 + a.bob, a.tilt * 0.41, 1, 1, () => {
    p('M-31 -49C-60 -21 -64 37 -32 50 Q0 60 32 50 C65 36 59 -22 31 -49Z', body, edge, outline)
    if (bot) {
      r(-32, -10, 64, 42, 12, edge, cream)
      for (let i = -2; i <= 2; i++)
        r(i * 10 - 3, 6 - Math.cos(i) * 6, 6, 10 + 12 * Math.cos(i * 0.9), 3, i % 2 ? sun : fur)
    } else if (bear || rabbit) {
      r(-35, -23, 70, 59, 17, rabbit ? '#fff9ed' : '#4685ce', edge)
      for (const s of sides) {
        r(26 * s - 6, -40, 12, 44, 6, rabbit ? accent : '#355eae', edge, 2)
        e(26 * s, -5, 5, 5, sun)
      }
      p('M-16 6H16Q16 29 0 28Q-16 29 -16 6', rabbit ? accent : '#295699')
      l('M-10 11H10', cream, 2)
    } else {
      e(0, 5, 32, 40, cream)
      if (owl) for (const s of [-1, 0, 1]) l(`M${s * 16 - 5} 5q5 10 10 0`, '#d6a261', 3)
      if (hedge) {
        l('M31 -31L-32 36', '#955039', 9)
        r(-43, 8, 46, 34, 10, '#ce7442', edge)
        r(-45, 8, 50, 18, 6, '#ffae52', edge)
        e(-21, 24, 5, 5, sun)
      }
    }
    const scarf = fox || cat || panda || squirrel
    if (scarf) {
      at(24, -30, -0.28 + a.wag * 0.55, 1, 1, () => {
        r(-11, -6, 23, 60, 6, accent, edge)
        l('M-8 39H8M-8 46H8', cream, 3)
      })
      p('M-52 -49Q0 -23 52 -48L49 -24Q0 1 -49 -26Z', accent, edge, 4)
      e(19, -23, 16, 16, accent, edge, 3)
      star(19, -23, 12, sun)
    }
    if (owl || bear) {
      p('M0 -22 Q-40 -44 -30 -10Q-24 3 0 -17Q34 6 32 -25Q31 -43 0 -22', owl ? accent : coral, edge)
      e(0, -20, 10, 9, sun, edge)
    }
  })

  function hand(s: number) {
    const angle = s > 0 ? a.right : a.left
    mirror(s, () =>
      at(41, -108 + a.bob, -angle, 1, 1, () => {
        const limb = bot ? '#55c9b7' : panda ? dark : fur
        if (owl) {
          p('M-10 4Q8 -25 21 9Q35 46 10 73Q-12 61 -10 4', dark, edge, 4)
          l('M3 49Q9 61 16 49M-2 36Q5 47 12 39', cream, 3)
        } else {
          r(-13, -7, 30, 65, 15, limb, edge, 4)
          if (bot || squirrel) r(-15, 23, 34, 16, 6, accent, edge)
          at(-2, 51, angle * 0.23, 1, 1, () => {
            e(0, 0, 18, 20, bot ? fur : limb, edge, 4)
            if (angle > 1.2 || a.reach > 0.2) {
              e(0, -2, 9, 8, bot ? teal : '#ffa299')
              for (const x of [-9, 0, 9]) e(x, 10 - Math.abs(x) * 0.32, 3, 3, cream)
            } else l('M-6 13l-1 -6M2 15V9', panda ? '#92869d' : edge, 2.4)
          })
        }
      }),
    )
  }
  for (const s of sides) if ((s > 0 ? a.right : a.left) > -1.8) hand(s)
  at(a.gaze * 3, -192 + a.bob + a.chin, a.tilt, 1, 1, () => {
    if (hedge) {
      star(0, -6, 111, dark, 18, 0.865, edge)
      e(0, -4, 90, 87, dark)
    }
    for (const s of sides)
      mirror(s, () =>
        at(59, -41, a.ear + 0.12, 1, 1, () => {
          if (bot) {
            r(22, 15, 25, 66, 11, sun, edge, 4)
            r(37, 26, 16, 44, 7, accent, edge)
          } else if (bear || panda || hedge) {
            e(11, -14, 30, 30, panda ? dark : fur, edge, 4)
            e(11, -13, 18, 18, panda ? '#655777' : '#ef9782')
          } else if (rabbit) {
            at(-19, 1, 0.14, 1, 1, () => {
              e(0, -33, 22, 68, fur, edge, 4)
              e(0, -38, 12, 49, '#f6a6a6')
            })
          } else if (owl) {
            p('M-51 9 Q-1 -7 18 -47 Q36 -3 19 37Z', dark, edge, 4)
            l('M-11 3Q7 -2 13 -20', '#d8aedf', 5)
          } else {
            p('M-47 -4 Q-12 -53 19 -65 Q28 -68 30 -53Q40 10 12 44Z', fur, edge, 4)
            p('M-25 -3Q-4 -36 17 -46Q25 -22 12 22Z', cat ? '#ffaba7' : cream, edge, 2.5)
            p('M-9 -12L9 -34 14 -10Z', '#ffb183')
            if (squirrel) p('M10 -62l-6 -19 16 13 7 -5 1 23', dark, edge)
          }
        }),
      )
    if (bot) {
      l('M0 -70V-100', edge, 7)
      e(0, -105, 12, 12, sun, edge, 4)
      e(-3, -109, 4, 4, cream)
      r(-94, -77, 188, 149, 41, fur, edge, 5)
      r(-80, -55, 160, 106, 32, '#b7f0e5', edge, 4)
      for (let i = -1; i <= 1; i++) r(i * 13 - 3, -68, 7, 8, 3, accent)
    } else {
      const colour = hedge ? '#ffda9f' : fur
      p(
        'M-86 -7 C-86 -102 86 -102 86 -7 C106 37 68 72 0 72 C-68 72 -106 37 -86 -7Z',
        wash(-78, 150, colour, colour, hedge ? '#ecaa77' : rabbit ? '#f4e7e4' : panda ? fur : dark),
        edge,
        4.4,
      )
      if (fox || squirrel || cat) {
        p(
          'M-88 5 Q-72 -3 -44 22 Q-28 35 0 26 Q30 34 44 22 Q72 -3 88 5 C95 43 58 69 0 69C-58 69 -95 43 -88 5',
          cream,
        )
        if (cat)
          for (let i = -1; i <= 1; i++)
            at(i * 24, -64, i * 0.18, 1, 1, () => p('M-7 0 Q0 45 7 0Z', dark))
        else p('M-24 -58 Q-35 -82 -12 -87L-13 -75Q-3 -92 14 -87L8 -79Q31 -84 31 -61', fur, edge, 3.5)
      } else if (owl) {
        for (const s of sides) e(38 * s, 1, 48, 55, '#ffddae')
        e(0, 32, 48, 32, cream)
      } else if (bear || hedge) e(0, 32, 39, 32, cream)
      if (rabbit) {
        p('M-68 -41Q-87 -58 -37 -63L43 -61Q80 -57 72 -42Q0 -52 -68 -41', accent, edge)
        p('M-62 -43Q-88 -33 -83 -31 Q-46 -27 54 -41Q3 -56 -62 -43', coral, edge)
        star(47, -53, 11, sun)
      }
      if (bear) {
        at(0, -60, -0.12, 1, 1, () => {
          p('M-72 1 Q-74 -41 3 -39 Q69 -41 72 4Z', accent, edge, 4)
          l('M3 -36Q-17 -21 -18 0M3 -36Q39 -21 36 0', '#84c8eb', 3)
          e(3, -40, 8, 6, sun, edge)
          p('M-70 3Q-43 -9 58 0Q32 17 -70 9Z', '#345897', edge, 3)
          star(1, -16, 13, sun, 5, 0.55, edge)
        })
      }
      if (panda || squirrel || hedge) {
        const y = hedge ? -75 : -58
        at(49, y, 0.37, 1, 1, () => {
          e(-18, -7, 20, 8, '#58a370', edge, 2, 0.28)
          e(7, -15, 9, 18, '#76b45c', edge, 2, 0.64)
          if (hedge) {
            e(-9, 1, 10, 11, coral, edge)
            e(8, 1, 10, 11, '#f24552', edge)
          } else {
            flower(0, 0, 19, panda ? '#fa97b7' : '#fff5e0')
            flower(22, 9, 11, panda ? '#ffcd68' : '#ffb4ae')
          }
        })
      }
    }
    for (const s of sides) {
      eyes(s, owl ? 38 : bot ? 36 : 39, 0, owl ? 1.03 : 1)
      e(s * 62, 25, 14, 8, '#ff8a85ac')
      for (const z of [0, 1, 2]) e(s * (55 + z * 6), 25 - (z % 2) * 4, 1.65, 1.7, '#fff1d0')
      if (cat) mirror(s, () => l('M66 23L98 14M68 31L102 32M65 38L91 48', edge, 2.5))
      if (owl) mirror(s, () => l('M69 -9L85 -17', teal, 5))
    }
    if (!bot) {
      if (owl) p('M-10 21Q0 12 10 21Q6 34 0 34Q-6 34 -10 21', sun, ink, 2.6)
      else {
        p('M-11 21C-13 11 13 11 11 21Q0 38 -11 21', cat || rabbit ? '#da777a' : eyeInk, eyeInk, 2.5)
        e(-3, 18, 4, 2, '#ffffffad')
      }
    }
    smile(bot ? 24 : owl ? 35 : 34)
  })
  if (a.left <= -1.8) hand(-1)
}
