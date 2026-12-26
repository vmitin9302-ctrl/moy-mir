import type { Kit } from './garden'

const snow = 0xfffcf6,
  sun = 0xffbf2d,
  ink = 0x354365,
  red = 0xe64637,
  peach = 0xff8733,
  wood = 0x985633,
  jade = 0x23875a,
  green = 0x88c640
const sides = [-1, 1]
function bead(b: Kit, x: number, y: number, z: number, r: number, c: number) {
  b.put('bead', c, x, y, z, r, r, r)
}
function cloud(b: Kit, x: number, y: number, s: number) {
  for (const i of [-1, 0, 1])
    b.put(
      'puff',
      snow,
      x + i * s * 0.57,
      y + (i ? 0 : 0.114 * s),
      -0.48,
      0.52 * s,
      (i ? 0.267 : 0.397) * s,
      0.218,
    )
}
function backdrop(b: Kit, color: number, light: number, sunX = 1.62) {
  b.put('block', color, 0, 0, -0.771, 2.207, 0.975, 0.191)
  b.put('puff', light, sunX, 0.608, -0.468, 0.214, 0.214, 0.108)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b.put(
      'puff',
      light,
      sunX + 0.286 * Math.cos(a),
      0.608 + 0.286 * Math.sin(a),
      -0.481,
      0.055,
      0.016,
      0.021,
      a,
    )
  }
  cloud(b, -1.621, 0.648, 0.431)
  cloud(b, -0.807, 0.736, 0.187)
}

