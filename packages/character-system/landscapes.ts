import * as T from 'three'
import { bloom, cottage, sapling, stream, studio, type Kit } from './garden'

type Palette = [string, string, number]
const skies: Record<string, Palette> = {
  fields: ['#86cef4', '#fff5ca', 0xb2d65f],
  lagoon: ['#f09cb1', '#ffedbd', 0xf5cb89],
  shapes: ['#24265d', '#6564a4', 0x888dc2],
  reef: ['#61e0df', '#167ea6', 0xfad391],
  autumn: ['#90d1dc', '#ffe8b4', 0xe7b75a],
  seasons: ['#7ca9d5', '#f3eaff', 0xd9edff],
  spring: ['#7acfe8', '#fff7dc', 0xb4d773],
  summer: ['#55bfe5', '#fffad4', 0x9acc62],
  compare: ['#55c8c9', '#fff7b6', 0xe6c27b],
  travel: ['#78c9eb', '#fff0d8', 0xadb9c7],
  habitats: ['#78d6cd', '#fffadc', 0xa5ce62],
  market: ['#72c8df', '#fff1cc', 0xe5c198],
}
const rooms: Record<string, number> = {
  routine: 0x94d7d3,
  palette: 0xffd696,
  letters: 0xc6b8ed,
  counting: 0x92d9c5,
  emotions: 0xf2bbcd,
}
const cream = 0xffefd0,
  white = 0xfffbef,
  blue = 0x549bda,
  teal = 0x259a92,
  ink = 0x364663,
  oak = 0xc38851,
  wood = 0x99583e,
  leaf = 0x7eba46,
  jade = 0x348857,
  red = 0xe85b4e,
  gold = 0xffbc37,
  peach = 0xff8945,
  pink = 0xf67799,
  grape = 0xa481db
const candy = [red, gold, teal, blue, grape, pink]
const sides = [-1, 1],
  pi = Math.PI
const { sin, cos } = Math

