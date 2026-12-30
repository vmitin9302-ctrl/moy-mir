import type { WorldId, HeroId } from '../../content/lessons/library'
import { duets, duetTime } from '../../content/lessons/duets'
import { packs } from '../../content/lessons/shortGames'
import { guideNames } from './guideData'
import { cream, ink, pen, sun, teal, type Paper } from './ink'
import { drawActor, pose, shadow } from './puppet'
import type { FilmArt } from './cartoon'

export const duetProps: Record<WorldId, string[]> = {
  farm: ['carrot', 'ball'],
  forest: ['bird', 'nest'],
  letters: ['house'],
  numbers: ['bear', 'dino', 'duck'],
  space: ['circle', 'triangle'],
  sea: ['fish'],
  jobs: ['pear', 'apple', 'bun'],
  home: ['cap', 'scarf'],
  feelings: ['ball'],
  transport: ['ship', 'train', 'house'],
  studio: ['square', 'triangle'],
  calm: ['bird', 'poppy'],
}

const { sin, cos, PI } = Math
function ease(x: number) {
  const u = Math.min(1, Math.max(0, x))
  return u * u * (3 - 2 * u)
}

export function drawDuet(
  c: Paper,
  world: WorldId,
  art: FilmArt,
  shot: number,
  seconds: number,
  answers: string[],
  mouth?: { open: number; width: number; accent: number },
) {
  const { at, box, oval: e, path: p, line: l, glow, wash, star, text } = pen(c)
  const { guest } = duets[world]
  const hero = packs[world].hero
  const t = seconds / duetTime
  const time = shot * duetTime + seconds
  const beat = (n: number, from = 0.08, to = 0.69) => ease((shot - n + t - from) / (to - from))
  const first = beat(3),
    second = beat(6),
    final = beat(7)
  const calm = world === 'calm'
  const ask = shot === 2 || shot === 5
  const bob = sin(time * 2.35)
  const open = world === 'feelings' && answers[1] === 'Не сейчас' && shot >= 6
  c.save()
  c.scale(c.canvas.width / 1080, c.canvas.height / 460)
  const bg = art.background
  c.drawImage(bg, 0, -48, 1080, 540)
  box(0, 0, 1080, 460, 0, wash(0, 460, '#fff6dd19', '#fffcf15c', '#f0c38327'))
  if (calm || world === 'space') box(0, 0, 1080, 460, 0, wash(0, 460, '#3036657a', '#17285420'))
  e(540, 217, 288, 307, glow(540, 217, 288, calm ? '#5e5b8880' : '#fffde3bd', '#fffeeb00'))
  function toy(name: string, x: number, y: number, size: number, angle = 0) {
    at(x, y, angle, 1, 1, () => c.drawImage(art[name], -size / 2, -size / 2, size, size))
  }
  function glowStars(n: number, x: number, y: number) {
    const q = beat(n, 0.52, 0.98)
    if (q === 0 || q === 1) return
    for (const s of [-1, 1])
      star(x + s * (26 + 52 * q), y - 44 * q, 19 * sin(PI * q), '#fff7a2', 4, 0.38, '#e09632')
  }
  function move(
    n: number,
    x0: number,
    y0: number,
    x: number,
    y: number,
    h: number,
    paint: () => void,
  ) {
    const f = beat(n, 0.09, 0.69)
    const scale = beat(n, 0.01, 0.22)
    if (!scale) return
    const squash = 0.08 * sin(PI * beat(n, 0.64, 0.82))
    at(
      x0 + (x - x0) * f,
      y0 + (y - y0) * f - h * sin(f * PI),
      0.14 * sin(PI * f),
      scale * (1 + squash),
      scale * (1 - squash),
      paint,
    )
  }
  function stand(x: number, y: number, r: number) {
    e(x, y + 12, r + 4, 26, '#59233740')
    e(x, y, r, 29, '#d08558', ink, 4)
    e(x, y - 9, r, 28, cream, ink, 4)
    e(x, y - 11, r * 0.86, 18, '#ffe4ae')
  }
  function actor(id: HeroId, side: 1 | -1) {
    const speaking = (shot % 2 === 0) === (side === 1)
    const excited = (shot === 3 || shot === 6 || shot === 7) && !calm && !open
    const question = ask && speaking
    const concerned =
      shot === 0 && ['home', 'forest', 'letters', 'feelings', 'space'].includes(world)
    const action = excited
      ? speaking
        ? 'happy'
        : 'clap'
      : calm
        ? 'smile'
        : question
          ? 'give_hint'
          : concerned
            ? 'think'
            : speaking
              ? 'point_right'
              : 'idle'
    const k = id === 'pryg' ? 0.94 : id === 'tosha' ? 0.96 : 1.04
    const f = pose(
      id,
      action,
      Math.min(2, seconds * 0.85),
      time * (calm ? 0.43 : 1) + (side === 1 ? 0 : 1.3),
    )
    if (seconds >= duetTime - 0.33) f.wink *= 1 - ease((seconds - duetTime + 0.33) / 0.25)
    const watch = shot === 7 ? 0 : ask ? 0.26 : 0.85
    const listen = sin(PI * beat(shot, 0.18, 0.88))
    f.gaze += (watch - f.gaze) * (0.82 - 0.19 * listen)
    f.eyeY += !ask && shot > 1 ? 0.32 : 0
    f.tilt += speaking ? 0.042 * sin(seconds * 3) * listen : 0.05 * listen
    f.sway += speaking ? 4 * listen : 1
    f.chin += speaking ? 0 : 3 * sin(seconds * 4) * listen
    if (question) {
      f.offer = ease(t * 4)
      f.point = 0
      f.gaze *= 1 - ease(2 * t)
    }
    if (speaking && mouth) {
      f.mouth = mouth.open
      f.width = mouth.width
      f.chin += 3 * mouth.accent
    }
    const ride = world === 'farm' && id === 'tosha' ? final : 0
    if (ride) f.drive = ride
    const x = 540 - side * 366 + ride * 24
    at(x, 386, 0, side * k, k, () => {
      shadow(c, id, f)
      drawActor(c, id, f)
    })
    const w = guideNames[id].length * 17 + 64
    box(
      x - w / 2,
      400,
      w,
      48,
      24,
      speaking ? '#07655f' : '#fffaf1',
      speaking ? '#fffbea' : '#517b83',
      3,
    )
    text(guideNames[id], x, 427, 30, speaking ? '#fff' : '#254150')
  }
  actor(hero, 1)
  actor(guest, -1)

  switch (world) {
    case 'farm': {
      at(518 + final * 58, 0, 0, 1, 1, () => {
        l('M116 348H236', '#7a4851', 11)
        for (const x of [-91, 91])
          at(x, 368, final * 0.98, 1, 1, () => {
            e(0, 0, 37, 37, '#73515a', ink, 4)
            e(0, 0, 25, 25, '#ffcd66', ink)
            l('M-22 0H22M0 -22V22', ink, 5)
          })
        p('M-139 257Q-127 50 0 53Q127 50 139 257', '#fff1ce44', '#945334', 21)
        p('M-139 257Q-127 50 0 53Q127 50 139 257', '', '#ffca71', 11)
        e(0, 251, 146, 36, '#8d5040', ink, 3)
        move(3, -173, 183, -56, 190, 81, () => toy('carrot', 0, 0, 179, -0.35))
        move(6, 162, 165, 55, 199, 94, () => toy('ball', 0, 0, 141, -second * 1.7))
        p('M-151 245L-126 345Q0 363 126 345L151 245Z', wash(245, 102, '#ffcd74', '#e59045'), ink, 4)
        for (let i = -3; i <= 3; i++)
          at(i * 36, 297, i * 0.052, 1, 1, () => l('M0 -39V40', '#bc713c', 7))
        for (let j = 0; j < 3; j++)
          box(-148 + j * 6, 243 + j * 35, 296 - j * 12, 22, 10, '#ffd882', '#995834', 3)
        box(-164, 337, 328, 25, 12, '#e75c52', ink, 4)
      })
      glowStars(3, 470, 128)
      glowStars(6, 566, 133)
      break
    }
    case 'forest': {
      p('M356 355Q582 335 778 263Q673 362 414 388Z', '#95542f', '#6f4536', 5)
      for (const side of [-1, 1]) {
        e(555 + side * 130, 303, 28, 62, '#78bd5d', '#426439', 3, 0.96 * side)
        e(555 + side * 111, 264, 19, 44, '#b3d85b', '#426439', 3, 0.6 * side)
      }
      at(
        442 + 13 * sin(time * 1.8),
        181 + 10 * bob,
        0.47 + 0.1 * bob,
        1 - second,
        1 - second,
        () => {
          p('M0 50Q-67 -14 -3 -81Q66 -28 0 50Z', '#77c8ec', ink, 3)
          l('M0 75L-1 -56M-1 -12L-21 -30M0 14L18 0', ink, 4)
        },
      )
      move(6, 586, 457, 554, 289, 78, () => toy('nest', 0, 0, 270))
      move(3, 689, 83, 609, 138, 46, () => {
        toy('bird', -61 * second, 52 * second + 7 * bob * (1 - second), 171, -0.08 * bob)
      })
      glowStars(6, 546, 119)
      break
    }
    case 'letters': {
      at(540, 268 - 51 * final, -0.04 * (1 - final), 1 - 0.16 * final, 1 - 0.16 * final, () => {
        box(-192, -111, 384, 221, 24, wash(-112, 225, '#fff8d9', '#ffdd9b'), '#955140', 5)
        l('M-185 -96L0 7L185 -96', '#c89050', 5)
        for (let i = 0; i < 3; i++) {
          const q = i === 0 ? first : i === 1 ? 1 : second
          const x = (i - 1) * 116
          box(x - 52, -33, 104, 108, 17, '#fffef2', ink, 3)
          if (q > 0)
            at(x, 24 - (1 - q) * 126, 0, q, q, () =>
              text('ДОМ'[i], 0, 1, 78, ['#954873', teal, '#794796'][i]),
            )
          else text('…', x, 32, 52, '#ac8d63')
        }
        toy('house', 0, -132, 183)
      })
      for (let i = 0; i < 3 && shot === 0; i++) {
        const q = beat(0, 0.03 + i * 0.1, 0.45 + i * 0.12)
        if (q < 1) e(423 + i * 106, 19 + 204 * q, 7, 15, '#559cd7')
      }
      glowStars(3, 419, 230)
      glowStars(6, 649, 220)
      break
    }
    case 'numbers': {
      e(354, 153, 85, 35, '#fff9e8')
      e(381, 129, 39, 33, '#fff9e8')
      e(326, 137, 33, 32, '#fff9e8')
      at(540, 98 - 56 * final, 0, 1, 1, () => {
        for (const s of [-1, 1]) l(s < 0 ? 'M-138 1L-117 237' : 'M138 1L117 237', ink, 5)
        e(0, -42, 170, 108, '#fc9976', ink, 5)
        e(0, -42, 106, 108, '#ffdd74', ink, 4)
        e(0, -42, 54, 108, '#5fcac2', ink, 4)
        for (const s of [-1, 1]) star(s * 88, 5, 21, cream)
        const third = beat(4, 0.1, 0.73)
        toy('bear', -72 - 41 * third, 153, 153)
        toy('dino', 72 - 72 * third, 155, 139)
        if (third)
          toy('duck', 216 - 103 * third, 185 - 22 * third - 38 * sin(PI * third), 132 * third)
        box(-172, 204, 344, 100, 30, wash(204, 100, '#ffc975', '#d57649'), ink, 4)
        box(-179, 197, 358, 26, 13, '#fff1af', ink)
        for (let i = 0; i < 3; i++) {
          const q = i < 2 ? beat(3, 0.12 + 0.14 * i, 0.57 + 0.14 * i) : second
          if (q)
            at(-111 + i * 111, 264 + (1 - q) * 83, 0, q, q, () => {
              box(-43, -31, 86, 61, 10, cream, '#884535', 3)
              star(0, 0, 26, teal)
            })
        }
      })
      break
    }
    case 'space': {
      e(540, 160, 179, 176, glow(540, 160, 177, '#fffbe7', '#fff99500'))
      const tint = second > 0.59
      e(540, 157, 114, 114, tint ? '#ffdb75' : '#8283ad', '#413a6d', 5)
      for (const [x, y, r] of [
        [484, 102, 23],
        [602, 208, 14],
        [588, 81, 11],
      ])
        e(x, y, r, r, tint ? '#ffbc62' : '#686291')
      for (const x of [504, 576]) e(x, 154, 9, 14, ink)
      l(tint ? 'M518 184Q540 213 562 184' : 'M524 192Q540 175 556 192', ink, 6)
      for (const s of [-1, 1]) {
        e(540 + s * 64, 177, 15, 8, '#f9998c')
        star(540 + s * 149, 126, 25 * second, '#fff695', 4)
      }
      box(362, 284, 356, 128, 33, '#4b6383', ink, 6)
      box(375, 278, 330, 121, 31, '#e1eef4', '#57749a', 3)
      e(465, 339, 47, 47, '#687598', ink, 3)
      p('M555 381L611 292L667 381Z', '#687598', ink, 3)
      move(3, 365, 216, 465, 339, 25, () => toy('circle', 0, 0, 113))
      move(6, 716, 222, 611, 342, 28, () => toy('triangle', 0, 0, 122))
      break
    }
    case 'sea': {
      box(354, 65, 374, 340, 44, wash(65, 340, '#befff6', '#5fcedb'), '#fff9e6', 6)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++)
          box(368 + i * 177, 79 + j * 160, 166, 147, 31, '#eefef875', '#fffdf5', 3)
      p(
        'M556 350Q570 242 641 268Q683 280 699 352Q619 384 556 350Z',
        wash(258, 100, '#b4b2cb', '#75687a'),
        ink,
        4,
      )
      l('M586 305Q614 265 649 298', '#ede1de', 6)
      at(645, 206, 0, 1, 1, () => {
        if (second > 0.6) e(0, -102, 96, 96, glow(0, -102, 96, '#fff9ad', '#fffba200'))
        p('M-41 1L-27 -87H27L41 1Z', cream, ink)
        p('M-33 -57H33L38 -26H-38Z', '#ec7054', ink)
        box(-29, -118, 58, 40, 4, sun, ink)
        p('M-39 -118L0 -141L39 -118Z', '#df5959', ink)
      })
      for (let i = 0; i < 3; i++) {
        const q = (time * 0.45 + i / 3) % 1
        e(407 + 9 * cos(time * 3 + i), 332 - 204 * q, 8 * sin(PI * q), 8 * sin(PI * q), '#eefffc')
      }
      toy(
        'fish',
        451 + 142 * second,
        314 - 159 * first + 4 * bob,
        139 - 40 * second,
        -0.82 * sin(PI * first),
      )
      break
    }
    case 'jobs': {
      const pear = answers[0] === 'pear'
      stand(540, 370, 194)
      const juice = pear ? '#bad857' : '#f88756'
      const pour = beat(3, 0.51, 0.93)
      at(487, 257, 0, 1, 1, () => {
        p('M-77 -94L-60 85Q0 100 60 85L77 -94Z', '#e1fcffcf', ink, 5)
        p('M-43 49L-23 -51H20L42 50Z', '#fff8ec')
        if (pour)
          at(0, 83, 0, 1, pour, () => {
            p('M-59 0L-71 -143H71L59 0Q0 14 -59 0Z', juice, ink, 2)
            e(0, -143, 71, 12, '#ffe7a7')
            toy(pear ? 'pear' : 'apple', 0, -61, 81)
          })
        l('M-51 -66L-43 28', '#fff', 10)
        e(0, -94, 77, 13, '#effffba8', ink, 3)
        l('M27 -7L48 -154H101', '#8e503b', 14)
        l('M27 -7L48 -154H101', '#ffa16d', 7)
      })
      const arc = beat(3, 0.04, 0.58)
      if (arc > 0 && arc < 1)
        toy(
          pear ? 'pear' : 'apple',
          365 + 122 * arc,
          247 - 72 * arc - 141 * sin(PI * arc),
          125 * sin(PI * arc),
          arc,
        )
      if (shot < 3) {
        toy('apple', 619, 304, 121)
        toy('pear', 684, 305, 118)
      }
      move(6, 709, 183, 631, 310, 66, () => toy('bun', 0, 0, 158))
      glowStars(6, 630, 232)
      break
    }
    case 'home': {
      const shiver = 3 * cos(time * 18) * (1 - first)
      e(540, 399, 151, 21, '#493a5233')
      at(540 + shiver, 0, 0, 1, 1, () => {
        for (const s of [-1, 1])
          at(s * 62, 287, s * second * -0.22, s, 1, () => {
            l('M0 0L102 -44M83 -35L84 -63M83 -35L105 -31', '#85543c', 8)
          })
        const snow = wash(171, 229, '#fffeee', '#cfeefa')
        e(0, 305, 115, 100, snow, '#588492', 4)
        e(0, 161, 94, 88, '#fffdf2', '#588492', 4)
        for (const x of [-31, 31]) e(x, 155, 8, 12, ink)
        p('M-7 176L-4 161L47 175Z', '#ff902f', '#874131')
        l(second > 0.5 ? 'M-31 189Q0 220 31 189' : 'M-24 206Q0 185 24 206', ink, 5)
        for (const y of [290, 337]) e(0, y, 10, 10, teal)
        move(3, 137, 110, 0, 87, 43, () => toy('cap', 0, 0, 164))
        move(6, -128, 172, 0, 265, 60, () => toy('scarf', 0, 0, 180, 0.06))
      })
      break
    }
    case 'feelings': {
      const together = answers[1] === 'Давай вместе'
      const closer = answers[0] === 'Помоги мне'
      e(540, 387, 213, 38, '#54a2915c')
      box(479, 120, 221, 26, 13, '#ffd28d', ink, 4)
      for (const x of [500, 674]) p('M' + x + ' 147h25l-25 27Z', '#b57150', ink)
      const forward = together ? second : 0
      const x =
        624 - 110 * first + 55 * sin(first * PI) * (closer ? 1 : -1) + 98 * sin(forward * PI)
      const y = 69 + 255 * first - (closer ? 45 : 95) * sin(first * PI) - 52 * sin(forward * PI)
      e(x, 382, 66 + 24 * forward, 12, '#38455640')
      toy('ball', x, y, 143 + 53 * forward, -1.2 * first + forward * PI)
      if (shot >= 6 && !together) {
        at(655, 244, 0, second, second, () => {
          box(-53, -53, 106, 106, 53, cream, ink)
          for (const x of [-16, 16]) box(x - 9, -26, 18, 52, 7, teal)
        })
      }
      break
    }
    case 'transport': {
      box(326, 316, 425, 87, 31, '#67ced9', '#fffcdf', 4)
      for (let i = 0; i < 4; i++)
        at(369 + i * 106, 371, 0, 1, 1, () => l('M-31 0Q-15 14 0 0Q15 14 31 0', cream, 4))
      for (let i = 0; i < 10; i++) box(386 + i * 32, 207, 11, 39, 3, '#8e5242')
      for (const y of [211, 231]) box(361, y, 354, 8, 4, ink)
      toy('house', 405, 119, 145)
      const boat = beat(3, 0.01, 0.19)
      if (boat) toy('ship', 396 + 235 * first, 300 + 5 * bob, 145 * boat, 0.048 * bob)
      const train = beat(4, 0, 0.35)
      if (train) at(635 - 114 * second, 170, 0, -1, 1, () => toy('train', 0, 0, 127 * train))
      const up = beat(4, 0.19, 0.77)
      const drop = beat(6, 0.54, 0.99)
      const x = 396 + 235 * first + 4 * up - 114 * second - 119 * drop
      const y = 271 - 157 * up - 63 * sin(up * PI) - 37 * sin(drop * PI) + 74 * drop
      box(x - 30, y - 28, 60, 56, 7, '#f29d43', ink, 3)
      box(x - 6, y - 28, 12, 56, 3, cream)
      box(x - 30, y - 9, 60, 11, 3, cream)
      glowStars(7, 401, 133)
      break
    }
    case 'studio': {
      stand(540, 379, 178)
      box(429, 163, 222, 211, 20, '#fffdfa80', '#fff', 5)
      p('M390 168L540 39L690 168Z', '#fffdfa80', '#fff', 5)
      move(3, 379, 306, 540, 269, 118, () => toy('square', 0, 0, 246))
      box(476, 258, 128, 98, 15, cream, ink)
      for (let i = 0; i < 3; i++) {
        const x = 498 + 41 * i
        box(x - 17, 284, 34, 54, 6, ['#ed8068', '#7ac86a', '#60b6d3'][i], ink, 3)
        box(x - 17, 270, 34, 17, 4, cream, ink)
      }
      move(6, 696, 217, 540, 112, 54, () => at(0, 0, 0, 1, 0.53, () => toy('triangle', 0, 0, 335)))
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const q = (time * 0.49 + i * 0.3) % 1
          e(
            540 + side * (146 + i * 17),
            44 + 283 * q,
            4 * second,
            12 * second,
            '#549ccf',
            '',
            0,
            0.19,
          )
        }
      break
    }
    case 'calm': {
      const on = answers[0] === 'Мне нужен свет'
      const book = answers[1] === 'Я хочу посмотреть книгу'
      const light = on ? first : 0
      e(591, 112, 61, 61, cream, '#fbd886', 3)
      for (const [x, y] of [
        [637, 53],
        [675, 140],
        [552, 191],
      ])
        star(x, y, 11, cream, 4)
      if (light) e(433, 154, 154, 154, glow(433, 154, 154, '#ffe88ddf', '#ffcc3400'))
      l('M433 -2V91', ink, 5)
      box(393, 99, 80, 118, 19, on && first > 0.5 ? '#fff09c' : '#dce2ef', ink, 4)
      e(433, 161, 14 * light, 23 * light, '#ffb039')
      for (const y of [92, 202]) box(382, y, 102, 21, 8, '#63b9ac', ink)
      e(537, 378, 195, 32, '#37375c55')
      if (second)
        at(539, 314, 0, second, second, () => {
          if (book) {
            box(-166, -84, 332, 169, 17, teal, ink, 4)
            for (const side of [-1, 1])
              at(0, 0, 0, side, 1, () => {
                p('M0 -66Q77 -104 152 -72V66Q76 34 0 74Z', cream, ink, 3)
                toy(side === 1 ? 'poppy' : 'bird', 76, -9, 109)
              })
          } else {
            p('M-132 -68Q0 -34 132 -68L149 46Q0 88 -149 46Z', '#c5a7df', ink, 4)
            for (const x of [-60, 0, 60]) star(x, 0, 20, cream)
          }
        })
      break
    }
  }
  c.restore()
}