// A single unchanging trunk makes the seasonal differences easier to compare.
export function grove(b: Kit, season: string, look: boolean) {
  const { put } = b
  const winter = season === 'winter',
    spring = season === 'spring',
    summer = season === 'summer',
    fall = season === 'autumn'
  const scale = look ? 1.54 : 1
  backdrop(b, winter ? 0x81bbdf : fall ? 0xffd49a : 0x92daf1, winter ? 0xffefd4 : sun)
  for (const side of sides) {
    put(
      'puff',
      winter ? 0xc0dbed : fall ? 0xe8a039 : 0x81b34e,
      side * 0.951,
      -0.55,
      -0.343,
      1.239,
      0.436,
      0.263,
    )
    for (let i = 0; i < 2; i++) {
      const x = side * (1.488 + 0.368 * i)
      for (let j = 0; j < 3; j++) {
        const r = 0.316 - 0.054 * j,
          h = -0.275 + 0.211 * j - i * 0.191
        put('peak', winter ? 0x428295 : jade, x, h, -0.132 + i * 0.166, r, 0.296, r)
        if (winter || (spring && j === 2))
          put('peak', snow, x, h + 0.089, -0.132 + i * 0.166, r * 0.824, 0.231, r * 0.854)
      }
    }
  }
  put('block', winter ? 0xdff2ff : fall ? 0xeaba4c : 0xb1d963, 0, -0.739, 0.064, 2.182, 0.22, 0.55)
  const trunk = -0.49
  put('post', wood, trunk, -0.122, 0.127, 0.108, 0.546, 0.11)
  for (const a of sides) {
    put('post', wood, trunk + a * 0.229, 0.034, 0.123, 0.064, 0.337, 0.063, -a * 0.839)
    put('post', wood, trunk + a * 0.482, 0.395, 0.115, 0.045, 0.213, 0.046, -a * 0.229)
    put('post', wood, trunk + a * 0.617, 0.26, 0.128, 0.041, 0.198, 0.041, -a * 1.427)
    put('puff', wood, trunk + a * 0.093, -0.548, 0.152, 0.071, 0.16, 0.094, -a * 0.767)
    if (winter) {
      put('puff', snow, trunk + a * 0.626, 0.333, 0.148, 0.231, 0.083, 0.118, a * 0.107)
      put('puff', snow, trunk + a * 0.519, 0.614, 0.137, 0.139, 0.067, 0.113)
      put('puff', snow, a * 1.346, -0.58, 0.324, 0.761, 0.168, 0.245)
    } else if (spring) {
      put('puff', snow, a * 1.39, -0.676, 0.55, 0.623, 0.086, 0.12)
      put('puff', 0x58bddc, a * 0.799, -0.795, 0.604, 0.313, 0.064, 0.126)
    }
  }
  if (winter) {
    put('puff', snow, trunk, 0.437, 0.143, 0.144, 0.08, 0.09)
    const x = 0.976
    put('puff', snow, x, -0.459, 0.396, 0.324, 0.319, 0.309)
    put('puff', snow, x, 0.003, 0.411, 0.25, 0.239, 0.23)
    put('post', red, x, -0.188, 0.427, 0.257, 0.047, 0.258)
    put('block', red, x + 0.137, -0.295, 0.671, 0.056, 0.137, 0.036, 0.27)
    for (const s of sides) {
      bead(b, x + s * 0.091, 0.051, 0.628, 0.031, ink)
      bead(b, x + s * 0.137, -0.038, 0.609, 0.042, 0xfaadaa)
      put('post', wood, x + s * 0.359, -0.315, 0.517, 0.023, 0.175, 0.024, -s * 0.966)
    }
    put('puff', 0x349692, x, 0.181, 0.429, 0.236, 0.125, 0.239)
    put('post', 0x1f667a, x, 0.133, 0.429, 0.257, 0.042, 0.258)
    bead(b, x, 0.296, 0.446, 0.068, snow)
    put('peak', peach, x + 0.077, -0.033, 0.687, 0.047, 0.127, 0.047, -1.654, 0, 0.374)
    for (let i = 0; i < 2; i++) bead(b, x, -0.423 - i * 0.133, 0.698, 0.032, ink)
  } else {
    const colors = summer
      ? [0x469837, 0x6eb731, 0x90c73c]
      : fall
        ? [0xdf542d, 0xf88824, 0xffb724]
        : [0x6eba46, 0x95c953, 0x92d344]
    const crowns = [
      [-0.521, 0.335],
      [-0.235, 0.536],
      [0.16, 0.564],
      [0.527, 0.351],
      [0.311, 0.148],
      [-0.243, 0.148],
    ]
    crowns.forEach(([u, v], i) => {
      const r = spring ? 0.17 : 0.341
      put('puff', colors[i % 3], trunk + u, v, 0.119 + i * 0.041, r * 1.055, r, r * 0.88, u)
      if (spring)
        for (const a of sides)
          put(
            'puff',
            a > 0 ? 0xa5dd51 : jade,
            trunk + u + a * 0.123,
            v + 0.083,
            0.313 + i * 0.041,
            0.074,
            0.148,
            0.056,
            -a * 0.805,
          )
    })
    if (summer) {
      for (const a of sides) {
        put(
          'puff',
          0xf35179,
          0.826 + a * 0.173 * scale,
          0.322 + 0.077 * scale,
          0.47,
          0.127 * scale,
          0.19 * scale,
          0.064,
          -a * 0.817,
        )
        put(
          'puff',
          0xff933d,
          0.826 + a * 0.123 * scale,
          0.322 - 0.073 * scale,
          0.466,
          0.115 * scale,
          0.119 * scale,
          0.071,
        )
        bead(b, 0.826 + a * 0.212 * scale, 0.322 + 0.108 * scale, 0.53, 0.044 * scale, snow)
        put(
          'post',
          ink,
          0.826 + a * 0.049 * scale,
          0.322 + 0.143 * scale,
          0.542,
          0.011,
          0.086 * scale,
          0.011,
          -a * 0.52,
        )
      }
      put('puff', ink, 0.826, 0.322, 0.55, 0.041 * scale, 0.146 * scale, 0.044)
    }
  }
  // The magnified clues remain on the same branches, ground or flight path.
  for (let i = 0; i < 4; i++) {
    if (winter) {
      const x = [-1.906, -0.94, 0.325, 1.098][i],
        y = [0.236, -0.114, 0.597, 0.614][i]
      for (let j = 0; j < 3; j++)
        put('block', snow, x, y, 0.771, 0.018 * scale, 0.133 * scale, 0.021, (j * Math.PI) / 3)
    } else if (spring) {
      const x = [-1.043, -0.359, 0.424, 1.087][i],
        y = [0.352, 0.572, -0.264, -0.328][i]
      if (i >= 2) {
        put('post', jade, x, y - 0.195, 0.639, 0.019, 0.207, 0.019)
        put('puff', jade, x + 0.086, y - 0.183, 0.649, 0.051, 0.134, 0.046, -0.841)
      }
      for (let j = 0; j < 5; j++) {
        const t = (2 * Math.PI * j) / 5
        put(
          'puff',
          i % 2 ? snow : 0xff8ca8,
          x + 0.092 * scale * Math.sin(t),
          y + 0.092 * scale * Math.cos(t),
          0.697,
          0.071 * scale,
          0.094 * scale,
          0.046,
          -t,
        )
      }
      bead(b, x, y, 0.754, 0.062 * scale, sun)
    } else if (summer) {
      const x = 0.12 + 0.466 * i,
        y = -0.537 + 0.066 * (i % 2)
      put('puff', red, x, y, 0.656, 0.136 * scale, 0.15 * scale, 0.104 * scale)
      for (const a of sides) {
        put(
          'puff',
          jade,
          x + 0.061 * a * scale,
          y + 0.133 * scale,
          0.722,
          0.106 * scale,
          0.043 * scale,
          0.048,
          a * 0.242,
        )
        bead(b, x + a * 0.048 * scale, y + 0.018 * scale, 0.656 + 0.1 * scale, 0.016 * scale, sun)
      }
      bead(b, x, y - 0.055 * scale, 0.656 + 0.1 * scale, 0.016 * scale, sun)
    } else {
      const x = [0.614, 1.072, 0.257, -1.267][i],
        y = [0.466, -0.087, -0.533, -0.453][i]
      const angle = [-0.68, 0.83, -1.248, 1.14][i]
      put('puff', i % 2 ? 0xd85421 : peach, x, y, 0.733, 0.096 * scale, 0.18 * scale, 0.054, angle)
      for (const a of sides)
        put(
          'puff',
          i % 2 ? 0xe3642e : 0xf57824,
          x + 0.075 * a * scale * Math.cos(angle),
          y + 0.075 * a * scale * Math.sin(angle),
          0.727,
          0.062 * scale,
          0.121 * scale,
          0.045,
          angle - a * 0.779,
        )
      put(
        'post',
        wood,
        x + 0.053 * scale * Math.sin(angle),
        y - 0.053 * scale * Math.cos(angle),
        0.788,
        0.012,
        0.174 * scale,
        0.013,
        angle,
      )
    }
  }
}

