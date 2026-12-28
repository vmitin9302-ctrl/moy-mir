import type { GuideId } from './guideData'
import { pen, type Paper, cream, ink, sun, coral, teal, tau } from './ink'
import { drawActor, shadow, pose, palmX, type Pose } from './puppet'

const { sin, cos, PI } = Math
const turns: Record<GuideId, [string, string, number]> = {
  luchik: ['Бабочка', 'clap', 19],
  tosha: ['Пчёлка', 'happy', 18],
  sonya: ['Самолётик', 'point_right', 17],
  plyusha: ['Мячик', 'happy', 24],
  pryg: ['Звезда', 'celebrate', 22],
  bip: ['Планета', 'surprise', 21],
  murchik: ['Рыбка', 'celebrate', 26],
  shurshik: ['Листочек', 'smile', 18],
  iskorka: ['Жёлудь', 'happy', 23],
  ponya: ['Цветок', 'smile', 22],
}
export const sceneName = (id: GuideId) => turns[id][0]
function smooth(x: number) {
  const q = Math.min(1, Math.max(0, x))
  return q * q * (3 - 2 * q)
}
// One clock for both the actor and its visitor, including jumps on the theatre timeline.
export function scenePose(id: GuideId, t: number) {
  const [, reaction, radius] = turns[id]
  const tractor = id === 'tosha'
  const act = t < 2 ? (tractor ? 'drive' : 'wave') : t < 6 ? 'idle' : t < 8 ? reaction : 'goodbye'
  const rig = pose(id, act, t === 10 ? 2 : t % 2, t)
  const u = t - 2
  if (u <= 0 || u >= 4) return { rig }
  const land = smooth((u - 0.2) / 1.48),
    leave = smooth((u - 2.61) / 1.32)
  const height = 1 - land + leave
  const follow = smooth(u / 0.54) * smooth((4 - u) / 0.5)
  const offer = smooth((u - 0.22) / 0.89) * smooth((3.83 - u) / 0.81)
  const palm = tractor ? -178 : -140
  const float = id === 'murchik' || id === 'bip'
  const flying = id === 'luchik' || tractor
  const drop = id === 'plyusha' || id === 'iskorka'
  const leaf = id === 'shurshik'
  const bloom = id === 'ponya'
  const wind = sin(u * tau * 0.85)
  const swing = sin(u * tau * 1.22)
  let x = tractor ? 113 + height * 39 : palmX + height * (152 - palmX),
    y = palm - radius
  let angle = height * 0.42 * wind,
    scale = smooth(u / 0.35) * smooth((4 - u) / 0.38)
  if (flying) {
    x += height * 16 * wind
    y += height * (-91 + swing * 24) + sin(u * 8) * 2
  } else if (drop) {
    const fall = Math.min(1, u / 1.35)
    const elapsed = Math.max(0, u - 1.35)
    const bounce =
      elapsed < 0.64
        ? 34 * sin((PI * elapsed) / 0.64)
        : elapsed < 1.04
          ? 11 * sin((PI * (elapsed - 0.64)) / 0.4)
          : 0
    y -= 129 * (1 - fall ** 2) + bounce + 113 * leave
    angle = (1 - fall) * 3 + leave * 4
    rig.bob += Math.max(0, sin(Math.min(PI, elapsed * 12))) * 8
  } else if (float) {
    x += 8 * swing * height
    y += 69 * (1 - land) - 134 * leave - 12 + 6 * wind
    angle = 0.21 * wind
  } else if (bloom) {
    scale *= smooth((u - 0.65) / 1.08)
    y += radius * (1 - scale) - 82 * leave
    angle += 0.22 * swing + leave * PI
  } else if (leaf) {
    x += height * 16 * wind
    y -= height * (124 + 9 * swing)
    angle += 0.62 * wind * height
  } else {
    y -= height * (119 + 10 * wind)
    angle = id === 'pryg' ? tau * (land + leave) : 1.3 * (1 - land) - 0.89 * leave
  }
  if (tractor) rig.right += 0.25 * offer
  else rig.offer = offer
  const focus = Math.max(-1, Math.min(1, (y + 191) / 61)) * follow
  rig.eyeY = focus
  rig.gaze += (1 - rig.gaze) * follow
  rig.chin += 5 * focus
  rig.sway += 4 * offer
  rig.tilt += 0.1 * follow + 0.066 * focus
  rig.ear += 0.09 * offer
  rig.mouth += offer * (0.18 + 0.42 * (1 - height))
  rig.wag += offer * 0.15 * sin(6 * u)
  rig.joy += 0.5 * offer
  rig.bob -= 4 * offer
  y += rig.bob * (1 - height) * (tractor ? 0.25 : 1)
  return { rig, guest: { x, y, angle, scale, u } }
}

