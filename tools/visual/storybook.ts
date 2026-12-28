// Illustrated cards, sets and cover. The live player needs just the finished sheets.
import {
  pen,
  type Paper,
  ink,
  cream,
  tau,
  sun,
  coral,
  teal,
} from '../../packages/character-system/ink'
import { drawActor, pose } from '../../packages/character-system/puppet'
import type { GuideId } from '../../packages/character-system/guideData'
export { drawActor, pose }
export { drawIslet } from '../../packages/character-system/islet'
const blue = '#459ecb',
  red = '#eb5253',
  green = '#65ac5c',
  honey = '#e88a43',
  lilac = '#ab89e0'
const { cos, sin } = Math
function toy(c: Paper, id: string) {
  const { at, path: p, line: l, box: r, oval: e, star, text, flower } = pen(c)
  const sides = [-1, 1]
  const glyphs: Record<string, string> = {
    one: '1',
    two: '2',
    three: '3',
    four: '4',
    five: '5',
    em: 'М',
    es: 'С',
    de: 'Д',
    asking: '?',
    help: '?',
  }
  function eyes(x: number, y: number, size = 1) {
    at(x, y, 0, size, size, () => {
      for (const s of sides) {
        e(s * 16, 0, 5, 7, ink)
        e(s * 16 - 1, -2, 2, 2, cream)
        e(s * 23, 10, 6, 3, '#ff9681')
      }
      l('M-6 7Q0 15 6 7', ink)
    })
  }
  function wheel(x: number, y: number) {
    e(x, y, 16, 16, '#53657a', ink, 4)
    e(x, y, 8, 8, cream, ink)
  }
  function leaf(x: number, y: number, a = -0.55) {
    e(x, y, 14, 7, green, '#416948', 2, a)
  }
  function pair(f: () => void) {
    for (const s of sides) at(42 * s, 0, 0, s, 1, f)
  }
  if (id in glyphs || id.startsWith('price')) {
    const price = id.startsWith('price')
    if (price) {
      e(0, 0, 73, 73, '#ffbd3b', ink, 5)
      e(0, 0, 59, 59, '#ffde64', '#eb922b', 5)
    } else
      r(-66, -73, 132, 146, 34, id === 'help' ? teal : id === 'asking' ? lilac : '#ffefd6', ink, 5)
    text(
      glyphs[id] ?? id.slice(-1),
      0,
      0,
      116,
      id === 'help' || id === 'asking'
        ? 'white'
        : price
          ? '#934526'
          : id.length === 2
            ? '#803e92'
            : '#15666d',
    )
  } else if (['glad', 'sad', 'surprised', 'quiet', 'rest', 'friend', 'nearby'].includes(id)) {
    const face = (color: string) => {
      e(0, 0, 75, 75, color, ink, 5)
      for (const s of sides) {
        e(29 * s, -9, 9, 13, ink)
        e(29 * s - 2, -14, 3, 4, 'white')
        e(45 * s, 19, 12, 7, '#f18e7f')
      }
      if (id === 'sad') {
        l('M-21 37Q0 15 21 37', ink, 6)
        p('M-40 4Q-59 33 -41 33Q-23 33 -40 4', blue, ink)
      } else if (id === 'surprised') e(0, 26, 14, 19, ink)
      else if (id === 'quiet') l('M-12 21H12', ink, 5)
      else p('M-24 16Q0 25 24 16Q0 65 -24 16', coral, ink, 5)
    }
    if (id === 'friend' || id === 'nearby')
      for (const s of sides)
        at(40 * s, 0, s * 0.08, 0.54, 0.54, () => face(s === 1 ? sun : '#85dac8'))
    else {
      face(id === 'sad' ? '#acd9ef' : sun)
      if (id === 'quiet') {
        l('M-71 -7C-85 -122 85 -122 71 -7', teal, 11)
        for (const s of sides) r(70 * s - 13, -20, 26, 52, 11, teal, ink)
      }
      if (id === 'rest') text('zZ', 39, -63, 36, ink)
    }
  } else if (id === 'circle') e(0, 0, 74, 74, '#46beda', ink, 5)
  else if (id === 'triangle') p('M0 -76L82 69H-82Z', coral, ink, 5)
  else if (id === 'square') r(-69, -69, 138, 138, 9, sun, ink, 5)
  else if (id === 'ball') {
    e(0, 0, 73, 73, '#ffebaa', ink, 5)
    p(
      'M-73 0Q-38 -52 33 -20Q49 -48 2 -73A73 73 0 0 0 -73 0 M28 -19Q-55 -14 -46 56Q-18 80 9 72Q-15 18 28 -19',
      red,
    )
    p('M30 -20Q5 53 56 46Q87 9 63 -36Q42 -37 30 -20', blue)
    e(30, -20, 14, 12, cream, ink)
  } else if (id === 'apple' || id === 'pear') {
    p(
      id === 'apple'
        ? 'M0 -38C-82 -86 -89 46 -36 66Q-22 72 0 65Q22 72 36 66C89 46 82 -86 0 -38'
        : 'M0 -52C-40 -51 -21 -16 -51 10C-94 92 90 97 53 11C24 -19 37 -52 0 -52',
      id === 'apple' ? red : '#bbd447',
      ink,
      5,
    )
    l('M0 -38Q0 -66 -13 -78', ink, 7)
    at(20, -68, 0, 1.65, 1.65, () => leaf(0, 0))
    e(-37, -11, 7, 14, '#ffeff1a3', '', 0, 0.46)
  } else if (id === 'carrot') {
    for (const a of [-0.7, 0, 0.65])
      at(18, -27, a + 0.42, 1, 1, () => e(0, -25, 10, 33, green, ink))
    p('M-58 73Q-83 68 -12 -40Q4 -59 42 -27Q63 -3 47 9Q18 36 -58 73', '#ff8b32', ink, 5)
    l('M-22 -21l22 12 M15 29l-19 -12 M-46 22l13 8', '#bd5031', 5)
  } else if (id === 'poppy') {
    l('M-4 79Q-19 41 0 -9', '#327552', 8)
    for (const s of sides) at(24 * s, 41 + 10 * s, 0, 2 * s, 2, () => leaf(0, 0))
    flower(0, -26, 55, red)
    e(0, -26, 14, 14, ink)
  } else if (id === 'juice' || id === 'drink') {
    l('M0 -12L6 -68 L46 -82', ink, 11)
    l('M0 -12L6 -68 L46 -82', teal, 6)
    p('M-54 -39H54L41 69H-41Z', '#dcf6fe', ink, 5)
    p('M-47 -17Q0 -7 47 -17L37 64H-37Z', id === 'juice' ? sun : blue)
    l('M-30 -2L-25 42', cream, 6)
    if (id === 'juice') {
      e(9, 20, 22, 22, honey, cream)
      star(9, 20, 20, cream, 8, 0.2)
    }
  } else if (id === 'bun') {
    e(0, 9, 79, 54, '#e09049', ink, 5)
    e(-1, 1, 74, 46, '#ffc872')
    for (const s of [-1, 0, 1])
      at(34 * s, -15, -0.23, 1, 1, () => l('M-6 -17Q9 -9 11 8', '#d9813a', 9))
  } else if (id === 'cheese') {
    p('M-71 -7L52 -67Q80 -45 77 -6L61 56H-70Z', sun, ink, 5)
    p('M-70 -7L52 -67Q80 -45 77 -6Z', '#ffee78', ink, 4)
    for (const [x, y, s] of [
      [-40, 27, 15],
      [7, 13, 9],
      [37, 37, 11],
      [30, -36, 10],
    ])
      e(x, y, s, s * 0.85, honey)
  } else if (id === 'honey') {
    r(-58, -47, 116, 118, 34, '#ec8a33', ink, 5)
    r(-46, -72, 92, 30, 9, teal, ink, 4)
    p(
      'M-52 -39Q-9 -53 51 -38L53 -10Q41 2 33 -17Q22 -26 15 -21V-2Q-1 20 -12 -14Q-35 -24 -49 -7Z',
      sun,
      ink,
    )
    r(-49, 11, 98, 44, 10, cream)
    text('МЁД', 0, 33, 31, '#974929')
  } else if (id === 'boots' || id === 'shoes' || id === 'sandals' || id === 'socks') {
    pair(() => {
      const h = id === 'boots' || id === 'socks'
      p(
        h ? 'M-34 -62H19V8Q55 16 41 56H-34Z' : 'M-34 -18Q0 -4 7 -17Q12 7 29 5Q50 8 41 45H-34Z',
        h ? (id === 'boots' ? sun : '#fb9893') : id === 'shoes' ? blue : '#6accab',
        ink,
        4,
      )
      if (h) {
        r(-38, -64, 61, 19, 6, id === 'boots' ? honey : cream, ink)
      } else l('M-1 -5L-19 7M14 3L-8 19', cream, 7)
      l(h ? 'M-33 47H39' : 'M-33 37H39', ink, 6)
    })
  } else if (id === 'scarf') {
    at(27, 14, -0.24, 1, 1, () => {
      r(-22, -61, 44, 131, 7, coral, ink, 4)
      l('M-19 39H19M-19 52H19', cream, 6)
    })
    r(-76, -39, 142, 58, 23, coral, ink, 5)
    for (const x of [-46, -23, 0, 23]) l(`M${x} -35l14 49`, cream, 7)
  } else if (id === 'cap') {
    e(0, -64, 23, 23, sun, ink, 4)
    r(-58, -55, 116, 96, 48, blue, ink, 5)
    r(-69, 13, 138, 44, 16, teal, ink, 5)
    star(0, 32, 16, cream)
  } else if (id === 'coat') {
    p(
      'M-24 -60L-54 -44 -81 25 -53 39 -39 12 -41 69H41L39 12 53 39 81 25 54 -44 24 -60Z',
      teal,
      ink,
      5,
    )
    l('M0 -53V65', cream, 6)
    r(-35, -66, 70, 28, 12, sun, ink)
    for (const s of sides) r(25 * s - 11, 25, 22, 26, 7, sun, ink)
  } else if (id === 'pack') {
    r(-24, -79, 48, 40, 12, cream, ink, 6)
    r(-61, -56, 122, 126, 35, blue, ink, 5)
    r(-53, 5, 106, 60, 16, coral, ink, 4)
    l('M-44 22H42', cream, 5)
    star(0, -24, 20, sun)
  } else if (id === 'bear' || id === 'squirrel' || id.startsWith('rabbit')) {
    at(0, 82, 0, 0.493, 0.493, () => {
      const hero = id === 'bear' ? 'plyusha' : id === 'squirrel' ? 'iskorka' : 'pryg'
      drawActor(c, hero, pose(hero, 'idle', 0, 0, true))
    })
    if (id.startsWith('rabbit') && id !== 'rabbit0') {
      r(-22, -1, 44, 46, 11, teal, ink)
      l('M0 1V44', cream, 3)
      for (const s of sides)
        if (id >= 'rabbit2') r(s * 16 - 14, 56, 28, 26, 7, id === 'rabbit2' ? cream : sun, ink)
      if (id === 'rabbit4') r(-42, -54, 84, 16, 7, coral, ink)
    }
  } else if (id === 'fish' || id === 'catfish') {
    p('M-44 0L-82 -40V40Z', coral, ink, 4)
    p('M-28 -28Q-10 -80 26 -36', coral, ink)
    e(7, 0, 62, 43, id === 'catfish' ? blue : sun, ink, 5)
    e(33, -4, 9, 12, ink)
    e(30, -7, 4, 4, cream)
    p('M3 2Q-23 -27 -24 11Q-17 31 3 2', coral, ink)
    if (id === 'catfish') l('M44 23Q73 4 85 25M44 26Q82 20 83 45', ink, 3)
  } else if (id === 'bird' || id === 'duck') {
    p(
      'M-61 1L-80 -15Q-89 56 -8 61Q67 62 49 -2C73 -77 -10 -85 -13 -16Z',
      id === 'duck' ? sun : blue,
      ink,
      5,
    )
    p('M26 9Q-16 -10 -47 15Q-33 58 26 9', cream, ink)
    p('M49 -37L83 -21 50 -13Z', honey, ink)
    e(24, -29, 9, 9, ink)
    e(26, -33, 3, 3, cream)
  } else if (id === 'dino') {
    p(
      'M-84 -44L-43 -19 -11 -28 9 -61Q38 -82 55 -48Q88 -52 80 -16Q73 -5 42 -6L42 46Q62 73 14 67L6 43H-24Q-8 77 -52 65L-50 29Q-82 6 -84 -44',
      green,
      ink,
      5,
    )
    l('M-43 -19l10 -18 9 14 12 -16 6 8', '#db8246', 8)
    eyes(46, -32, 0.65)
  } else if (id === 'hollow' || id === 'nest' || id === 'pond') {
    if (id === 'hollow') {
      r(-52, -76, 104, 152, 17, '#af6949', ink, 5)
      e(0, -9, 36, 47, '#513447', '#efad66', 6)
      l('M-22 68V46M33 -70V-54', ink)
    }
    if (id === 'nest') {
      for (const x of [-34, 0, 34]) e(x, -21, 20, 26, cream, ink)
      p('M-78 -8H78Q66 63 0 57Q-76 57 -78 -8', '#d08249', ink, 5)
      l('M-53 4L36 37M-33 34L43 2M-60 23L-7 3', '#8a4e36', 5)
    }
    if (id === 'pond') {
      e(0, 18, 83, 44, '#50bde1', ink, 4)
      l('M-50 31H-5M0 5H25', cream, 5)
      leaf(38, 17)
      flower(44, 3, 16)
      l('M-56 0L-70 -42M-46 0L-47 -53', green, 7)
    }
  } else if (id.startsWith('rocket')) {
    const n = Number(id.slice(-1))
    p('M-35 -31L0 -81 35 -31V49L54 71L27 61H-27L-54 71L-35 49Z', cream, ink, 4)
    for (const s of sides) p(`M${30 * s} 5L${58 * s} 68L${30 * s} 55Z`, coral, ink)
    r(-32, -20, 64, 70, 3, n >= 2 ? sun : cream, ink)
    p('M-35 -30L0 -81 35 -30Z', n >= 3 ? coral : cream, ink)
    e(0, 4, 18, 18, n >= 1 ? blue : cream, ink, 4)
    l('M-18 61L-9 81L0 70L9 81L18 61', honey, 6)
  } else if (id === 'bus' || id === 'car' || id === 'train') {
    if (id === 'car') r(-47, -48, 93, 70, 22, '#bbecfa', ink, 5)
    else {
      r(-72, -58, 144, 72, 16, id === 'train' ? teal : sun, ink, 5)
      for (const x of [-44, 0, 44]) r(x - 17, -47, 34, 34, 6, '#d3f4ff', ink)
    }
    r(-80, -9, 160, 53, 13, id === 'car' ? red : id === 'bus' ? sun : teal, ink, 5)
    for (const s of sides) wheel(48 * s, 45)
    e(64, 14, 8, 8, cream)
    if (id === 'train') {
      r(38, -80, 20, 29, 6, coral, ink)
      r(29, -84, 38, 13, 6, red, ink)
    }
  } else if (id === 'plane') {
    p(
      'M-81 -4L-82 -42 -53 -42 -30 -20H-5L-24 -72H-1L39 -20Q96 -16 80 11Q65 25 18 20L-24 68H-48L-22 20Q-65 16 -81 -4',
      blue,
      ink,
      5,
    )
    for (const x of [-29, -6, 17, 40]) e(x, -2, 7, 7, cream)
  } else if (id === 'ship') {
    p('M-80 26H80L44 67H-46Z', coral, ink, 5)
    l('M-4 23V-77', ink, 5)
    p('M4 -73L63 13H4Z', sun, ink)
    p('M-14 -48L-62 13H-14Z', blue, ink)
  } else if (id === 'bridge') {
    r(-81, 30, 162, 31, 14, blue)
    p('M-82 39Q0 -64 82 39L78 58Q0 -17 -78 58Z', honey, ink, 5)
    for (let i = -2; i <= 2; i++) l(`M${36 * i} ${10 * i * i - 16}v-37`, ink, 5)
    l('M-72 -13Q0 -90 72 -13', '#9b5831', 8)
  } else if (id === 'smoke') {
    for (const [x, y, d] of [
      [-32, -25, 34],
      [18, -48, 29],
      [31, 3, 43],
      [-2, 45, 25],
    ])
      e(x, y, d, d, '#a1aabe', '#53637c', 3)
  } else if (id === 'house') {
    r(-61, -20, 122, 92, 9, '#ffdf88', ink, 4)
    p('M-81 -15L0 -76 81 -15Z', coral, ink, 4)
    r(-17, 8, 34, 64, 7, teal, ink)
    for (const s of sides) r(s * 39 - 12, 7, 24, 32, 4, '#b6efff', ink)
  } else throw Error('Missing drawing ' + id)
}