// All scenic pieces share one set of geometries. Motion is restricted to small,
// separately batched groups so static shadows never need a per-frame update.
export function landscape(
  scene: T.Scene,
  id: string,
  width: number,
  quality: 'high' | 'low' | 'medium',
) {
  const low = quality === 'low',
    high = quality === 'high'
  const art = studio(high, low),
    root = new T.Group()
  root.position.set(0, -3.56, -8)
  root.rotation.x = 0.3
  scene.add(root)
  const b = art.batch(root),
    { put, shadow } = b
  const moving: ((t: number) => void)[] = [],
    cleanup: (() => void)[] = []
  const scale = Math.min(0.97, width / 14),
    flank = width * 0.377,
    half = width * 0.5
  const winter = id === 'seasons',
    autumn = id === 'autumn',
    spring = id === 'spring',
    summer = id === 'summer'
  const season = winter || spring || summer || autumn,
    reef = id === 'reef',
    space = id === 'shapes',
    room = rooms[id],
    market = id === 'market'
  const rng = stream(season ? 730 : id.split('').reduce((k, c) => (k * 31 + c.charCodeAt(0)) | 0, 41))
  const [sky, haze, floor] = skies[id] ?? ['#ace4ee', '#ffecbf', 0xe4af78]
  const old = scene.background
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(((low ? 240 : 460) * width) / 10)
  canvas.height = low ? 256 : 512
  const ctx = canvas.getContext('2d')!
  ctx.scale(canvas.width / width, canvas.height / 10)
  const air = ctx.createLinearGradient(0, 0, 0, 6)
  air.addColorStop(0, sky)
  air.addColorStop(1, haze)
  ctx.fillStyle = air
  ctx.fillRect(0, 0, width, 10)
  if (space) {
    for (let k = 0; k < 6; k++) {
      const x = ((k + 0.6) * width) / 6,
        y = 1.3 + 1.1 * sin(k)
      const haze = ctx.createRadialGradient(x, y, 0.2, x, y, 3.17)
      haze.addColorStop(0, k % 2 ? '#57ace154' : '#ef98d749')
      haze.addColorStop(1, '#ae9ffe00')
      ctx.fillStyle = haze
      ctx.fillRect(x - 3.2, y - 3.2, 6.4, 6.4)
    }
    for (let i = 0; i < width * 7; i++) {
      const x = rng() * width,
        y = rng() * 6,
        r = 0.012 + rng() ** 5 * 0.086
      ctx.fillStyle = i % 4 ? '#fff6dfb0' : '#9ae7ffb0'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, pi * 2)
      ctx.fill()
      if (r > 0.075) {
        ctx.fillRect(x - 0.014, y - 2 * r, 0.028, 4 * r)
        ctx.fillRect(x - 1.6 * r, y - 0.014, 3.2 * r, 0.028)
      }
    }
  } else if (reef) {
    ctx.fillStyle = '#dcfff831'
    for (let i = 0; i < width; i++) {
      let x = rng() * (width + 2)
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 0.09 + rng() * 0.6, 0)
      ctx.lineTo(x - 2.65, 6)
      ctx.lineTo(x - 4.3, 6)
      ctx.fill()
    }
  } else if (!room) {
    const x = width * 0.78
    const glow = ctx.createRadialGradient(x, 1.23, 0.48, x, 1.23, 2.55)
    glow.addColorStop(0, '#fff8b993')
    glow.addColorStop(1, '#fff8b900')
    ctx.fillStyle = glow
    ctx.fillRect(x - 3, 0, 6, 5)
    ctx.fillStyle = '#fffae1'
    ctx.beginPath()
    ctx.arc(x, 1.23, 0.52, 0, 2 * pi)
    ctx.fill()
  }
  const backdrop = new T.CanvasTexture(canvas)
  backdrop.colorSpace = T.SRGBColorSpace
  scene.background = backdrop
  function float(draw: (kit: Kit) => void, animate: (g: T.Group, t: number) => void) {
    const group = new T.Group()
    root.add(group)
    const batch = art.batch(group)
    draw(batch)
    cleanup.push(batch.finish())
    for (const piece of group.children) piece.castShadow = false
    moving.push((t) => animate(group, t))
  }

  // Continuous floor, enough extra surface for the widest orthographic frame.
  put('block', floor, 0, -0.48, -5.5, half + 3, 0.48, 11.5)
  if (!room && !space) {
    for (let i = 0; i < width / 2 + 2; i++) {
      const x = i * 2 - half - 1
      const color = winter
        ? [0x93adcb, 0xb6cadb]
        : reef
          ? [0x277e94, 0x368d9e]
          : autumn
            ? [0xc5b578, 0xce9859]
            : [0x76b6a6, 0x87c495]
      put('puff', color[i % 2], x, 0.01, -17 - (i % 2), 2.9, 1.16 + rng() * 1.33, 1.86)
    }
    if (!reef)
      float(
        ({ put }) => {
          for (const x of [-0.43 * width, 0.11 * width, 0.44 * width]) {
            const h = 1.98 + rng() * 0.59
            for (let i = -1; i < 2; i++)
              put('puff', white, x + i * 0.76, h + (i ? 0 : 0.2), -18, 0.85, i ? 0.32 : 0.62, 0.59)
          }
        },
        (g, t) => {
          g.position.x = 0.42 * sin(t * 0.155)
        },
      )
  }
  function make() {
    // Draw each prop in local coordinates. Size follows the safe margin on portrait screens.
    function prop(x: number, z: number, s: number, y = room || market ? 0.043 : 0, k = b) {
      const p: Kit['put'] = (kind, c, u, v, t, w, h, d, rz, ry, rx) =>
        k.put(kind, c, x + u * s, y + v * s, z + t * s, w * s, h * s, d * s, rz, ry, rx)
      function bead(c: number, u: number, v: number, t: number, r: number) {
        p('bead', c, u, v, t, r, r, r)
      }
      function shade(w: number, d: number) {
        k.shadow(x, z, w * s, d * s, y + 0.033)
      }
      function disc(c: number, u: number, v: number, t: number, r: number, h = 0.07) {
        p('post', c, u, v, t, r, h, r, 0, 0, pi / 2)
      }
      function heart(u: number, v: number, t: number, r: number, c: number) {
        for (const a of sides)
          p('puff', c, u + a * r * 0.32, v, t, r * 0.54, r * 0.92, r * 0.39, -a * 0.56)
      }
      return { p, bead, shade, disc, heart }
    }
    function plant(x: number, z: number, s: number, c: number, y = 0) {
      const { p, shade } = prop(x, z, s, y)
      shade(0.73, 0.52)
      for (let i = -2; i <= 2; i++)
        p(
          'puff',
          i % 2 ? c : reef ? 0x47c5ad : leaf,
          i * 0.175,
          0.32 + 0.18 * cos(i),
          (i % 2) * 0.09,
          0.17,
          0.53,
          0.16,
          -0.48 * i,
        )
    }
    function rim() {
      for (const a of sides) {
        const edge = half * a
        for (let i = 0; i < (low ? 4 : 8); i++) {
          const x = edge - a * rng() * scale * 1.68,
            z = 4.6 + rng() * 0.89,
            s = (0.42 + rng() * 0.69) * scale
          if (!winter && i % 3 === 0) plant(x, z, s, reef ? teal : autumn ? 0x9c862f : jade)
          else
            put(
              'puff',
              winter ? white : reef ? 0x9677ac : autumn ? 0xd68731 : 0x669b48,
              x,
              0.13,
              z,
              s * 0.77,
              s * 0.47,
              s * 0.69,
            )
          if (!winter && !reef && i % 2)
            bloom(b, x, z, s * 1.35, autumn ? gold : i % 3 ? white : pink, 0.14)
        }
      }
    }
    if (!space && !room && !market && id !== 'travel') {
      rim()
      for (let i = 0; i < (low ? 2 : 5) * width; i++) {
        const x = (rng() - 0.5) * width,
          z = -14 + rng() * 19
        if (Math.abs(x) < width * 0.28 && z > -6) continue
        const r = (0.027 + rng() * 0.12) * scale
        put(
          'bead',
          winter ? white : reef || id === 'compare' ? 0xe0a56e : autumn ? 0xbc7a39 : 0x8db954,
          x,
          0.012,
          z,
          r,
          0.026,
          r * 0.68,
        )
      }
    }
    // A different middle distance in each set. Keep the eye line and the central
    // demonstration free of small high-contrast detail even on a portrait screen.
    const detail = stream(357)
    if (!space && !room && !reef) {
      for (let j = 0; j < width * 0.9; j++) {
        const x = (detail() - 0.5) * width
        if (id === 'lagoon' || id === 'travel' || market) continue
        const h = 0.45 + detail() * 0.52
        const colour = winter ? 0x9dade0 : autumn ? 0xe2a259 : 0x71bca2
        put('post', winter ? 0x958b94 : oak, x, h * 0.48, -14, 0.083, h * 0.48, 0.083)
        put('puff', colour, x, h * 1.45, -14, 0.62 * h, h, 0.92 * h)
      }
    }
    if (!low && !space && !room && !market && id !== 'travel' && !winter) {
      for (const a of sides)
        for (let j = 0; j < 34; j++) {
          const x = a * (half - detail() * Math.min(half * 0.47, 6.1)),
            z = 1.64 + detail() * 3.35
          if (reef || id === 'lagoon') {
            const r = 0.04 + detail() * 0.12
            put('puff', j % 2 ? 0xfff6cb : 0xd68080, x, 0.078, z, r * 1.5, r * 0.5, r)
          } else {
            for (let blade = -1; blade <= 1; blade++)
              put(
                'puff',
                autumn ? 0xeaa551 : blade ? 0x80b633 : 0x93bc3a,
                x + 0.063 * blade,
                0.068,
                z,
                0.037,
                0.08 + 0.12 * detail(),
                0.033,
                -blade * 0.55,
              )
          }
        }
    }
    if (id === 'habitats') {
      const x = -flank * 0.83
      sapling(b, x, -6.2, 0.83, 32, 0, true)
      for (let j = 0; j < 13; j++) {
        const y = j / 12
        put(
          'puff',
          j % 2 ? 0xffd698 : 0xeccb8d,
          flank * (0.11 + 0.44 * y + 0.08 * sin(j * 0.73)),
          0.021,
          -12 + y * 17,
          0.59 + 0.54 * y,
          0.045,
          1.03,
        )
      }
      for (const a of sides)
        for (let j = 0; j < 7; j++)
          bloom(
            b,
            a * (flank - 0.78 + detail() * 2.4),
            -0.62 + detail() * 2.03,
            0.45 + 0.45 * detail(),
            j % 2 ? white : gold,
          )
    }
    if (id === 'fields') {
      for (const a of sides) {
        cottage(b, a * flank, -9, 1.68, a < 0 ? red : gold, a < 0 ? 0x395889 : teal, true)
        sapling(b, a * (flank - 2.6), -8, 1.07, 330 + a)
        sapling(b, a * (flank + 2.55), -6, 1.36, 342 + a)
        const x = flank * a
        for (let j = -4; j <= 4; j++)
          put('block', cream, x + j * 0.65, 0.51, -3.3, 0.186, 0.55, 0.124, 0.039 * j)
        put('block', cream, x, 0.68, -3.09, 3.1, 0.104, 0.102)
        for (let j = 0; j < 11; j++)
          bloom(b, x - 3.33 + j * 0.636, -2.93 + rng() * 0.52, 0.68 + rng() * 0.32, j % 2 ? white : gold)
      }
    }
    if (id === 'lagoon') {
      put('block', 0x5bbebc, 0, 0.037, -11, half + 1, 0.05, 4.35)
      for (let j = 0; j < width * 2; j++)
        put('puff', 0xb1e5d8, (rng() - 0.5) * width, 0.1, -8 - rng() * 5, 0.72, 0.018, 0.061)
      for (const a of sides) {
        const x = flank * a
        for (let j = 0; j < 9; j++)
          put('puff', oak, x + 0.032 * a * j * j, 0.29 + j * 0.42, -5, 0.32 - j * 0.013, 0.41, 0.336)
        for (let j = 0; j < 11; j++) {
          const r = (2 * pi * j) / 11
          put(
            'puff',
            j % 2 ? jade : leaf,
            x + 2.1 * a + sin(r) * 1.12,
            3.85 + sin(j) * 0.23,
            -5 + cos(r) * 1.12,
            0.5,
            0.22,
            1.57,
            0,
            r,
            0.23,
          )
        }
        for (let j = 0; j < 5; j++)
          put(
            'puff',
            [0xb27874, 0xd4a09a, 0xd8ccbd][j % 3],
            x - a * 0.39,
            0.21 + j * 0.39,
            -3,
            1.06 - 0.165 * j,
            0.26,
            0.65 - 0.08 * j,
          )
        for (let j = 0; j < 5; j++)
          bloom(b, x + a * (j * 0.66 - 1.4), -2.11 + rng() * 0.29, 0.52, j % 2 ? white : pink)
      }
    }
    if (season || id === 'habitats') {
      const colors = winter
        ? [0x487681, 0x438a94, 0x6ba2a1]
        : autumn
          ? [0xd86a37, 0xe98d36, 0xf1b040]
          : spring
            ? [0xe88cab, 0xf3adba, 0xffc5bd]
            : summer
              ? [0x559b38, 0x70b43b, 0x9dc643]
              : [0x2b855a, 0x48a65b, 0x84bc45]
      for (const a of sides) {
        const x = flank * a
        // Layered woodland, a familiar tree changing with the seasons.
        for (let j = 0; j < 3; j++) {
          const u = x + a * (j - 1) * 2.15 * scale
          const { p, shade, bead } = prop(u, j === 1 ? -9.14 : -12, (j === 1 ? 1.055 : 0.82) * scale)
          shade(2.1, 1.5)
          p('post', wood, 0, 1.55, 0, 0.26, 1.6, 0.27)
          if (j !== 1 || winter) {
            for (let i = 0; i < 3; i++) {
              const r = 1.35 - i * 0.23
              p(
                'peak',
                spring ? [0x4c955f, 0x67b060, 0x97cf6e][i] : colors[i],
                0,
                1.96 + i * 0.96,
                0,
                r,
                1.27,
                r,
              )
              if (winter) p('peak', white, 0, 2.33 + i * 0.96, 0, r * 0.82, 1.03, r * 0.82)
            }
          } else {
            for (const side of sides)
              p('post', oak, side * 0.43, 2.31, 0, 0.146, 0.82, 0.144, -side * 0.65)
            for (let i = -1; i <= 1; i++) {
              p(
                'puff',
                colors[i + 1],
                i * 0.88,
                i ? 3.27 : 4.15,
                i * 0.2,
                1.13,
                i ? 1.29 : 1.46,
                1.18,
                -i * 0.33,
              )
              for (let j = 0; j < (low ? 2 : 6); j++) {
                const t = rng() * 6.28
                bead(
                  spring ? white : summer ? red : colors[(i + 2) % 3],
                  i * 0.88 + 0.64 * cos(t),
                  (i ? 3.27 : 4.15) + 0.74 * sin(t),
                  i * 0.2 + 0.96,
                  0.1 + rng() * 0.075,
                )
              }
            }
            if (!season) {
              p('puff', 0x58382d, 0, 1.86, 0.22, 0.19, 0.31, 0.075)
              p('ring', oak, 0, 1.86, 0.26, 0.21, 0.31, 0.18)
            }
          }
        }
        if (a === -1)
          cottage(b, -width * 0.147, -14, 0.8 * scale, autumn ? 0xf7ad65 : cream, winter ? white : red)
        for (let i = 0; i < 4; i++) {
          const u = x + (i - 1.5) * scale * 1.09,
            z = -6.2 + sin(i)
          const { p, shade, bead } = prop(u, z, scale * (0.63 + 0.14 * (i % 3)))
          if (winter) {
            p('puff', white, 0, 0, 0, 1.31, 0.61, 0.77)
          } else if (autumn) {
            shade(1, 0.8)
            for (let j = -2; j <= 2; j++)
              p(
                'puff',
                j % 2 ? peach : 0xe47729,
                j * 0.226,
                0.43,
                -Math.abs(j) * 0.09,
                0.29,
                0.51 - Math.abs(j) * 0.044,
                0.44,
                -j * 0.12,
              )
            p('post', wood, 0, 0.96, 0, 0.081, 0.19, 0.085, -0.31)
          } else if (!season) {
            shade(0.91, 0.75)
            p('post', cream, 0, 0.43, 0, 0.22, 0.43, 0.22)
            p('puff', red, 0, 0.88, 0, 0.63, 0.45, 0.62)
            for (let j = -1; j <= 1; j++)
              bead(cream, j * 0.33, 1.01 + j * 0.07, 0.57 - 0.12 * Math.abs(j), 0.092)
          } else {
            plant(u, z, scale * 0.67, jade)
            bloom(b, u, z, scale * (summer ? 2.56 : 1.78), summer ? gold : i % 2 ? white : pink)
          }
        }
        if (winter && a > 0) {
          const { p, shade, bead } = prop(x + 0.46 * scale, -6.86, scale)
          shade(1.35, 1.19)
          p('puff', white, 0, 0.81, 0, 0.94, 0.94, 0.94)
          p('puff', white, 0, 2, 0, 0.73, 0.74, 0.74)
          p('post', red, 0, 1.48, 0, 0.72, 0.127, 0.72)
          p('block', red, 0.39, 1.16, 0.76, 0.146, 0.48, 0.067, 0.34)
          p('puff', teal, 0, 2.58, 0, 0.68, 0.36, 0.68)
          p('post', 0x257e81, 0, 2.47, 0, 0.735, 0.093, 0.735)
          bead(gold, 0, 2.97, 0, 0.188)
          for (const j of sides) bead(ink, j * 0.25, 2.13, 0.695, 0.082)
          p('peak', peach, 0, 1.94, 0.91, 0.13, 0.26, 0.13, 0, -0.48, 1.57)
          for (let i = 0; i < 2; i++) bead(ink, 0, 0.72 + i * 0.33, 0.926, 0.077)
        }
      }
      if (winter || spring || autumn)
        float(
          (k) => {
            for (let i = 0; i < (low ? 8 : 20); i++) {
              const r = (0.038 + rng() * 0.061) * scale
              k.put(
                'bead',
                winter ? white : spring ? pink : peach,
                (i % 2 ? 1 : -1) * width * (0.26 + 0.24 * rng()),
                0.9 + rng() * 5.6,
                -8 - rng() * 5,
                r,
                winter ? r : r * 0.55,
                r,
                rng() * pi,
              )
            }
          },
          (g, t) => {
            g.position.y = 0.22 * cos(0.62 * t)
            g.position.x = 0.26 * sin(t * 0.71)
          },
        )
    }
    if (id === 'compare') {
      for (const a of sides) {
        for (let j = 0; j < 2; j++) {
          const x = flank * a + (j - 0.5) * 2.39 * scale
          const { p, shade } = prop(x, -13, scale * (j === 1 ? 0.81 : 1))
          shade(2.4, 2)
          p('peak', 0x458b87, 0, 2.34, 0, 2.5, 2.84, 2)
          p('peak', cream, 0, 4.52, 0, 0.64, 0.73, 0.54)
          p('peak', 0x68a580, 0, 0.86, 0, 2.56, 1.53, 2.06)
        }
        for (let j = 0; j < 3; j++) {
          const x = flank * a + a * (j - 1) * 1.81 * scale
          const { p, shade, bead } = prop(x, -8 + j * 0.754, scale * (j === 1 ? 0.65 : 0.94))
          shade(1.65, 1.13)
          for (let n = 0; n < 9; n++)
            p(
              'post',
              n % 2 ? oak : wood,
              0.27 * sin(n * 0.39),
              n * 0.31,
              0,
              0.196 - n * 0.006,
              0.22,
              0.19,
            )
          for (let n = -3; n <= 3; n++)
            p(
              'puff',
              n % 2 ? jade : leaf,
              n * 0.398,
              2.75 + 0.5 * cos(n),
              0.07 * n,
              0.313,
              1.04,
              0.246,
              -n * 0.58,
            )
          for (let n = -1; n <= 1; n++) bead(wood, n * 0.26, 2.46, 0.3, 0.18)
          plant(x, -5, scale * 0.96, jade)
        }
        for (let i = 0; i < 4; i++) {
          const { p } = prop(a * (flank + 0.35 * sin(i * 3.6) * scale), i * 1.68 - 4, scale * 0.56)
          p('puff', 0xbf8559, 0, 0.01, 0, 0.391, 0.035, 0.49)
          for (let j = -1; j <= 1; j++)
            p('puff', 0xbf8559, j * 0.36, 0.01, -0.6 + j * j * 0.16, 0.156, 0.031, 0.28, j * 0.47)
        }
      }
    }
    if (id === 'travel' || market) {
      for (const a of sides) {
        for (let i = 0; i < 3; i++) {
          const x = flank * a + a * (i - 1) * 2.08 * scale
          const n = market ? 3 : i === 1 ? 5 : 3
          const { p, shade } = prop(x, -13 + (i % 2), scale * (market ? 0.79 : 0.855))
          shade(2, 1.4)
          p('block', [0xf6ac71, 0x76bcb7, 0xe68378][a < 0 ? 2 - i : i], 0, n * 0.54, 0, 1, n * 0.54, 1)
          p('block', cream, 0, n * 1.08, 0, 1.12, 0.145, 1.13)
          p('block', wood, 0.44, n * 1.08 + 0.22, -0.16, 0.22, 0.35, 0.192)
          for (let j = 0; j < n; j++)
            for (const k of sides) {
              const v = 0.57 + 1.03 * j
              p('block', cream, k * 0.423, v, 1, 0.314, 0.408, 0.088)
              p('block', j % 3 ? 0x568db1 : 0xffcb6c, k * 0.423, v, 1.08, 0.248, 0.347, 0.061)
              p('block', white, k * 0.423, v - 0.34, 1.136, 0.331, 0.066, 0.12)
            }
        }
        sapling(b, flank * a + a * 1.8 * scale, -9, 1.36 * scale, 15)
      }
    }
    if (id === 'travel') {
      put('block', 0x596b83, 0, 0.035, -4.66, half + 2, 0.043, 2.21)
      for (let i = -half; i < half + 1; i += 1.55)
        put('block', white, i, 0.084, -4.66, 0.48, 0.009, 0.081)
      for (const a of sides) {
        const { p, disc, shade } = prop(a * flank, -6.01, scale)
        shade(2.42, 1.36)
        p('block', a < 0 ? gold : red, 0, 0.99, 0, 1.91, 0.87, 0.759)
        p('block', cream, 0, 1.84, 0, 1.86, 0.095, 0.723)
        for (let i = -2; i <= 2; i++) p('block', 0x426281, i * 0.72, 1.33, 0.744, 0.305, 0.363, 0.045)
        p('block', cream, 0, 0.756, 0.749, 1.909, 0.074, 0.043)
        for (const j of sides) {
          disc(ink, j * 1.208, 0.371, 0.706, 0.405, 0.16)
          disc(cream, j * 1.208, 0.371, 0.88, 0.218)
          disc(teal, j * 1.208, 0.371, 0.961, 0.108)
          disc(a === j ? red : white, j * 1.719, 0.462, 0.745, 0.133)
        }
      }
    }
    if (reef) {
      for (const a of sides) {
        for (let i = -2; i <= 2; i++) {
          const x = flank * a + scale * i
          const { p } = prop(x, -13, scale)
          p(
            'puff',
            i % 2 ? 0x2d9c9f : 0x22849c,
            0,
            1.16,
            0,
            0.71,
            2.43 + 1.03 * rng(),
            0.68,
            (rng() - 0.5) * 0.81,
          )
          plant(x, -5, scale * (1 + rng()), 0x1c9f97)
        }
        for (let i = -1; i <= 1; i++) {
          const { p, bead, shade } = prop(
            a * flank + i * 1.76 * scale,
            -8.04,
            scale * (0.72 + rng() * 0.41),
          )
          const c = [pink, red, peach][i + 1]
          shade(1, 0.86)
          p('post', c, 0, 1.44, 0, 0.162, 1.44, 0.161)
          bead(c, 0, 2.88, 0, 0.143)
          for (const j of sides) {
            const y = 1.26 + 0.36 * j
            p('post', c, 0.37 * j, y, 0, 0.134, 0.476, 0.129, -j * 1.02)
            p('post', c, 0.745 * j, y + 0.547, 0, 0.125, 0.369, 0.127)
            bead(c, 0.745 * j, y + 0.91, 0, 0.114)
            bead(c, 0.745 * j, y + 0.23, 0, 0.134)
          }
          p('puff', 0x70678f, 0, 0.248, 0.25, 0.73, 0.47, 0.62)
        }
        float(
          (k) => {
            for (let i = 0; i < 9; i++) {
              const { p, bead } = prop(
                a * (flank + scale * (rng() - 0.5) * 4),
                -9,
                scale * (0.07 + rng() * 0.21),
                0.46 + rng() * 5.7,
                k,
              )
              p('ring', 0xbafafa, 0, 0, 0, 1, 1, 1)
              bead(white, -0.45, 0.59, 0.03, 0.158)
            }
          },
          (g, t) => {
            g.position.set(0.12 * sin(t + a), 0.4 * sin(t * 0.63 + a), 0)
          },
        )
      }
    }
    if (space) {
      for (const a of sides) {
        const { p, shade, bead } = prop(a * flank, -10, scale)
        shade(2.54, 1.5)
        p('puff', 0x686698, 0, 0.02, 0, 2.76, 0.76, 1.57)
        for (let i = 0; i < 9; i++) {
          const x = (rng() - 0.5) * 4.27
          bead(i % 2 ? 0x888ec3 : 0xa99ad4, x, 0.61 - 0.1 * Math.abs(x), rng(), 0.15 + rng() * 0.32)
        }
        float(
          (k) => {
            const { p, bead } = prop(a * flank, -13, scale, 2.86, k)
            p('puff', a > 0 ? 0xf4a367 : 0x52c7c3, 0, 0, 0, 1.32, 1.32, 1.32)
            if (a > 0) {
              for (let r = 1.81; r <= 2.21; r += 0.18)
                p('ring', r < 2 ? cream : gold, 0, 0, 0, r, r, r, 0, 0.5, 1.4)
            } else
              for (let i = 0; i < 8; i++) {
                const angle = i * 0.785
                bead(0x409eae, 0.77 * cos(angle), 0.83 * sin(angle), 0.958, 0.146 + 0.15 * rng())
              }
            bead(a > 0 ? 0xc1c5ed : gold, -a * 1.91, 1.23, 0.25, 0.313)
          },
          (g, t) => {
            g.position.y = 0.127 * sin(t * 0.65 + a)
          },
        )
        for (let i = 0; i < 6; i++) {
          const u = a * (flank + scale * (rng() - 0.5) * 4.78),
            z = -5 + rng() * 9.4,
            r = scale * (0.21 + rng() * 0.43)
          put('ring', 0xa9aadb, u, 0.026, z, r, r, r, 0, 0, pi / 2)
          put('puff', 0x666791, u, 0.01, z, r, 0.032, r)
        }
      }
    }
    if (room || market) {
      for (let z = -11; z < 6; z += 1.45) {
        put('block', Math.floor(z) % 2 ? 0xe6b683 : 0xeaba87, 0, 0.014, z, half + 3, 0.023, 0.717)
        if (!low)
          for (const a of sides) {
            const u = flank * a + scale * (rng() - 0.5) * 3
            put('puff', 0xdba674, u, 0.038, z, scale * (0.52 + rng()), 0.004, 0.045)
            put('puff', 0xdba674, u + a * 0.67 * scale, 0.038, z + 0.15, 0.59 * scale, 0.004, 0.029)
          }
      }
    }
    if (market) {
      for (const a of sides) {
        const x = flank * a
        const { p, bead, shade } = prop(x, -9, scale)
        shade(3.44, 2.23)
        for (const j of sides) p('post', wood, 2.16 * j, 2.31, 0, 0.132, 2.31, 0.132)
        for (let i = -4; i <= 4; i++) {
          const c = i % 2 ? cream : a > 0 ? teal : red
          p('block', c, i * 0.57, 4.74, 0, 0.293, 0.112, 1.54, 0, 0, 0.28)
          p('puff', c, i * 0.57, 4.264, 1.45, 0.301, 0.331, 0.143)
        }
        for (let i = 0; i < 2; i++) {
          const h = 2.03 - i * 0.94,
            z = i * 1.21
          p('block', wood, 0, h * 0.5, z, 2.296, h * 0.5, 0.598)
          for (let j = 0; j < 3; j++)
            p('block', oak, 0, h - 0.14 - j * 0.295, z + 0.606, 2.312, 0.134, 0.046)
          for (let j = -2; j <= 2; j++) {
            const u = 0.823 * j
            const c = a > 0 ? (i ? peach : leaf) : i ? red : gold
            p('puff', c, u, h + 0.314, z, 0.413, 0.41, 0.413)
            p('post', wood, u, h + 0.764, z, 0.04, 0.119, 0.04, -0.21)
            p('puff', jade, u + 0.146, h + 0.803, z, 0.171, 0.081, 0.09, 0.36)
          }
          for (const j of sides)
            for (let l = 0; l < 3; l++) bead(wood, j * 2.16, h - 0.14 - l * 0.295, z + 0.654, 0.041)
        }
      }
    }
    if (room) {
      put('block', room, 0, 4, -13.6, half + 3, 5, 0.4)
      put('block', cream, 0, 0.22, -13.08, half + 3, 0.222, 0.15)
      put('block', cream, 0, 1.32, -13.08, half + 3, 0.062, 0.09)
      for (let x = -half; x <= half; x += 1.16) put('block', cream, x, 0.86, -13.12, 0.032, 0.45, 0.043)
      // Wooden wall clock, framed picture and asymmetrical reading lights.
      for (const a of sides) {
        const x = a * width * 0.238
        if (width < 15 && a === -1) continue
        if (a < 0) {
          put('puff', oak, x, 3.86, -12.95, 0.96, 0.96, 0.13)
          put('puff', cream, x, 3.86, -12.81, 0.83, 0.83, 0.096)
          for (let j = 0; j < 12; j++) {
            const t = (j * pi) / 6
            put(
              'bead',
              j % 3 === 0 ? red : wood,
              x + sin(t) * 0.69,
              3.86 + cos(t) * 0.69,
              -12.72,
              0.044,
              0.044,
              0.046,
            )
          }
          put('block', ink, x - 0.16, 4.01, -12.69, 0.046, 0.28, 0.03, 0.82)
          put('block', ink, x + 0.14, 4.12, -12.67, 0.036, 0.34, 0.029, -0.52)
          put('bead', red, x, 3.86, -12.61, 0.084, 0.086, 0.04)
        } else {
          put('block', white, x, 3.76, -12.86, 1.12, 0.966, 0.096, 0.09)
          put('block', 0x91ced6, x, 3.76, -12.73, 0.966, 0.78, 0.046, 0.09)
          put('puff', gold, x + 0.38, 4.01, -12.65, 0.34, 0.34, 0.027)
          put('puff', jade, x + 0.13, 3.32, -12.63, 0.77, 0.283, 0.025)
          put('puff', leaf, x - 0.28, 3.26, -12.56, 0.65, 0.28, 0.021)
        }
      }
      if (width > 15) {
        const x = width * 0.13
        put('block', wood, x, 6.39, -11, 0.028, 1.04, 0.027)
        put(
          'peak',
          id === 'letters' ? grape : id === 'routine' ? teal : peach,
          x,
          5.05,
          -11,
          0.83,
          0.62,
          0.82,
        )
        put('puff', 0xffe7a5, x, 4.39, -11, 0.39, 0.22, 0.37)
      }
      // Painted dots are quiet near the central task area.
      if (!low)
        for (const a of sides)
          for (let j = 0; j < 7; j++)
            for (let i = 0; i < 6; i++) {
              put(
                'puff',
                cream,
                a * (flank + scale * (i - 2.5 + 0.42 * (j % 2))),
                1.83 + j * 0.85,
                -13.19,
                0.069,
                0.069,
                0.027,
              )
            }
      for (const a of sides) {
        const x = flank * a
        const { p, bead, disc, shade, heart } = prop(x, -9.35, scale)
        shade(2.87, 1.8)
        if (id === 'routine' || (id === 'palette' && a < 0)) {
          p('block', oak, 0, 3.28, 0, 1.97, 2.19, 0.152)
          p('block', cream, 0, 3.28, 0.13, 1.85, 2.09, 0.096)
          p('block', id === 'routine' ? 0x78bcca : 0x83d2ee, 0, 3.28, 0.22, 1.69, 1.91, 0.067)
          p('puff', 0xa2ce73, -0.61, 1.76, 0.305, 1.01, 0.313, 0.059)
          p('puff', jade, 0.63, 1.69, 0.334, 0.96, 0.31, 0.072)
          for (let i = -1; i <= 1; i++)
            p('puff', white, i * 0.4 - 0.376, 4.36, 0.3, 0.43, i ? 0.176 : 0.335, 0.074)
          if (id === 'routine') {
            for (let i = -2; i <= 2; i++)
              for (let j = 0; j < 3; j++)
                p('bead', white, i * 0.526 + 0.136, 2.41 + 0.715 * j, 0.357, 0.041, 0.152, 0.054, -0.398)
            for (const j of sides) {
              p('puff', gold, 1.72 * j, 4.135, 0.42, 0.468, 1.54, 0.28, -0.111 * j)
              p('puff', gold, 1.78 * j, 2.052, 0.41, 0.423, 1.103, 0.316, 0.12 * j)
              p('block', peach, 1.617 * j, 2.97, 0.572, 0.332, 0.136, 0.236)
              const u = j * 0.64
              p('block', ink, u, 0.153, 1.66, 0.541, 0.13, 0.827)
              p('block', a < 0 ? red : teal, u, 0.459, 1.686, 0.529, 0.301, 0.796)
              p('block', a < 0 ? red : teal, u, 0.784, 1.372, 0.52, 0.706, 0.494)
              p('block', gold, u, 1.415, 1.372, 0.583, 0.141, 0.539)
            }
          } else disc(gold, 0.831, 4.57, 0.315, 0.431)
          p('block', white, 0, 3.29, 0.385, 0.058, 1.92, 0.057)
          p('block', white, 0, 3.29, 0.385, 1.72, 0.052, 0.054)
          p('block', oak, 0, 1.17, 0.29, 2.12, 0.123, 0.446)
        }
        if (id === 'palette') {
          if (a > 0) {
            for (const j of sides) p('block', oak, j * 0.91, 2.33, 0, 0.113, 2.42, 0.123, j * 0.272)
            p('block', oak, 0, 2.46, 0, 0.18, 2.45, 0.125)
            p('block', cream, 0, 2.92, 0.22, 2.074, 1.696, 0.127)
            p('block', 0x83d2ee, 0, 2.92, 0.339, 1.885, 1.526, 0.053)
            disc(gold, 0.641, 3.83, 0.404, 0.391)
            for (const j of sides)
              p('puff', j < 0 ? leaf : jade, j * 0.69, 2.027, 0.395, 1.119, 0.574, 0.055, -j * 0.217)
            p('block', white, -0.4, 2.59, 0.485, 0.52, 0.564, 0.061)
            for (const j of sides)
              p('block', red, -0.4 + j * 0.329, 3.299, 0.485, 0.461, 0.104, 0.069, -j * 0.578)
            p('block', wood, -0.404, 2.385, 0.536, 0.154, 0.346, 0.044)
            p('block', oak, 0, 1.244, 0.357, 2.16, 0.133, 0.287)
          } else {
            for (let i = -2; i <= 2; i++) {
              const h = 2.49 + rng() * 0.61,
                t = -i * 0.176
              p(
                'post',
                candy[i + 2],
                i * 0.189 + h * 0.5 * sin(-t),
                h * 0.5,
                1.85,
                0.136,
                h * 0.5,
                0.139,
                t,
              )
              p(
                'peak',
                cream,
                i * 0.189 + (h + 0.14) * sin(-t),
                h * cos(t * 0.5) + 0.136,
                1.85,
                0.137,
                0.26,
                0.136,
                t,
              )
              bead(candy[i + 2], i * 0.189 + (h + 0.34) * sin(-t), h * cos(t * 0.5) + 0.34, 1.85, 0.061)
            }
            p('post', teal, 0, 0.82, 1.79, 0.91, 0.81, 0.91)
            p('ring', cream, 0, 1.638, 1.79, 0.799, 0.799, 0.799, 0, 0, pi / 2)
            heart(0, 0.83, 2.644, 0.517, gold)
          }
        }
        if (['counting', 'letters', 'emotions'].includes(id)) {
          for (const j of sides) p('block', oak, j * 2.089, 2.129, 0, 0.132, 2.075, 0.72)
          for (let i = 0; i < 3; i++) {
            const v = 0.26 + i * 1.812
            p('block', oak, 0, v, 0, 2.265, 0.134, 0.797)
            p('block', cream, 0, v + 0.069, 0.791, 2.223, 0.051, 0.029)
            if (id === 'letters') {
              for (let j = 0; j < 7; j++) {
                const h = 1.09 + 0.387 * rng(),
                  u = -1.587 + 0.524 * j,
                  c = candy[(j + i * 2 + 3 + a) % 6]
                p('block', c, u, v + 0.132 + h * 0.5, 0, 0.238, h * 0.5, 0.631)
                for (const k of [0.318, 0.461]) p('block', cream, u, v + k, 0.628, 0.211, 0.033, 0.035)
                disc(cream, u, v + h - 0.122, 0.621, 0.098, 0.038)
              }
            } else if (id === 'emotions') {
              for (let j = -1; j <= 1; j++) {
                const u = j * 1.251,
                  c = candy[(i * 2 + j + 3 + a) % 6]
                p('puff', c, u, v + 0.712, 0, 0.577, 0.576, 0.535)
                for (const k of sides) bead(ink, u + k * 0.209, v + 0.794, 0.498, 0.059)
                for (let k = -2; k <= 2; k++)
                  bead(ink, u + 0.072 * k, v + 0.568 + k * k * 0.016, 0.512, 0.041)
                p('puff', jade, u + 0.159, v + 1.306, 0, 0.267, 0.108, 0.147, 0.349)
              }
            } else if (i === 2) {
              for (let j = 0; j < 4; j++)
                p(
                  'puff',
                  candy[j],
                  -0.952,
                  v + 0.326 + j * 0.287,
                  0,
                  0.777 - 0.101 * j,
                  0.193,
                  0.78 - 0.101 * j,
                )
              bead(red, -0.952, v + 1.477, 0, 0.241)
              p('puff', peach, 0.936, v + 0.824, 0, 0.673, 0.697, 0.676)
              p('ring', cream, 0.936, v + 0.824, 0, 0.673, 0.694, 0.673, 0.51, 0.751)
            } else {
              for (let j = -1; j <= 1; j++) {
                const u = j * 1.27
                p('block', candy[(i * 2 + j + 3 + a) % 6], u, v + 0.742, 0, 0.593, 0.604, 0.597)
                if (j === 0) disc(cream, u, v + 0.742, 0.596, 0.34)
                else if (j < 0) p('block', white, u, v + 0.742, 0.604, 0.227, 0.229, 0.062, pi * 0.25)
                else heart(u, v + 0.753, 0.605, 0.383, cream)
              }
            }
          }
        }
      }
    }
    // Light falls off towards the edges of the table. Bake the grain, streaks and
    // indirect occlusion together rather than sampling extra maps in every shader.
    if (!low) {
      const sheet = document.createElement('canvas')
      sheet.width = high ? 768 : 384
      sheet.height = high ? 512 : 256
      const brush = sheet.getContext('2d')!
      brush.scale(sheet.width, sheet.height)
      const vignette = brush.createRadialGradient(0.5, 0.71, 0.09, 0.5, 0.71, 0.665)
      vignette.addColorStop(0, '#fff0ba4d')
      vignette.addColorStop(0.43, '#fff4c00b')
      vignette.addColorStop(1, '#2c295055')
      brush.fillStyle = vignette
      brush.fillRect(0, 0, 1, 1)
      const noise = stream(318)
      for (let i = 0; i < 1400; i++) {
        brush.fillStyle = i % 2 ? '#6542250c' : '#fff4d817'
        brush.fillRect(noise(), noise(), noise() * (room || market ? 0.06 : 0.006), 0.003)
      }
      if (reef) {
        brush.strokeStyle = '#fff4ba33'
        brush.lineWidth = 0.002
        for (let i = 0; i < 66; i++) {
          brush.beginPath()
          brush.ellipse(noise(), noise(), 0.05 + noise() * 0.077, 0.043, noise() * 0.31, 0, pi * 2)
          brush.stroke()
        }
      }
      const pattern = new T.CanvasTexture(sheet)
      pattern.colorSpace = T.SRGBColorSpace
      const surface = new T.Mesh(
        new T.PlaneGeometry(width + 0.3, 21),
        new T.MeshBasicMaterial({
          map: pattern,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      )
      surface.position.set(0, room || market ? 0.041 : 0.007, -5)
      surface.rotation.x = -pi * 0.5
      surface.renderOrder = -1
      root.add(surface)
      cleanup.push(() => {
        pattern.dispose()
        surface.material.dispose()
        surface.geometry.dispose()
      })
    }
    if (room || market) {
      for (const a of sides) {
        // A string of fabric pennants marks the outer edge of each toy room.
        if (!market) {
          for (let i = 0; i < 6; i++) {
            const x = a * (half - i * scale * 0.725)
            const y = 5.92 - 0.75 * sin(i * 0.51)
            const { p } = prop(x, -11.85, scale, y)
            p('block', cream, 0, 0, 0, 0.44, 0.024, 0.024, a * 0.39 * cos(i * 0.51))
            p(
              'peak',
              candy[(i + 1 + a) % 6],
              0,
              -0.291,
              0,
              0.32,
              0.335,
              0.061,
              pi + a * 0.14 * cos(i * 0.51),
            )
          }
        }
        const x = a * (half - 0.51 * scale)
        const { p, bead, shade, heart } = prop(x, 3.39, scale)
        shade(1.38, 1.31)
        if (id === 'letters') {
          for (let j = 0; j < 3; j++) {
            p('block', candy[j + 1 + a], a * 0.054 * j, 0.15 + j * 0.27, 0, 0.885, 0.126, 0.536)
            p('block', cream, a * 0.054 * j, 0.15 + j * 0.27, 0.532, 0.803, 0.081, 0.028)
          }
          p('puff', teal, 0, 0.914, 0, 0.42, 0.158, 0.304)
          bead(gold, 0.327, 0.952, 0, 0.112)
        } else if (id === 'counting') {
          p('puff', a === 1 ? red : blue, 0, 0.58, 0, 0.69, 0.672, 0.687)
          p('ring', cream, 0, 0.58, 0, 0.684, 0.675, 0.687, 0.43, 0.66)
        } else if (id === 'emotions') {
          heart(0, 0.587, 0, 0.884, a === 1 ? red : teal)
        } else if (id === 'palette' || market) {
          for (let i = 0; i < 2; i++) {
            const h = i ? 0.41 : 0.573
            p('post', candy[i * 2 + 2 + a], -a * i * 0.739, h, 0, 0.415, h, 0.415)
            p('post', cream, -a * i * 0.739, h * 2, 0, 0.429, 0.089, 0.429)
            p('post', candy[i * 2 + 2 + a], -a * i * 0.739, h * 2 + 0.09, 0, 0.313, 0.021, 0.313)
          }
        } else {
          p('post', peach, 0, 0.39, 0, 0.506, 0.38, 0.501)
          p('post', cream, 0, 0.781, 0, 0.519, 0.065, 0.527)
          plant(x, 3.39, scale * 1.14, jade, scale * 0.781)
        }
      }
    }
    if (reef || season || id === 'habitats' || id === 'compare') {
      for (const a of sides) {
        for (let j = 0; j < 3; j++) {
          const x = a * (half - scale * (0.21 + j * 0.56)),
            z = 2.17 + j * 1.42
          if (winter) put('puff', white, x, 0.09, z, 0.85 * scale, 0.53 * scale, 0.83 * scale)
          else {
            plant(x, z, scale * (1.57 - j * 0.33), reef ? teal : autumn ? 0xb07935 : jade)
            if (!reef)
              bloom(b, x, z, scale * (2.05 - j * 0.41), autumn ? gold : summer ? white : pink, 0.029)
          }
        }
      }
    }
    if (space || id === 'travel') {
      for (const a of sides) {
        const x = (half - 0.57 * scale) * a
        const { p, shade } = prop(x, 3.381, scale)
        shade(1.46, 1.06)
        if (space) {
          for (let j = 0; j < 4; j++) {
            const r = 0.366 + sin(j * 1.71) * 0.2
            p(
              'bead',
              j % 2 ? 0x7166ab : 0x8583bb,
              a * (j - 1) * 0.57,
              r * 0.53,
              j * 0.46,
              r * 1.45,
              r * 1.21,
              r,
            )
          }
        } else {
          p('block', ink, 0, 0.113, 0, 0.529, 0.112, 0.528)
          p('peak', peach, 0, 0.798, 0, 0.473, 0.783, 0.473)
          p('post', cream, 0, 0.724, 0, 0.308, 0.103, 0.308)
        }
      }
    }
  }
  make()
  cleanup.push(b.finish())
  return {
    tick(time: number) {
      for (const fn of moving) fn(time)
    },
    dispose() {
      if (scene.background === backdrop) scene.background = old
      backdrop.dispose()
      scene.remove(root)
      for (const fn of cleanup) fn()
      art.dispose()
    },
  }
}