// Front-facing miniature stage. The vehicle is attached by the caller at z=1.3.
export function road(b: Kit, way: string) {
  const { put } = b
  const sea = way === 'sea',
    sky = way === 'sky',
    rail = way === 'rails'
  backdrop(b, sky ? 0x74c6f5 : 0x91deef, sun, 1.037)
  if (sky) {
    for (const side of sides) {
      const x = side * 1.442
      put('peak', 0x5e88ae, x, -0.362, -0.168, 0.679, 0.579, 0.44)
      put('peak', snow, x, 0.043, -0.168, 0.224, 0.206, 0.161)
      put('puff', 0x3c9881, side * 0.95, -0.74, 0.026, 1.226, 0.226, 0.36)
      for (let i = -1; i <= 1; i++)
        put(
          'puff',
          snow,
          side * 1.55 + i * 0.274,
          0.19 + side * 0.105 + (i ? 0 : 0.075),
          0.376,
          0.323,
          i ? 0.128 : 0.214,
          0.153,
        )
    }
    for (let j = 0; j < 4; j++) {
      put('puff', 0x328759, -1.77 + 1.08 * j, -0.725, -0.19, 0.61, 0.198, 0.13)
      put('puff', 0x8fce6c, -1.39 + 1.07 * j, -0.747, -0.08, 0.61, 0.156, 0.14)
    }
    put('block', 0x368c7a, 0, -0.865, 0.045, 2.102, 0.091, 0.281)
  } else if (sea) {
    put('block', 0x249acb, 0, -0.621, -0.036, 2.178, 0.342, 0.366)
    put('puff', 0xf7cc73, 1.481, -0.31, 0.141, 0.653, 0.147, 0.341)
    put('post', wood, 1.439, 0.027, 0.27, 0.066, 0.313, 0.064, 0.164)
    for (let j = -2; j <= 2; j++)
      put(
        'puff',
        j % 2 ? jade : green,
        1.396 + 0.156 * j,
        0.34 + 0.117 * Math.cos(j),
        0.384,
        0.105,
        0.279,
        0.107,
        -0.841 * j,
      )
    for (const s of sides) bead(b, 1.395 + s * 0.071, 0.248, 0.471, 0.074, wood)
    for (let i = 0; i < 3; i++) put('post', wood, -1.99 + i * 0.427, -0.355, 0.366, 0.062, 0.286, 0.062)
    put('block', 0xc98c5d, -1.592, -0.171, 0.362, 0.567, 0.094, 0.246)
    put('ring', snow, -1.59, -0.154, 0.678, 0.191, 0.191, 0.45)
    for (const s of sides) {
      put('block', red, -1.59 + s * 0.189, -0.154, 0.677, 0.037, 0.054, 0.04)
      put('block', red, -1.59, -0.154 + s * 0.185, 0.677, 0.054, 0.037, 0.04)
    }
    for (let i = 0; i < 8; i++)
      put(
        'puff',
        i % 3 ? snow : 0x75ede6,
        -1.82 + i * 0.508,
        -0.64 + 0.123 * Math.sin(i * 1.64),
        0.524,
        0.246,
        0.031,
        0.062,
      )
  } else {
    for (const side of sides) {
      put('puff', green, side * 1.112, -0.491, -0.138, 1.073, 0.398, 0.208)
      for (let j = 0; j < 2; j++) {
        const x = side * (1.134 + j * 0.523)
        const h = j ? 0.424 : 0.301
        put('block', j ? 0xf7906a : 0xffc156, x, h - 0.37, -0.133, 0.236, h, 0.186)
        put('block', snow, x, h * 2 - 0.37, -0.115, 0.262, 0.051, 0.221)
        for (const a of sides)
          for (let k = 0; k < 2 + j; k++) {
            put('block', snow, x + 0.098 * a, -0.194 + 0.204 * k, 0.065, 0.057, 0.071, 0.041)
            put(
              'block',
              k === 1 && a === side ? 0xffd684 : 0x4885a6,
              x + 0.098 * a,
              -0.194 + 0.204 * k,
              0.114,
              0.044,
              0.057,
              0.018,
            )
          }
      }
    }
    put('block', rail ? 0xc0ab92 : 0x5a7086, 0, -0.661, 0.161, 2.186, 0.287, 0.273)
    if (rail) {
      for (let i = -6; i <= 6; i++)
        put('block', wood, i * 0.32, -0.645, 0.464, 0.058, 0.293, 0.067, -0.176)
      for (const a of sides) {
        put('block', ink, 0, -0.65 + a * 0.178, 0.546, 2.178, 0.058, 0.061)
        put('block', 0xacc1c7, 0, -0.614 + a * 0.178, 0.611, 2.169, 0.014, 0.016)
      }
      put('post', ink, 1.526, -0.081, 0.448, 0.037, 0.36, 0.036)
      for (const a of sides) {
        put('block', red, 1.526, 0.235, 0.531, 0.391, 0.075, 0.057, a * 0.648)
        put('block', snow, 1.526, 0.235, 0.588, 0.324, 0.035, 0.014, a * 0.648)
      }
    } else {
      for (let i = -4; i <= 4; i++) put('block', snow, 0.468 * i, -0.695, 0.459, 0.157, 0.034, 0.036)
      put('post', ink, 1.504, -0.181, 0.45, 0.043, 0.213, 0.045)
      put('block', ink, 1.504, 0.243, 0.449, 0.183, 0.426, 0.133)
      for (let i = 0; i < 3; i++)
        bead(b, 1.504, 0.498 - i * 0.254, 0.605, 0.108, [red, sun, 0x4fd455][i])
    }
  }
}