type Theme = [string, string, string, string, string]
const colours: Record<string, Theme> = {
  farm: ['#88d9ed', '#ffefc5', '#a3ce86', '#bfdc72', '#fff1b2'],
  forest: ['#6cbfb9', '#f5f9ae', '#61ad8f', '#91c95f', '#ffe58e'],
  letters: ['#e9afc8', '#fff7cf', '#ca9fc4', '#85c995', '#ffebae'],
  numbers: ['#87cff7', '#fff2ce', '#abb4dc', '#81cfbc', '#ffe1ae'],
  space: ['#202454', '#714d96', '#967bcd', '#7463a9', '#9981c3'],
  sea: ['#79e3ea', '#399cdc', '#358ac1', '#31afb3', '#ffe3a7'],
  jobs: ['#86cfe4', '#ffdfbc', '#c8a6bb', '#78bf92', '#ffdfaa'],
  home: ['#ffefd5', '#ffdfaa', '#edb390', '#fbe0be', '#fbd7a1'],
  feelings: ['#ffaeb3', '#ffedd4', '#cf95c1', '#e9add2', '#fff0c9'],
  transport: ['#86d1f6', '#fff1cb', '#9ebfde', '#75c495', '#8fa9c0'],
  studio: ['#9ddccb', '#f4f9d6', '#75bdac', '#ffd490', '#ffe8bc'],
  calm: ['#aaaddf', '#ffe7bf', '#aa98bf', '#76c9c6', '#ffe2ae'],
}
export function paint(c: Paper, mode: string, id: string, w: number, h: number) {
  const { at, path: p, line: l, box: r, oval: e, star, flower, wash, glow, text } = pen(c)
  const item = (id: string, x: number, y: number, s: number, a = 0) =>
    at(x, y, a, s, s, () => toy(c, id))
  if (mode === 'toys') {
    item(id, w / 2, h / 2, w / 190)
    return
  }
  const cover = mode === 'cover'
  if (cover) id = 'farm'
  const [top, bottom, far, land, sand] = colours[id]
  const inside = id === 'home' || id === 'studio'
  c.scale(w / 1200, h / 600)
  const seed = (i: number) => (1 + sin(247 * i + 23.17)) * 0.5
  function cloud(x: number, y: number, s: number) {
    at(x, y, 0, s, s, () => {
      p(
        'M-58 20C-87 20 -92 -14 -66 -21Q-49 -28 -39 -19C-31 -63 24 -71 39 -27C66 -34 93 5 66 17Q53 25 -58 20Z',
        wash(-55, 82, '#fffefb', '#fffbe7', '#f9dcc9'),
      )
      l('M-27 -27Q-8 -66 20 -40M40 -17Q54 -22 60 -11', '#ffffffc4', 6)
      e(0, 21, 48, 4, '#fff9e782')
    })
  }
  function bush(x: number, y: number, sz: number, tint: string) {
    at(x, y, 0, sz, sz, () => {
      for (const [x, dy, s] of [
        [-63, -6, 34],
        [-29, -20, 39],
        [16, -33, 48],
        [59, -5, 37],
      ])
        e(x, dy, s, s, glow(x - 8, dy - 19, s * 1.54, tint, tint, '#25706b'))
      for (let i = -3; i < 4; i++)
        e(i * 19, -22 - 21 * seed(i), 5, 10, '#fff6ac69', '', 0, i % 2 ? 0.68 : -0.68)
    })
  }
  function tree(x: number, y: number, s: number, tint: string) {
    at(x, y, 0, s, s, () => {
      e(0, 0, 91, 10, '#255d5b32')
      p('M-30 0Q-9 -26 -11 -150H11Q7 -23 27 0Z', wash(-156, 156, '#763d45', '#9e5344', '#c47c50'))
      l('M-8 -57Q-3 -11 -16 -7M2 -29L6 -15', '#ffba694f', 3)
      l('M3 -50Q-24 -91 -61 -102M7 -72L44 -127', '#965446', 11)
      for (const [x, y, rad] of [
        [-51, -133, 51],
        [42, -142, 55],
        [-12, -151, 62],
        [12, -193, 53],
        [-34, -183, 43],
      ]) {
        e(
          x,
          y,
          rad,
          rad,
          glow(x - 6, y - 25, rad * 1.46, tint, tint, id === 'feelings' ? '#b45d87' : '#218973'),
        )
        e(x - 8, y - rad * 0.58, rad * 0.55, rad * 0.24, '#ffffa72f', '', 0, -0.36)
      }
      for (let i = 0; i < 24; i++) {
        const pos = (seed(i + 8) - 0.5) * 133
        e(pos, -129 - seed(i) * 70, 3.6, 7, '#296e662b', '', 0, seed(i) * 3)
      }
      for (let i = 0; i < 12; i++) {
        const x = ((i % 4) - 1.5) * 38
        e(x, -144 - 68 * seed(i), 6, 12, '#ecf49c99', '', 0, i % 2 ? 0.9 : -0.72)
        if (id === 'farm' && i % 3 === 0) {
          e(x, -128 - 46 * seed(i), 12, 12, red)
          e(x - 3, -132 - 46 * seed(i), 3, 3, cream)
        }
      }
    })
  }
  function building(x: number, y: number, size: number, color: string, tower = false) {
    at(x, y, 0, size, size, () => {
      r(-74, -130, 148, 130, 7, wash(-130, 130, '#c07554', color, color), '#91534e', 3)
      l('M-69 -8H69', '#aa584873', 6)
      p('M-87 -126L0 -195 87 -126Z', tower ? '#865da8' : coral, '#91534e', 3)
      r(-20, -75, 40, 75, 18, teal, cream, 4)
      for (const s of [-1, 1]) {
        r(s * 47 - 14, -93, 28, 51, 13, wash(-93, 51, '#297b9f', '#97e4f7'), cream, 5)
        l('M' + (s * 47 - 14) + ' -71h27', cream, 3)
        r(s * 47 - 18, -42, 36, 7, 3, '#c16b49')
      }
      e(11, -35, 3, 3, sun)
      if (tower) {
        for (const s of [-1, 1]) {
          r(63 * s - 22, -174, 44, 174, 4, cream, '#975060', 3)
          p(`M${63 * s - 27} -174l27 -61 27 61Z`, '#df6380', '#975060')
          r(63 * s - 9, -157, 18, 29, 9, blue)
        }
        star(0, -146, 22, sun)
      } else {
        e(0, -148, 14, 14, blue, cream, 4)
        l('M-72 -116H72', cream, 5)
      }
    })
  }
  r(0, 0, 1200, 600, 0, wash(0, 375, top, bottom))
  if (!inside && id !== 'space' && id !== 'sea') {
    const x = id === 'calm' ? 800 : 853
    const sunY = id === 'calm' ? 266 : 131
    e(x, sunY, 329, 329, glow(x, sunY, 329, '#fffdb5ee', '#fffbb27a', '#fff5a500'))
    e(x, sunY, 76, 76, '#fff9bd44')
    e(x, sunY, 61, 61, wash(sunY - 61, 122, '#fffef0', '#fff3ad'))
    cloud(321, 105, 0.82)
    cloud(989, 176, 0.73)
    cloud(677, 69, 0.5)
    for (const x of [482, 553, 574])
      at(x, 138 + seed(x) * 44, 0, 1, 1, () => l('M-16 0Q-8 -8 0 3Q6 -6 17 0', '#688795', 3))
  }
  if (id === 'sea')
    for (let i = 0; i < 7; i++)
      p(
        'M' + (120 + 202 * i) + ' 0l-173 410h99L' + (161 + 202 * i) + ' 0Z',
        wash(0, 405, '#ebfffa68', '#f9ffea00'),
      )
  if (id === 'space') {
    e(702, 111, 529, 250, glow(702, 111, 458, '#b964ac77', '#9060d355', '#b84eaf00'))
    for (let i = 0; i < 80; i++)
      star(600 + 580 * sin(45 * i), 23 + 333 * seed(i), 2 + 5 * seed(i + 7), cream, 4, 0.33)
    at(928, 132, -0.34, 1, 1, () => {
      e(0, 0, 93, 93, wash(-93, 186, '#ffe68f', '#fe8974'))
      e(0, 0, 144, 24, '', '#ffd690', 12)
      p('M-91 0A91 91 0 0 1 91 0', wash(-93, 186, '#ffe68f', '#fe8974'))
      l('M-78 -9Q-44 -27 60 -22', '#fff1bd', 6)
    })
    e(242, 123, 53, 53, glow(218, 103, 79, '#cfffd7', '#92dfdc', '#539ab6'))
    e(217, 115, 12, 12, '#5cbcc7')
    e(262, 147, 16, 16, '#5cbcc7')
    item('rocket3', 424, 110, 0.62, 0.54)
  }
  p('M0 289Q168 195 349 305Q513 200 759 284Q1002 161 1200 257V600H0Z', wash(215, 154, far, bottom))
  p(
    'M0 326Q184 264 393 330Q678 372 843 289Q1121 225 1200 312V600H0Z',
    wash(273, 161, land, land, far),
  )
  // Keep the horizon soft behind the actor. Put the story landmarks on either side.
  if (id === 'farm') {
    at(882, 207, 0, 1, 1, () => {
      p('M-28 -7H28L53 131H-53Z', wash(-7, 142, '#cd875c', cream, '#ffcd78'), '#a3614c', 3)
      p('M-47 -5Q-12 -83 18 -50L47 -5Z', coral, '#993943')
      r(-15, 74, 30, 57, 13, teal, cream, 4)
      for (let i = 0; i < 4; i++)
        at(0, 0, (i * tau) / 4 + 0.54, 1, 1, () => {
          l('M0 0V-101', '#9c5942', 6)
          p('M0 -99H28L16 -29H0Z', '#fff6cf', '#bb8051')
          l('M1 -78H23M1 -54H20', '#eaaf77', 3)
        })
      e(0, 0, 14, 14, sun, '#893f38', 4)
    })
  } else if (id === 'forest') {
    for (let i = 0; i < 18; i++) {
      const h = 0.58 + seed(i) * 0.57
      at(30 + i * 68, 294 + seed(i) * 30, 0, h, h, () => {
        p(
          'M-58 0L-27 -58L-41 -55L-17 -100L-28 -101L0 -163L29 -100L15 -101L42 -57L27 -57L55 0Z',
          wash(-151, 151, '#618f889e', '#93c98674'),
        )
      })
    }
    for (const x of [360, 810]) {
      at(x, 365, (seed(x) - 0.5) * 0.36, 1, 1, () => {
        r(-19, -52, 38, 59, 13, cream, '#97684f')
        p('M-48 -44C-53 -117 42 -115 49 -44Q13 -25 -48 -44', coral, '#a45342')
        e(-19, -67, 10, 8, cream)
        e(9, -81, 8, 7, cream)
        e(23, -56, 7, 6, cream)
      })
    }
  } else if (id === 'letters') {
    c.setLineDash([9, 14])
    l('M90 194C171 56 342 103 278 164C231 207 181 115 386 79', '#fffbed', 5)
    c.setLineDash([])
    at(391, 75, -0.25, 1, 1, () => {
      p('M-50 -24L65 -12L-28 34L-23 5Z', '#fffced', '#af778a', 3)
      p('M-24 5L65 -12L-11 14L-27 32Z', '#bbabd3')
    })
  } else if (id === 'numbers') {
    for (const [i, x] of [253, 844].entries())
      at(x, i ? 120 : 90, 0.12, 1, 1, () => {
        l('M-24 30L-9 63H9L24 30', '#a06651', 2)
        r(-12, 61, 24, 18, 5, '#e79554', '#a46336')
        p('M0 51C-99 -20 -23 -76 23 -45Q89 -14 0 51', i ? '#8869ba' : '#e97369')
        p('M0 51C-58 -21 -11 -62 6 -51Q48 -34 0 51', cream)
        p('M0 51Q-24 -25 0 -52Q18 -26 0 51', i ? '#e39fd4' : '#fdbc63')
      })
  } else if (id === 'feelings') {
    for (const [i, tint] of ['#fd796e', '#fff4a7', '#87d7cb', '#c3a3f0'].entries()) {
      const rad = 308 - 16 * i
      l('M' + (600 - rad) + ' 354a' + rad + ' ' + rad + ' 0 0 1 ' + 2 * rad + ' 0', tint + 'a5', 17)
    }
    cloud(435, 167, 0.6)
    cloud(784, 130, 0.76)
  } else if (id === 'jobs' || id === 'studio') {
    l('M-10 8Q292 135 601 14Q890 135 1210 5', '#955e5e', 3)
    for (let i = 0; i < 18; i++) {
      const t = ((i % 9) + 0.5) / 9
      at(600 * Math.floor(i / 9) + 600 * t, 11 + 246 * t * (1 - t), 0.76 * (t - 0.5), 1, 1, () =>
        p('M-18 0H18L0 38Z', [teal, coral, cream, sun, lilac][i % 5], '#ffffffa8', 2),
      )
    }
  } else if (id === 'transport') {
    at(986, 124, 0, 1, 1, () => {
      r(-38, -26, 76, 209, 5, '#ffbb71', '#a75646')
      p('M-55 -25L0 -102L55 -25Z', '#5b6096', '#48456d')
      e(0, 24, 29, 29, cream, '#974c46', 5)
      l('M0 5V24L17 34', ink, 5)
    })
  } else if (id === 'calm') {
    at(205, 148, 0, 0.97, 0.97, () => {
      p('M-39 167L-25 10H25L39 167', '#fff9e4')
      p('M-30 64H30L33 98H-33Z', '#f28a7b')
      r(-29, -27, 58, 42, 6, '#fff097', '#87536d', 4)
      p('M-38 -27Q-4 -81 38 -27Z', coral, '#98546a')
      p('M0 -14L283 -76V20Z', '#fff9ae6e')
      e(0, -8, 63, 63, glow(0, -8, 63, '#fffec4cc', '#fff78500'))
      e(0, 163, 87, 12, '#967791')
    })
  } else if (id === 'space') {
    for (const x of [53, 606, 1132]) {
      at(x, 82 + 126 * seed(x), -0.43, 1, 1, () => {
        p('M-83 -2L0 -4V3Z', '#fffbdb92')
        star(0, 0, 10, '#fffde3', 4, 0.26)
      })
    }
  }
  if (inside) {
    for (let x = 0; x < 1200; x += 46) l(`M${x} 0V320`, '#ffffff36', 5)
    r(0, 300, 1200, 60, 0, land)
    r(0, 298, 1200, 10, 0, cream)
    r(150, 38, 340, 244, 25, '#9ddbf1', cream, 12)
    cloud(359, 134, 0.84)
    p('M159 213Q289 155 480 249V270H159Z', '#81c582')
    l('M320 47V271M155 174H478', cream, 12)
    if (id === 'home') {
      for (const s of [-1, 1])
        at(320 - s * 169, 33, 0, s, 1, () => {
          p(
            'M-14 -4H86Q79 52 14 146Q40 200 34 252Q4 266 -16 251Z',
            wash(0, 247, '#ffaf87', '#e47561', '#ffc28f'),
            '#c96a5c',
          )
          l('M5 8Q20 54 2 142M40 8L12 125M3 164L14 239', '#ffa794', 6)
          r(-20, 139, 43, 14, 6, sun)
        })
    }
    for (const x of [807, 960, 1113]) {
      r(x - 58, 51, 114, 149, 9, cream, far, 6)
      item(x === 807 ? 'poppy' : x === 960 ? 'house' : 'bird', x, 124, 0.58)
    }
    r(774, 238, 415, 114, 12, '#cd8051')
    if (id === 'studio') {
      for (const [i, tint] of [coral, teal, lilac].entries())
        at(830 + i * 76, 236, 0, 0.88, 0.88, () => {
          e(0, 3, 26, 6, '#7c543e4c')
          r(-20, -36, 40, 36, 9, tint, ink, 2)
          e(0, -35, 21, 7, tint, cream, 3)
          l('M-11 -24V-12', '#ffffff96', 5)
        })
    }
    for (let i = 0; i < 4; i++) {
      r(784 + i * 102, 248, 90, 92, 9, '#985a45')
      item(['ball', 'bear', 'car', 'duck'][i], 830 + i * 102, 296, 0.44)
    }
    r(0, 343, 1200, 257, 0, wash(343, 257, sand, '#ffc38d'))
    for (let i = -7; i <= 7; i++)
      l('M' + (600 + 86 * i) + ' 343l' + i * 43 + ' 257', '#d9875044', 2)
    p('M118 344L479 344L692 600H150Z', '#fff7cc60')
    e(600, 505, 478, 86, '#c2695b44')
    e(600, 497, 478, 85, id === 'home' ? '#ffa687' : '#8cd6b1', cream, 8)
    e(600, 497, 455, 73, '', '#ffffff80', 3)
    if (id === 'studio')
      for (let i = 0; i < 8; i++)
        e(276 + 92 * i, 540 + 12 * sin(i), 19, 8, [coral, teal, sun, lilac][i % 4])
  } else {
    if (id === 'calm' || id === 'sea') {
      for (let i = 0; i < 44; i++) {
        const x = seed(i + 1) * 1180,
          y = id === 'sea' ? seed(i) * 366 : 320 + seed(i) * 163
        if (id === 'sea') e(x, y, 5 + (i % 4) * 3, 5 + (i % 4) * 3, '#efffff26', '#d2ffffa8', 2)
        else r(x, y, 18 + seed(i + 2) * 57, 4, 2, '#fffeeeab')
      }
      if (id === 'calm') item('ship', 1006, 305, 0.6)
      else {
        item('fish', 920, 144, 0.66, -0.16)
        item('fish', 1020, 88, 0.36, -0.09)
        item('catfish', 194, 185, 0.58, 0.12)
      }
    } else if (id === 'farm') {
      building(190, 338, 1.17, '#ffc166')
      for (let i = 0; i < 5; i++) p(`M${120 + i * 87} 321l-85 56h24Z`, '#eddf72')
      for (let i = 0; i < 18; i++) r(1 + i * 71, 316, 18, 85, 9, '#ffecbb')
      r(0, 335, 1200, 15, 0, cream)
    } else if (id === 'letters') {
      building(866, 325, 1.04, '#ffda90', true)
      for (let i = 0; i < 3; i++)
        item(['em', 'es', 'de'][i], 118 + i * 74, 301 - 24 * (i % 2), 0.49, 0.1 * (i - 1))
    } else if (id === 'numbers') {
      for (let i = 0; i < 5; i++)
        item(['one', 'two', 'three', 'four', 'five'][i], 81 + i * 85, 300 - i * 22, 0.48)
      item('bridge', 976, 308, 1.5)
    } else if (id === 'jobs' || id === 'transport') {
      for (let i = 0; i < 9; i++)
        building(i * 161, 344, 0.56 + seed(i) * 0.45, ['#ffe08f', '#ed917c', '#afabdf'][i % 3])
      if (id === 'transport') {
        item('plane', 305, 140, 0.77, -0.18)
        item('bus', 881, 336, 0.87)
      } else {
        r(785, 212, 315, 148, 9, '#ffc883')
        for (let i = 0; i < 9; i++) r(781 + i * 36, 198, 36, 57, 15, i % 2 ? coral : cream)
        item('apple', 869, 301, 0.41)
        item('pear', 939, 301, 0.39)
        item('carrot', 1012, 301, 0.38)
      }
    } else if (id === 'feelings') {
      for (let i = 0; i < 3; i++) {
        l(`M${170 + 420 * i} 169 v140`, '#967aaa', 3)
        item(['glad', 'surprised', 'rest'][i], 170 + 420 * i, 144, 0.81)
      }
    }
    const marine = id === 'sea' || id === 'calm'
    if (!marine && id !== 'space' && id !== 'transport') {
      for (const s of [0, 1]) {
        const x = s ? 1166 : 37
        tree(x, 419, 1.73, id === 'feelings' ? '#fa9eb5' : '#94d869')
        if (id === 'forest') {
          tree(s ? 969 : 248, 368, 1.27, '#a4d862')
          tree(s ? 1080 : 142, 422, 1.93, '#5ec284')
        }
        bush(x, 410, 1.61, '#3a9b72')
      }
    }
    const y = marine ? 409 : 387
    p(
      `M0 ${y}Q280 ${y - 28} 596 ${y + 7}T1200 ${y - 12}V600H0Z`,
      wash(
        y,
        231,
        sand,
        id === 'space' ? far : id === 'transport' ? '#6383a4' : marine ? '#ffbd81' : '#ffcf87',
      ),
    )
    if (!marine && id !== 'space' && id !== 'transport') {
      for (const side of [-1, 1])
        at(side === 1 ? 0 : 1200, 0, 0, side, 1, () => {
          p('M0 364Q294 346 396 385Q171 394 95 478H0Z', wash(360, 130, land, '#67b770'))
          for (let i = 0; i < 22; i++) {
            const x = 45 + 265 * seed(i),
              y = 373 + seed(i + 3) * 24
            l('M' + x + ' ' + y + 'l-5 -9m5 9l5 -11', '#62955482', 3)
            if (i % 3 === 0) flower(x, y - 9, 6 + (i % 4), cream)
          }
        })
      e(614, 433, 488, 36, '#fffde530')
    }
    for (let i = 0; i < 69; i++)
      e(seed(i + 5) * 1190, 440 + 158 * seed(7 * i), 4 + 10 * seed(i), 3, '#85544324')
    if (id === 'transport') for (let i = 0; i < 12; i++) r(i * 111, 453, 70, 10, 4, '#fffae8')
    if (id === 'space')
      for (const x of [78, 423, 1058]) e(x, 468 + 80 * seed(x), 73, 22, '#725fa7', '#ccade2', 6)
    if (id === 'calm') for (let i = 0; i < 7; i++) e(803, 278 + i * 15, 12 + i * 9, 2, '#fff4bbab')
    if (id === 'sea') {
      for (let i = 0; i < 12; i++) {
        const x = i < 6 ? 154 + i * 31 : 883 + (i - 6) * 29
        at(x, 440, 0.25 * sin(i * 7), 1, 0.54 + 0.47 * seed(i), () => {
          p(
            'M0 0C-61 -81 34 -85 1 -172C65 -107 -23 -74 9 1',
            wash(-159, 159, '#87efcd', '#2bbda5', '#176b83'),
          )
          l('M1 -6Q-13 -57 8 -102', '#9dffe29c', 3)
        })
      }
      for (const side of [0, 1200])
        at(side, 510, 0, side ? 1 : -1, 1, () => {
          for (let i = 0; i < 10; i++) {
            const x = -i * 19
            at(x, 0, i * 0.027, 1, 1, () => e(0, -66, 22, 83 + 62 * seed(i), '#237e83'))
          }
          l(
            'M-95 0Q-90 -77 -120 -181M-101 -88Q-179 -82 -173 -143M-105 -130Q-67 -141 -72 -192',
            '#ff795f',
            18,
          )
        })
    }
    if (id !== 'transport' && id !== 'space')
      for (const x of [16, 141, 1064, 1189]) {
        bush(x, 611, 1.78, marine ? '#44a694' : '#67ba69')
        bush(x, 645, 1.48, marine ? '#318e94' : '#389676')
        for (let i = 0; i < 6; i++)
          flower(
            x - 62 + i * 24,
            529 + 55 * seed(x + i),
            7 + seed(i) * 8,
            [cream, '#ff95a0', '#ffd053'][i % 3],
          )
      }
  }
  if (!inside && id !== 'space') {
    const gleam = glow(822, 98, 614, '#fff8da3d', '#ffe9880f', '#ffd67400')
    r(0, 0, 1200, 600, 0, gleam)
  }
  if (cover) {
    for (const [id, x, y, s, act] of [
      ['sonya', 278, 489, 1.23, 'wave'],
      ['plyusha', 909, 489, 1.2, 'happy'],
      ['luchik', 594, 520, 1.56, 'wave'],
    ] as const) {
      e(x, y, 100 * s, 13 * s, '#8a53333b')
      at(x, y, 0, s, s, () => drawActor(c, id, pose(id, act, 0.68, 0.68, true)))
    }
    for (const x of [365, 840]) item(x === 365 ? 'apple' : 'ball', x, 509, 0.66)
    p(
      'M429 496Q514 469 596 497Q671 466 753 496L773 548Q681 525 596 559Q524 530 416 553Z',
      cream,
      '#9a4e40',
      6,
    )
    l('M595 501V552M462 512Q516 498 566 515M620 515Q672 498 726 511', '#ce9965', 6)
  }
}