export type Guest = ReturnType<typeof scenePose>['guest']
export function paintScene(c: Paper, id: GuideId, rig: Pose, guest: Guest) {
  shadow(c, id, rig)
  drawActor(c, id, rig)
  if (!guest) return
  const { x, y, angle, scale, u } = guest
  const { at, oval: e, path: p, line: l, star, flower, wash, glow } = pen(c)
  at(x, y, angle, scale, scale, () => {
    const flap = 0.63 + 0.35 * sin(u * 19)
    switch (id) {
      case 'luchik':
        for (const s of [-1, 1])
          at(0, 2, 0, s * flap, 1, () => {
            p(
              'M1 1C5 -32 38 -33 27 -7Q25 -3 18 1 C39 23 4 20 1 1Z',
              wash(-23, 42, '#7bf4ff', '#499bdf', '#8763d2'),
              ink,
              2.6,
            )
            e(17, -12, 5, 7, cream, '', 0, 0.65)
            e(12, 8, 3, 3, sun)
          })
        l('M-7 -15Q0 -14 0 -5Q2 -16 7 -15', ink, 2)
        e(0, 1, 4, 11, ink)
        break
      case 'tosha':
        for (const s of [-1, 1]) e(s * 7, -11, 7, 13, '#dcfaff', ink, 2, s * flap)
        e(0, 2, 21, 14, sun, ink, 2.6)
        l('M2 -10Q-4 1 3 14M12 -8Q6 1 13 11', ink, 5)
        e(-12, 0, 2.6, 3, ink)
        e(-15, 6, 4, 2, coral)
        break
      case 'sonya':
        p('M-31 8L31 -18L10 15L0 9L-6 18L-9 9Z', cream, ink, 2.6)
        p('M-9 9L31 -18L-1 8L-6 17Z', '#65cfd8', ink, 1.8)
        l('M-1 8l12 7', '#f07156', 3)
        break
      case 'plyusha':
        e(0, 0, 24, 24, glow(-10, -13, 41, '#ffb56b', coral, '#b44155'), ink, 2.6)
        p('M-16 -17Q10 -17 23 -2L22 7Q8 -8 -22 -7Z', cream)
        p('M-22 8 Q-5 -2 22 10L15 17Q-2 7 -16 17Z', sun)
        e(-9, -12, 6, 3, '#fffdf4cc', '', 0, -0.43)
        break
      case 'pryg':
        star(0, 0, 27, glow(-5, -6, 34, '#fff7ae', sun, '#ff8728'), 5, 0.58, '#965128')
        for (const s of [-1, 1]) e(7 * s, -1, 2, 3, ink)
        l('M-4 5q4 5 8 0', ink, 2)
        break
      case 'bip':
        e(0, 0, 21, 21, wash(-20, 40, '#e0d4ff', '#ab8bf9', '#6756bc'), ink, 2.5)
        at(0, 0, -0.37, 1, 1, () => {
          l('M-20 -6C-68 17 60 13 20 -6', ink, 8)
          l('M-20 -6C-68 17 60 13 20 -6', sun, 4)
        })
        e(-6, -11, 6, 3, cream, '', 0, -0.51)
        break
      case 'murchik':
        e(0, 0, 26, 26, glow(-5, -8, 33, '#fff9eb', '#b3edff', '#4fc0e0'), '#245c80', 2.4)
        l('M-18 -10Q-13 -19 -4 -20', '#fff', 3)
        at(8, 2, 0.22 * sin(u * 11), 1, 1, () => p('M-2 0L11 -9V9Z', sun, ink, 1.8))
        e(-3, 1, 13, 10, coral, ink, 2)
        e(-9, -1, 2, 2, ink)
        break
      case 'shurshik':
        p('M-17 17Q-29 -15 22 -21 Q22 22 -17 17Z', wash(-20, 37, '#ffdf53', '#f3782e'), '#8c4a32', 2.4)
        l('M-22 21L15 -14 M-5 4V-7 M-1 1H10', '#994333', 2)
        break
      case 'iskorka':
        l('M0 -12Q-3 -20 4 -24', ink, 4)
        e(10, -18, 11, 5, '#97c958', ink, 2, -0.27)
        p('M-15 -9Q-22 14 0 23Q22 14 15 -9Z', wash(-9, 32, '#ac5135', '#ffa645'), ink, 2.5)
        e(0, -9, 20, 10, '#8e4734', ink, 2.4)
        l('M-12 -11l4 4 4 -4 4 4 4 -4 4 4 4 -4', '#e8a274', 2)
        e(-9, 6, 2, 5, '#ffdc8e', '', 0, -0.29)
        break
      case 'ponya':
        e(12, 14, 15, 6, teal, ink, 2, -0.51)
        e(-10, 14, 12, 6, '#7cb44c', ink, 2, 0.42)
        flower(0, -4, 22, '#cc4470')
        flower(0, -4, 19, '#ff9ab3')
        e(-2, -7, 3, 2, cream)
    }
  })
}
