import { pen, type Paper, ink, sun, cream, teal, coral } from './ink'
import { pose, shadow, drawActor } from './puppet'
import { packs } from '../../content/lessons/shortGames'
import type { WorldId } from '../../content/lessons/library'

// A single sheet for the map, the cards and the greeting. Origin at the shoreline,
// picture bounds (-140, -132) .. (140, 52). A gesture always lands back on the still.
export const greetingSeconds = 2
export function drawIslet(c: Paper, world: WorldId, seconds = 0, goodbye = false) {
  const { path, oval, line, at, box, star, flower, wash, glow } = pen(c)
  const t = Math.min(greetingSeconds, Math.max(0, seconds))
  const beat = Math.sin((t * Math.PI) / 2) ** 2
  const sway = beat * Math.sin(t * Math.PI * 1.65)
  const cold = world === 'space' || world === 'calm',
    water = world === 'sea'
  const grass = cold ? '#7661ad' : water ? '#209f9d' : '#44985f'
  const light = cold ? '#e1d4fa' : water ? '#c6fbdf' : '#d9f08c'
  const brown = '#844630',
    gold = '#eda13c',
    paper = '#fffbeb',
    red = '#ae3f3d',
    sky = '#91e2f3'
  // Shallows, scalloped sand bank and raised turf
  oval(0, 17, 134, 34, '#13879436')
  oval(0, 12, 128, 34, '#c3f7eaad', '#f9ffffbc', 2)
  line('M-131 10Q-128 24 -107 27M100 34Q125 30 130 17M-92 -12Q-104 -12 -110 -7', '#fffde1', 3)
  const shore =
    'M-112 3C-117 -12 -81 -22 -51 -21Q-26 -33 26 -23C63 -27 89 -17 98 -11C133 7 102 23 79 25C54 36 -2 33 -24 31C-45 37 -82 25 -86 22Q-113 19 -112 3Z'
  at(0, 8, 0, 1, 1, () => path(shore, wash(0, 30, '#eda25e', '#c47b4b'), '#336b76', 2.8))
  path(shore, wash(-6, 32, '#ffe399', '#ffcc77'), '#fff4b8', 3)
  at(0, -4, 0, 0.94, 0.88, () => path(shore, grass))
  at(0, -10, 0, 0.94, 0.87, () =>
    path(shore, wash(-22, 43, light, cold ? '#a498eb' : water ? '#53dcca' : '#8bcd68')),
  )
  for (const [x, y] of [
    [-89, 14],
    [-75, 20],
    [70, 20],
    [97, 14],
    [-24, 25],
    [35, 26],
  ]) {
    oval(x, y, 4, 2, '#de9146')
    oval(x + 7, y - 3, 2, 1, cream)
  }
  function sprig(x: number, y: number, k: number, mirror = 1) {
    at(x, y, 0, k * mirror, k, () => {
      for (const [i, a] of [-0.9, -0.23, 0.51].entries())
        at(0, 0, a, 1, i === 1 ? 1.25 : 0.84, () => {
          const leaf = cold
            ? ['#6354ac', '#897be2', '#b9adfb']
            : water
              ? ['#126e88', '#18ad9c', '#74e3b2']
              : ['#13685b', '#32ac76', '#a9df58']
          path('M0 2Q-23 -26 0 -38Q23 -30 0 2', wash(-38, 40, leaf[i], leaf[0]), leaf[0], 2)
          line('M0 -3L0 -27', light, 1.8)
        })
    })
  }
  function sparkle(x: number, y: number, r: number) {
    star(x, y, r * (1 + 0.26 * beat), paper, 4, 0.36, '#efae4c')
  }
  function cloud(x: number, y: number, k: number) {
    at(x, y, 0, k, k, () => {
      path(
        'M-30 0C-52 -1 -47 -29 -28 -26C-24 -54 14 -53 18 -30Q35 -33 34 -20C54 -18 49 2 32 2Z',
        wash(-29, 35, '#fffcf2', '#c4e7f2'),
        '#6399bb',
        2.2,
      )
      line('M-19 -31Q-10 -45 5 -35', '#fff', 4)
    })
  }
  function pine(x: number, y: number, k: number) {
    at(x, y, 0, k, k, () => {
      box(-5, -39, 11, 41, 4, '#a26942', brown)
      for (let n = 0; n < 3; n++)
        at(0, -18 - 21 * n, 0, 1 - 0.17 * n, 1 - 0.08 * n, () => {
          path(
            'M-32 -5Q-15 -22 -6 -48Q0 -62 7 -48Q17 -21 32 -5C41 7 15 5 6 3Q0 10 -8 3C-31 7 -36 2 -32 -5Z',
            wash(-44, 54, n === 2 ? '#a5d953' : '#68c671', '#118567'),
            '#19665c',
            2.6,
          )
          line('M-21 -10L-12 -23M-6 -9L-4 -14', '#b1eb87', 3)
        })
    })
  }
  if (!cold && !water) {
    if (world === 'forest' || world === 'home') pine(-89, -4, 0.85)
    else {
      oval(-82, -18, 24, 18, wash(-35, 36, '#91d668', '#2c9762'), '#377656', 2)
      oval(-93, -11, 23, 14, wash(-25, 28, '#b1e469', '#35985c'), '#377656', 2)
    }
  } else if (cold) {
    cloud(-80, -4, 0.9)
    sparkle(-100, -69, 7)
  }
  sprig(94, 3, 0.98)
  sprig(-101, 6, 0.72, -1)
  oval(47, 2, 54, 10, '#37355336')

  switch (world) {
    case 'forest': {
      pine(47, -6, 1.03)
      pine(83, -4, 0.72)
      function mushroom(x: number, y: number, k: number) {
        at(x, y, sway * 0.12, k, k, () => {
          box(-10, -30, 20, 30, 9, wash(-28, 25, '#d2925a', cream), brown)
          path(
            'M-26 -25C-32 -35 -16 -55 -1 -55C15 -55 33 -32 25 -25Q0 -17 -26 -25Z',
            wash(-54, 36, '#ff9859', '#e33639'),
            red,
          )
          oval(0, -45, 6, 5, paper)
          oval(-16, -34, 4, 4, paper)
          oval(15, -34, 5, 4, paper)
        })
      }
      mushroom(29, 9, 1)
      mushroom(72, 11, 0.64)
      break
    }
    case 'farm':
    case 'home': {
      const barn = world === 'farm'
      const roof = barn ? 'M-8 -41L4 -77L48 -98L93 -77L105 -41' : 'M-10 -43L46 -93Q49 -96 54 -91L105 -43'
      box(69, -93, 13, 39, 3, coral, red)
      box(65, -98, 21, 10, 3, red)
      at(76, -104 - beat * 9, 0, 1, 1, () => {
        oval(0, 0, 8, 5, '#fffbebd9')
        oval(11, -6, 10, 6, '#fffbedce')
      })
      path(
        'M2 1V-49L13 -73L47 -91L85 -73L96 -52V1Z',
        wash(-80, 85, barn ? '#ff9663' : '#fff9d4', barn ? '#d94542' : '#ffba4b'),
        brown,
      )
      if (barn) for (let i = 11; i < 96; i += 11) line('M' + i + ' -54v52', '#bb433d', 2)
      line(roof, brown, 15)
      line(roof, barn ? '#45668b' : coral, 10)
      line(barn ? 'M8 -76L46 -94L90 -74' : 'M0 -49L48 -90L97 -48', barn ? '#90bfd2' : '#ffac63', 2.6)
      oval(48, -62, 12, 12, '#47627b', cream, 4)
      line('M37 -62H59M48 -73V-51', cream, 3)
      if (barn) {
        box(22, -39, 52, 41, 1, '#ba4239', cream, 4)
        line('M24 -36L72 0M72 -36L24 0M48 -36V0', cream, 3.8)
        for (const [x, y] of [
          [72, -3],
          [92, -2],
          [83, -13],
        ]) {
          line('M' + x + ' ' + y + 'l-2 -13', brown, 3)
          oval(x + 5, y - 10, 6, 3, '#65b341', '', 0, -0.45)
          oval(x, y, 9, 9, coral, red, 2)
          oval(x - 3, y - 4, 2, 2, cream)
        }
        box(67, 0, 32, 11, 2, gold, brown, 2)
      } else {
        box(14, -35, 27, 37, 5, teal, '#28655c')
        oval(33, -15, 3, 3, sun)
        box(54, -36, 28, 23, 2, sky, cream, 4)
        line('M54 -24H82M68 -36V-14', cream, 3)
        for (let i = 0; i < 4; i++) box(50 + i * 13, -12, 9, 22, 4, paper, '#b57449', 1.8)
        box(46, -5, 58, 7, 1, cream, brown, 1.7)
      }
      break
    }
    case 'letters': {
      at(80, -41, 0.38 + sway * 0.12, 1, 1, () => {
        box(-8, -48, 16, 80, 4, sun, brown)
        box(-8, -51, 16, 13, 4, '#fa797a', red)
        line('M-8 -35H8', '#608dad', 5)
        path('M-8 30L0 49L8 30Z', cream, brown, 2)
        line('M-2 43L0 49L2 43', ink, 3)
        line('M-3 -28V24', cream, 3)
      })
      const letter = 'M9 -31L30 -88Q33 -94 36 -88L57 -31M17 -49H49'
      line(letter, red, 17)
      line(letter, coral, 12)
      line('M10 -39L28 -86', '#ffba80', 3)
      path('M-3 -20H102V5L52 12L-3 6Z', '#368baa', '#284868')
      path(
        'M1 -28Q28 -38 50 -21Q71 -36 97 -27V0Q66 -6 50 8Q33 -5 1 1Z',
        wash(-28, 36, '#fffef5', '#ffe3a8'),
        brown,
        2.3,
      )
      line('M50 -20V6M10 -19Q27 -23 40 -16M60 -15Q73 -23 89 -18M12 -10Q26 -13 38 -8', '#dfa15d', 2.7)
      break
    }
    case 'numbers': {
      function block(x: number, y: number, color: string, number: string, angle = 0) {
        at(x, y, angle, 1, 1, () => {
          box(-22, -22, 45, 48, 6, '#e49540', brown, 2)
          box(-22, -22, 45, 44, 6, color, cream, 3)
          line(number, cream, 5.5)
          line('M-16 -10V-15H-10', '#ffffffa8', 2)
        })
      }
      block(23, -17, '#199c91', 'M-9 -7L1 -13V12M-7 12H8')
      block(74, -17, '#5082d5', 'M-9 -5C-8 -18 12 -17 8 -4Q6 2 -9 12H10')
      block(
        48,
        -67 - 7 * beat,
        '#e75f4f',
        'M-8 -10C6 -20 16 -2 0 -1C15 0 7 20 -9 10',
        sway * 0.09 - 0.07,
      )
      sparkle(93, -77, 9)
      break
    }
    case 'space': {
      oval(28, -86, 21, 21, wash(-108, 44, '#ffda82', '#e26a91'), '#995073', 2.5)
      oval(28, -86, 34, 7, '', '#fff5ae', 4, -0.41)
      sparkle(103, -100, 7)
      sparkle(6, -49, 7)
      at(62 + beat * 4, -47 - 10 * beat, 0.33 + sway * 0.1, 1, 1, () => {
        path('M-12 31Q-12 51 0 60Q14 48 12 31', gold, red)
        path('M-6 34L0 53L6 34', cream)
        path('M-16 -6Q-39 0 -37 37L-13 24H13L37 37Q37 -2 16 -6', coral, red)
        path('M-16 31Q-33 -22 0 -58Q34 -23 16 31Z', wash(-53, 80, paper, cream, '#aed6e9'), '#494974')
        path('M-16 -33Q-11 -48 0 -58Q11 -48 16 -33Q0 -28 -16 -33Z', coral, red, 2)
        oval(0, -8, 13, 13, '#244879', '#438ca9', 4)
        oval(-4, -12, 5, 4, sky)
        box(-16, 26, 32, 9, 3, '#419fb3', '#494974')
      })
      for (const x of [17, 82, -90]) oval(x, 7, 9, 4, '#73609e', '#ccbbfa', 2)
      break
    }
    case 'studio': {
      at(46, -39, -0.45, 1, 1, () => {
        path(
          'M-49 6C-49 -53 24 -64 48 -24C69 14 35 21 26 9C12 -2 4 13 16 23C33 43 -2 54 -30 37Q-50 22 -49 6Z',
          wash(-40, 90, '#fff1b3', '#e4a256'),
          brown,
        )
        oval(-8, 15, 9, 11, '#976042', '#ffe4a3', 3)
        const paints = [coral, '#ffb724', '#7ebc38', '#19aeac', '#5870d9', '#a065d5']
        paints.forEach((paint, i) => {
          const a = 2.5 + i * 0.75
          const x = 37 * Math.cos(a),
            y = 30 * Math.sin(a) - 4
          oval(x, y, 10, 9, paint, '#ffefb4', 2)
          oval(x - 3, y - 3, 4, 2, '#ffffffad')
        })
      })
      at(69, -27, 0.39 + 0.24 * sway, 1, 1, () => {
        box(-5, -52, 11, 95, 6, '#eb6247', brown)
        path('M-8 -52Q-20 -65 0 -94Q0 -84 10 -76Q22 -61 7 -52Z', '#774455', ink, 2)
        path('M-13 -65Q-11 -80 0 -94Q2 -84 9 -76L12 -69L3 -72L0 -64L-5 -69Z', '#22b7b3')
        box(-9, -55, 19, 19, 3, '#cde6ef', '#4a617f')
        line('M-5 -51V-41', paper, 2)
      })
      break
    }
    case 'feelings': {
      at(52, -46 - 6 * beat, 0.09 * sway, 1, 1, () => {
        path(
          'M-17 30L-34 47L-32 18C-77 -19 -42 -65 -6 -42L1 -35C28 -70 79 -26 42 9Q23 30 1 41Z',
          wash(-51, 90, '#ffab89', '#f95169'),
          red,
        )
        line('M-42 -20Q-40 -37 -23 -37', '#ffecc5', 5)
        for (const a of [-1, 1]) {
          oval(16 * a, -9, 4, 7, ink)
          oval(16 * a - 1, -12, 1.8, 2, paper)
          oval(26 * a, 1, 7, 4, '#ffc088')
        }
        line('M-8 3Q0 14 8 3', ink, 3.5)
      })
      sparkle(7, -96, 7)
      sparkle(92, -93, 6)
      break
    }
    case 'calm': {
      at(42, -57 - 5 * beat, -0.1 + sway * 0.1, 1, 1, () => {
        path(
          'M8 -53C-45 -56 -65 10 -19 34C10 51 39 34 46 6C1 26 -24 -22 8 -53Z',
          wash(-49, 84, '#fff7ac', sun),
          gold,
        )
        line('M-33 -22Q-31 -31 -21 -36', paper, 4)
        line('M-30 -7Q-25 -1 -20 -7', ink, 3)
        oval(-30, 3, 6, 3, '#ff9f72')
      })
      sparkle(72, -91, 14)
      sparkle(99, -60, 7)
      sparkle(45, -72, 5)
      cloud(52, -2, 1.18)
      cloud(7, 8, 0.63)
      break
    }
    case 'sea': {
      for (const x of [12, 86]) {
        at(x, 4, 0, x === 12 ? 0.65 : 0.86, 0.83, () => {
          const branch = 'M0 0L-1 -35M0 -16Q-26 -16 -20 -42M1 -9Q23 -10 19 -26'
          line(branch, '#a74848', 12)
          line(branch, '#ff8065', 8)
        })
      }
      at(49 - 6 * beat, -57 - 4 * sway, sway * 0.1, 1, 1, () => {
        path('M27 -4Q57 -40 55 -14Q47 -2 55 16Q56 37 26 9', sun, red)
        path('M-18 -20Q4 -47 20 -24L26 -8L5 34L-14 22', sun, red)
        oval(-5, 0, 41, 27, wash(-24, 52, '#ffcb56', '#ff8141'), red)
        line('M-11 -23Q-2 -1 -11 23M12 -21Q24 0 12 21', paper, 9)
        oval(-26, -6, 7, 8, ink)
        oval(-28, -9, 3, 3, paper)
        line('M-42 3Q-36 11 -28 6', red, 3)
        path('M-2 6Q18 -8 13 12Q6 20 -2 6', sun, red, 2)
      })
      for (const [x, y, r] of [
        [-3, -80, 6],
        [12, -100, 9],
        [31, -113, 4],
      ]) {
        oval(x, y - 6 * beat, r, r, '#81dbebe8', '#fff', 2)
        oval(x - 1, y - 2 - 6 * beat, r * 0.34, r * 0.3, paper)
      }
      break
    }
    case 'jobs': {
      box(4, -75, 89, 79, 4, '#ffdd9f', brown)
      box(11, -57, 75, 38, 4, '#71515b', brown)
      box(16, -92, 66, 25, 10, teal, '#235866')
      at(49, -79, -0.24 + sway * 0.2, 1, 1, () => {
        oval(0, 0, 24, 9, gold, cream, 2)
        line('M-12 -7L-8 -2M-3 -8L1 -2M6 -8L10 -2', cream, 3)
      })
      for (let i = 0; i < 7; i++) {
        at(-3 + i * 15, -68, 0, 1, 1, () => {
          path('M0 0H15V16Q7 31 0 16Z', i % 2 ? paper : coral, red, 1.6)
        })
      }
      for (const x of [22, 48, 74]) {
        oval(x, -26, 13, 12, '#ec9f47', brown, 2)
        at(x, -26, 0, 1, 1, () => line('M-6 -8L-3 -4M1 -8L4 -4', cream, 3))
      }
      box(-1, -20, 99, 10, 4, gold, brown)
      box(12, -9, 74, 13, 2, '#3ca39a')
      break
    }
    case 'transport': {
      box(-1, -1, 106, 11, 4, '#66717e')
      line('M6 5H22M45 5H56M78 5H93', cream, 3)
      at(57 + 6 * beat, -29 + sway, 0, 0.89, 0.89, () => {
        box(-50, -42, 97, 64, 14, wash(-41, 60, '#fff17d', '#ffac25'), brown)
        box(-12, -49, 35, 9, 4, cream, brown, 2)
        for (let i = 0; i < 3; i++) {
          const x = -43 + i * 29
          box(x, -32, 24, 26, 5, wash(-34, 32, '#5592bc', sky), '#48516a')
          at(x, -32, 0, 1, 1, () => line('M5 12L12 5M9 16L19 6', '#dbfaff', 3))
        }
        line('M-47 3H45', '#c36b32', 4)
        box(-55, 9, 106, 10, 4, '#e27632', brown, 2)
        oval(43, 4, 6, 6, paper, gold, 2)
        for (const x of [-28, 26]) {
          oval(x, 22, 13, 13, '#454058', ink)
          oval(x, 22, 7, 7, '#c7e4ee')
          oval(x, 22, 3, 3, '#65546c')
        }
      })
      break
    }
  }
  const hero = packs[world].hero
  const scale = hero === 'pryg' ? 0.31 : hero === 'tosha' ? 0.3 : 0.365
  const action = goodbye
    ? 'goodbye'
    : world === 'calm'
      ? 'happy'
      : world === 'space' || world === 'forest' || world === 'studio'
        ? 'point_right'
        : 'wave'
  at(hero === 'tosha' ? -57 : -44, 14, 0, scale, scale, () => {
    const rig = pose(hero, action, t, t * beat, t === 0 || t === greetingSeconds)
    shadow(c, hero, rig)
    drawActor(c, hero, rig)
  })
  sprig(-85, 15, 0.51)
  sprig(92, 13, 0.45, -1)
  if (!cold && !water) {
    flower(-89, 5, 8)
    flower(-74, 13, 6, '#ff897a')
    flower(86, 10, 6.6)
  } else {
    star(-89, 9, 9, sun, 5, 0.57, '#d9824a')
    sparkle(83, 11, 6)
  }
}
