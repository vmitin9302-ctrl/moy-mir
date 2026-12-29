import { cartoons, shotSeconds } from '../../content/lessons/cartoons'
import type { WorldId } from '../../content/lessons/library'
import { packs } from '../../content/lessons/shortGames'
import { cream, ink, pen, sun, teal, type Paper } from './ink'
import { drawActor, palmX, pose, shadow } from './puppet'

export const filmToys: Record<WorldId, string[]> = {
  farm: ['bun', 'cheese'],
  forest: ['nest', 'bird', 'squirrel'],
  letters: ['catfish'],
  numbers: ['pear', 'bird', 'squirrel', 'duck'],
  space: ['rocket0', 'rocket1', 'rocket2', 'rocket3'],
  sea: ['fish'],
  jobs: ['duck', 'bun', 'apple', 'juice'],
  home: ['socks', 'boots'],
  feelings: ['bear'],
  transport: ['bus', 'ship', 'plane'],
  studio: ['poppy'],
  calm: ['bird', 'poppy'],
}
export type FilmArt = Record<string, HTMLImageElement>
const { sin, cos, PI } = Math
function ease(v: number) {
  const u = Math.max(0, Math.min(1, v))
  return u * u * (3 - 2 * u)
}

// One clock drives the acting, contact with each prop and the finished result.
// A still frame at the end of any shot also works as a manual demonstration.
export function drawCartoon(
  c: Paper,
  world: WorldId,
  art: FilmArt,
  shot: number,
  seconds: number,
  mouth?: { open: number; width: number; accent: number },
) {
  const { oval: e, box, path, line, at, star, flower, wash, glow, text } = pen(c)
  const film = cartoons[world]
  const { moves } = film
  const last = moves.length
  const t = seconds / shotSeconds
  const time = shot * shotSeconds + seconds
  const part = (n: number, from = 0.19, to = 0.72) => ease((shot - n + t - from) / (to - from))
  const giving = shot > 0 && shot <= last
  const opening = shot === 0
  const id = packs[world].hero
  const calm = world === 'calm'
  const outdoor = world === 'home'
  const reach = giving ? ease(t / 0.2) * ease((1 - t) / 0.26) : 0
  const stage = world === 'sea' || world === 'transport' || calm || world === 'feelings'
  const act = opening
    ? calm
      ? 'smile'
      : 'wave'
    : giving
      ? 'point_right'
      : calm
        ? 'smile'
        : 'happy'
  const rig = pose(id, act, Math.min(2, seconds * 0.79), time * (calm ? 0.42 : 1))
  const k = outdoor ? 1 : 1.1
  const foot = 405
  const x0 = 182
  const hand = x0 + palmX * k + 15
  const lift = foot - 137 * k + rig.bob
  rig.gaze = Math.max(rig.gaze, reach)
  rig.eyeY = reach * (world === 'space' || world === 'sea' ? -0.36 : 0.35)
  rig.offer = stage ? 0 : reach
  rig.point = stage ? reach : 0
  rig.sway += 6 * reach
  rig.tilt += reach * 0.045
  if (mouth) {
    rig.mouth = mouth.open
    rig.width = mouth.width
    rig.chin += mouth.accent * 3
  }

  c.save()
  c.scale(c.canvas.width / 960, c.canvas.height / 460)
  const bg = art.background
  const h = (960 * bg.height) / bg.width
  c.drawImage(bg, 0, (460 - h) * 0.57, 960, h)
  box(0, 0, 960, 460, 0, wash(0, 460, '#fffaec0d', '#fffaec3a', '#fff2d21a'))
  e(654, 232, 350, 322, glow(654, 232, 330, '#fff9e985', '#fff9e900'))
  if (world === 'numbers') {
    e(327, 162, 73, 30, '#fffbea')
    e(325, 142, 32, 33, '#fffbea')
    e(357, 145, 25, 20, '#fffbea')
  }
  function toy(name: string, x: number, y: number, size: number, angle = 0) {
    at(x, y, angle, 1, 1, () => c.drawImage(art[name], -size / 2, -size / 2, size, size))
  }
  function shine(x: number, y: number, r: number) {
    if (r <= 0.1) return
    star(x, y, r, '#fffde1', 4, 0.33, '#e8a03c')
  }
  function pop(n: number, x: number, y: number) {
    const q = part(n, 0.66, 0.98)
    for (const s of [-1, 1]) shine(x + s * (27 + 35 * q), y - 38 * q, 14 * sin(PI * q))
  }
  function plate(x: number, y: number, r: number) {
    e(x, y + 14, r, 22, '#55355134')
    e(x, y, r, 29, '#89c7bd', ink, 3)
    e(x, y - 7, r, 27, '#fff9ed', ink, 3)
    e(x, y - 6, r * 0.8, 17, '#d2f6e9', '#5cae9a', 2)
  }
  function table() {
    box(370, 342, 561, 88, 29, wash(342, 88, '#f7b574', '#ca7758'), '#854041', 4)
    box(370, 320, 561, 65, 28, wash(320, 65, '#fff1b7', '#ffc078'), '#854041', 4)
    line('M407 399H894', '#ffdf99', 5)
    for (let x = 420; x < 919; x += 35) e(x, 414, 5, 5, '#ffe3a5')
  }
  function send(n: number, x: number, y: number, draw: () => void, start = 0.36) {
    const enter = part(n, 0.025, 0.2)
    if (!enter) return
    const p = part(n, 0.29, 0.73)
    const arc = sin(PI * p)
    const scale = enter * (start + (1 - start) * p)
    const squash = 0.09 * sin(PI * part(n, 0.7, 0.84))
    const a = hand + (x - hand) * p
    const b = (lift - 38) * (1 - p) + y * p - Math.min(108, y * 0.4) * arc
    at(a, b, 0.14 * arc, scale * (1 + squash), scale * (1 - squash), draw)
  }

  // The rabbit actually wears both layers and plants his feet again between hops.
  const hop = outdoor && giving ? 32 * sin(PI * part(shot, 0.36, 0.8)) : 0
  at(x0, foot, 0, k, k, () => {
    shadow(c, id, rig)
    c.translate(0, -hop)
    drawActor(c, id, rig, outdoor)
    if (outdoor)
      for (const side of [-1, 1]) {
        const x = side * 35
        const sock = part(1, 0.5, 0.68)
        const boot = part(2, 0.5, 0.68)
        at(x, -13, 0, side * sock, sock, () => {
          box(-33, -22, 69, 37, 16, '#ffacac', '#804452', 3)
          box(-30, -27, 52, 12, 5, '#fff1d9', '#804452', 3)
        })
        at(x, -12, 0, side * boot, boot, () => {
          path('M-30 10V-35H21V-15Q48 -16 46 11Z', sun, ink, 3)
          box(-34, -39, 59, 12, 5, '#f4954b', ink)
          box(-32, 7, 78, 10, 4, '#d8784b', ink)
          star(-7, -10, 10, cream)
        })
      }
  })
  switch (world) {
    case 'farm': {
      table()
      plate(650, 339, 205)
      // The symbols in the game become real layers on the plate.
      send(1, 650, 302, () => {
        e(0, 11, 124, 29, '#d58339', '#834534', 4)
        e(0, -2, 125, 30, '#ffcc73', '#834534', 4)
        e(0, -5, 107, 19, '#ffe8ac')
      })
      send(2, 650, 268, () => {
        path('M-146 -3L-41 -31L143 -3V14L45 53L-146 14Z', '#f6a62f', '#8e4e32', 4)
        path('M-146 -3L-41 -31L143 -3L45 34Z', '#ffdf5f', '#8e4e32', 4)
        for (const x of [-77, -12, 61]) e(x, 0, 11, 7, '#f9a536')
        e(12, 34, 8, 6, '#d78028')
      })
      send(3, 650, 235, () => {
        path(
          'M-125 22C-125 -121 125 -121 125 22C108 53 -108 53 -125 22Z',
          wash(-88, 131, '#ffde83', '#ffb954', '#d37a33'),
          '#8b4933',
          5,
        )
        for (const x of [-55, 0, 55]) at(x, -35, -0.7, 1, 1, () => e(0, 0, 7, 24, '#c97833'))
        for (let j = 0; j < 7; j++) e(25 * j - 74, 7 + sin(j) * 8, 5, 2, cream, '', 0, j)
      })
      pop(3, 650, 110)
      break
    }
    case 'forest': {
      path('M414 309Q558 301 708 324L799 382V409L696 354Q493 349 414 309Z', '#ba7040', '#633d36', 5)
      path(
        'M714 -8Q747 120 713 296Q708 379 653 473H946Q883 293 908 -8Z',
        wash(0, 450, '#92502f', '#d59954', '#92502f'),
        '#633d36',
        6,
      )
      line('M756 -4Q766 12 765 43M891 316Q887 360 916 424M761 329Q761 382 722 436', '#83432e', 6)
      for (const [x, y] of [
        [448, 310],
        [690, 305],
        [863, 42],
      ]) {
        e(x, y - 25, 17, 36, '#7cc961', '#356d4d', 3, -0.85)
        e(x + 34, y - 38, 12, 32, '#a7d758', '#356d4d', 3, 0.6)
      }
      e(812, 190, 94, 122, '#efb36b', '#6c382a', 5)
      e(812, 190, 80, 108, '#533344', '#90492f', 4)
      toy('nest', 548, 264, 217)
      send(1, 542, 174, () => toy('bird', 0, 0, 156, 0.055 * sin(time * 3)))
      send(2, 812, 190, () => toy('squirrel', 0, 0, 207, 0.046 * sin(time * 2)))
      pop(1, 546, 108)
      pop(2, 809, 88)
      break
    }
    case 'letters': {
      const q = part(3, 0.62, 1)
      e(643, 360, 264, 56, '#64cbd3', '#27678a', 4)
      e(670, 352, 202, 32, '#b4f3eb')
      toy(
        'catfish',
        569 + 158 * q,
        313 - 54 * sin(PI * q) + sin(time * 2) * 6,
        169,
        0.05 * cos(2 * time),
      )
      for (let i = 0; i < 3; i++) {
        const x = 478 + i * 162
        box(x - 69, 54, 138, 147, 26, '#fffaf3c9', '#fffefa', 5)
        send(
          i + 1,
          x,
          126,
          () => {
            box(-68, -69, 136, 143, 24, '#ebab58', ink, 4)
            box(-68, -73, 136, 134, 24, cream, ink, 4)
            text(moves[i], 0, 0, 103, ['#804384', teal, '#bf512c'][i])
          },
          0.5,
        )
        pop(i + 1, x, 76)
      }
      break
    }
    case 'numbers':
    case 'jobs': {
      const order = world === 'jobs'
      if (order) toy('duck', 660, 104, 202, 0.075 * sin(time * 2))
      table()
      if (order) plate(650, 340, 253)
      for (let i = 0; i < 3; i++) {
        const x = 474 + 177 * i
        if (!order) {
          toy(film.game.cue[i], x, 99, 174, 0.09 * sin(PI * part(i + 1, 0.5, 0.99)))
          plate(x, 342, 86)
          e(x, 397, 25, 25, cream, ink, 2)
          text(String(i + 1), x, 399, 36, ink)
        }
        send(i + 1, x, order && i === 0 ? 291 : 271, () => toy(moves[i], 0, 0, 158), 0.54)
        pop(i + 1, x, 216)
      }
      break
    }
    case 'space': {
      const takeoff = part(3, 0.59, 1)
      e(653, 397, 235, 34, '#8779b4', ink, 4)
      e(653, 388, 222, 29, '#e6e0f6', ink, 4)
      for (let i = 0; i < 3; i++) {
        const x = 414 + i * 240
        shine(x, 108, 16 + 4 * sin(time + i))
        if (i !== 1) shine(x - 30, 279, 11)
      }
      const y = 227 - 49 * takeoff
      const colors = ['#80dfff', '#ffe26c', '#f9674c']
      for (let i = 0; i < 4; i++) {
        const q = i ? part(i, 0.36, 0.64) : 1
        if (!q) continue
        c.save()
        c.globalAlpha = q
        toy('rocket' + i, 650, y, 345)
        c.restore()
      }
      for (let i = 0; i < 3; i++) {
        const p = part(i + 1, 0.21, 0.52)
        const r = part(i + 1, 0.04, 0.18) * (1 - part(i + 1, 0.52, 0.67))
        if (r)
          e(
            hand + (650 - hand) * p,
            207 + ([212, 269, 108][i] - 207) * p - 79 * sin(PI * p),
            35 * r,
            35 * r,
            colors[i],
            ink,
            4,
          )
        pop(i + 1, 650, [208, 270, 100][i])
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++)
          e(
            650 + s * (30 + j * 47) * takeoff,
            380 - 16 * sin(j),
            (51 - j * 5) * takeoff,
            34 * takeoff,
            '#fff9ea',
          )
      break
    }
    case 'sea': {
      const col = 538,
        row = 83,
        cell = 139
      box(455, 8, 445, 444, 40, wash(8, 440, '#bcf8f5', '#76cfd9'), '#fffef5', 6)
      for (let i = 0; i < 9; i++) {
        const x = col + (i % 3) * cell,
          y = row + Math.floor(i / 3) * cell
        box(x - 65, y - 65, 130, 130, 25, '#d9ffff85', '#fffdfa', 3)
        if (i === 4)
          at(x, y, 0, 1, 1, () => {
            path(
              'M-54 24Q-35 -53 -5 -44Q35 -49 53 24Q38 52 -37 44Z',
              wash(-43, 91, '#beb3bf', '#75627c'),
              ink,
              4,
            )
            line('M-26 -10Q-17 -28 -1 -29', '#f2e7ec', 7)
          })
        else if (i === 2) star(x, y, 62, sun, 5, 0.62, '#ae652a')
        else e(x, y, 5, 5, '#62beca')
      }
      let x = col,
        y = row + cell * 2
      for (let i = 0; i < 4; i++) {
        const up = moves[i] === 'Вверх'
        const p = part(i + 1, 0.31, 0.75)
        if (p > 0) e(x, y, 8, 8, teal)
        if (up) y -= cell * p
        else x += cell * p
        const show = part(i + 1, 0, 0.16) * (1 - part(i + 1, 0.75, 0.96))
        if (show > 0)
          at(385, 192, up ? 0 : PI / 2, show, show, () => {
            box(-50, -50, 100, 100, 24, cream, ink, 4)
            line('M0 29V-27M-26 -3L0 -29L26 -3', teal, 10)
          })
      }
      toy(
        'fish',
        x,
        y,
        116,
        -0.44 * sin(PI * part(shot, 0.29, 0.75)) * (shot === 1 || shot === 2 ? 1 : 0) +
          0.045 * sin(3 * time),
      )
      pop(4, x, y)
      break
    }
    case 'home': {
      e(662, 395, 269, 34, '#94e1f1', '#398cb9', 4)
      e(624, 395, 166, 18, '#d4fbff')
      for (let i = 0; i < 2; i++) {
        const x = 537 + 236 * i
        box(x - 106, 105, 212, 217, 42, '#fff9e9d9', '#fff', 5)
        text(String(i + 1), x, 65, 53, ink)
        send(i + 1, x, 213, () => toy(moves[i], 0, 0, 216), 0.42)
        pop(i + 1, x, 153)
      }
      break
    }
    case 'feelings': {
      const help = part(1, 0.38, 0.94)
      const block = (x: number, y: number, color: string) => {
        box(x - 43, y - 43, 86, 86, 12, color, ink, 4)
        box(x - 34, y - 34, 68, 68, 9, '', '#fff6cd', 3)
        star(x, y, 21, cream)
      }
      toy('bear', 871 - 53 * part(1, 0.12, 0.43), 278, 220, -0.08 * help)
      e(590, 398, 171, 18, '#4b303333')
      block(584, 349, '#30b4ab')
      block(584, 262, sun)
      block(733 - 149 * help, 349 - 174 * help - 120 * sin(PI * help), '#f87957')
      pop(1, 584, 111)
      const say = part(1, 0.1, 0.3)
      if (say)
        at(527, 67, 0, say, say, () => {
          path(
            'M-131 -42H134Q166 -42 166 -9V13Q166 43 134 43H-84L-180 82L-139 40Q-166 35 -166 5V-7Q-166 -42 -131 -42Z',
            '#fffef6',
            ink,
            4,
          )
          text('Помоги мне', 0, 4, 43, ink)
        })
      break
    }
    case 'transport': {
      for (let i = 0; i < 3; i++) {
        const y = 376 - i * 144,
          p = part(i + 1, 0.14, 0.88)
        box(397, y - 60, 533, 122, 43, ['#817688', '#70cadf', '#abdefe'][i], '#fff9e8', 5)
        for (let j = 0; j < 5; j++) {
          const x = 443 + j * 100
          if (i === 0) box(x, y + 28, 53, 9, 4, cream)
          if (i === 1)
            at(x, y + 29, 0, 1, 1, () => line('M-25 -5Q-10 12 5 -5Q25 12 38 -5', cream, 5))
          if (i === 2) {
            e(x, y - 6, 41, 16, '#f0fcff')
            e(x - 9, y - 15, 18, 16, '#f0fcff')
          }
        }
        const dy = i === 1 ? 4 * sin(4 * time) : i === 2 ? 24 - 38 * p : -9
        if (p)
          toy(
            moves[i],
            452 + 371 * p,
            y + dy,
            Math.min(1, p * 6) * (i === 0 ? 167 : 131),
            i === 1 ? 0.06 * sin(4 * time) : i === 2 ? -0.14 : 0,
          )
      }
      break
    }
    case 'studio': {
      path(
        'M350 289Q638 242 940 289L903 419H384Z',
        wash(281, 132, '#ffc275', '#d96f51'),
        '#793d41',
        5,
      )
      box(333, 272, 619, 59, 22, '#ffd495', '#894742', 5)
      box(352, 285, 581, 23, 13, '#805343')
      for (let i = 0; i < 5; i++) {
        const x = 407 + 117 * i
        e(x, 376, 32, 30, cream, ink, 3)
        text(String(i + 1), x, 378, 39, ink)
        const sprout = i < 3 ? 1 : part(i - 2, 0.4, 0.8)
        if (i >= 3 && sprout < 1) {
          const fall = part(i - 2, 0.18, 0.47)
          const size = 15 * part(i - 2, 0, 0.15) * (1 - sprout)
          e(
            hand + (x - hand) * fall,
            219 + 81 * fall - 114 * sin(PI * fall),
            size,
            size * 1.5,
            '#a45e3d',
            ink,
            2,
            0.51,
          )
        }
        if (sprout > 0)
          at(x, 298, 0.025 * cos(time + i), sprout, sprout, () => {
            if (i % 2 === 0) toy('poppy', 0, -97, 226)
            else {
              line('M0 -135V0', '#36824b', 9)
              e(17, -50, 12, 28, '#83ca62', '#427751', 3, 0.89)
              e(-18, -68, 12, 28, '#83ca62', '#427751', 3, -0.91)
              flower(0, -143, 61, '#72474a')
              flower(0, -143, 57)
            }
          })
      }
      break
    }
    case 'calm': {
      const page = part(1, 0.14, 0.92)
      at(644, 262, 0.018 * sin(time), 1, 1, () => {
        e(0, 130, 258, 22, '#41406133')
        box(-259, -153, 518, 285, 22, teal, ink, 5)
        for (const s of [-1, 1])
          at(0, 0, 0, s, 1, () => {
            path('M0 -117Q92 -176 241 -124V109Q121 70 0 116Z', '#fff6d4', ink, 4)
            line('M16 -107V95', '#e6bc91', 5)
            if (s > 0) toy('poppy', 123, -11, 188)
            else for (let i = 0; i < 4; i++) box(53, -65 + i * 37, 136, 11, 6, '#ae8373')
          })
        const fold = cos(PI * page)
        if (Math.abs(fold) > 0.001)
          at(0, 0, 0, fold, 1, () => {
            path('M0 -117Q107 -193 234 -124V103Q126 52 0 116Z', '#ffffed', '#bd8965', 3)
            toy('bird', 117, -12, 167)
          })
      })
      break
    }
  }
  c.restore()
}
