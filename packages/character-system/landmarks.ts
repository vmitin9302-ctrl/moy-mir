import type { Group } from 'three'
import { stream, type Kit } from './garden'

type Drift = (draw: (kit: Kit) => void, animate: (group: Group, t: number) => void) => void
const { cos, sin, PI } = Math
const vanilla = 0xffefc7,
  light = 0xfff8e6,
  honey = 0xfcae36,
  oak = 0x995130,
  dark = 0x492d44,
  leaf = 0x47975c,
  mint = 0x60cdbb,
  blush = 0xf48b92,
  red = 0xe84854,
  mauve = 0xac7dd7
const bright = [red, honey, 0x9ac746, 0x20acb2, 0x518fda, mauve]
const sides = [-1, 1]

// Keep all small detail in the wings. The same mesh batch includes the fixed scenery.
// Only objects that actually move incur separate draw calls.
export function landmarks(id: string, width: number, b: Kit, drift: Drift, low: boolean) {
  const scale = Math.min(1, width / 15),
    flank = width * 0.38
  const rng = stream(8771)
  function local(x: number, z: number, s = scale, y = 0.05, kit = b) {
    const draw: Kit['put'] = (kind, color, u, v, w, a, h, d, rz = 0, ry = 0, rx = 0) =>
      kit.put(kind, color, x + u * s, y + v * s, z + w * s, a * s, h * s, d * s, rz, ry, rx)
    function bead(c: number, u: number, v: number, w: number, r: number) {
      draw('bead', c, u, v, w, r, r, r)
    }
    function shade(a: number, d: number) {
      kit.shadow(x, z, s * a, s * d, y + 0.022)
    }
    function face(u: number, v: number, w: number, f: number) {
      for (const sign of sides) {
        draw('puff', dark, u + sign * 0.268 * f, v, w, 0.08 * f, 0.115 * f, 0.065 * f)
        bead(light, u + (sign * 0.268 - 0.023) * f, v + 0.045 * f, w + 0.051 * f, 0.029 * f)
        draw(
          'puff',
          blush,
          u + 0.39 * sign * f,
          v - 0.139 * f,
          w - 0.046 * f,
          0.12 * f,
          0.057 * f,
          0.048 * f,
        )
      }
      for (let j = -2; j <= 2; j++)
        bead(dark, u + j * 0.05 * f, v + (-0.12 + j * j * 0.012) * f, w + 0.032 * f, 0.031 * f)
    }
    function flower(u: number, v: number, w: number, r: number, c: number, n = 8) {
      for (let j = 0; j < n; j++) {
        const a = (2 * j * PI) / n
        draw(
          'leaf',
          c,
          u + 0.6 * r * sin(a),
          v + 0.6 * r * cos(a),
          w,
          0.251 * r,
          0.55 * r,
          0.2 * r,
          -a,
          0,
          -0.25,
        )
      }
      draw('puff', n > 9 ? 0x864732 : honey, u, v, w + 0.078 * r, r * 0.43, r * 0.43, r * 0.218)
      if (n > 9)
        for (let i = 0; i < 12; i++)
          bead(
            0xc67329,
            u + 0.314 * r * sin(i * 0.524),
            v + 0.314 * r * cos(i * 0.524),
            w + 0.24 * r,
            0.041 * r,
          )
    }
    function rosette(u: number, v: number, w: number, size: number) {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.42 + 0.1
        draw(
          'leaf',
          [0x238875, 0x55a861, 0x81b942][(i + 3) % 3],
          u + 0.42 * size * sin(a),
          v + 0.44 * size * cos(a),
          w + 0.05 * i,
          0.19 * size,
          0.51 * size,
          0.21 * size,
          -a,
          0,
          0.1 + i * 0.14,
        )
      }
    }
    return { draw, bead, shade, face, flower, rosette }
  }
  if (['letters', 'emotions', 'counting', 'palette', 'routine'].includes(id)) {
    const night = id === 'letters' || id === 'emotions'
    const cord = night ? 0x715174 : 0x986546
    // A catenary of glass lights, or hanging swatches in the art room.
    if (id !== 'routine') {
      const count = Math.max(9, Math.ceil(width / 1.04))
      for (let i = 0; i <= count; i++) {
        const u = i / count - 0.5,
          x = u * width,
          y = 4.58 + 5.4 * u * u
        b.put(
          'post',
          cord,
          x,
          y,
          -11.97,
          0.021,
          (0.64 * width) / count,
          0.021,
          PI / 2 + Math.atan((10.8 * u) / width),
        )
        if (id === 'palette') {
          b.put('block', light, x, y - 0.452, -11.91, 0.32, 0.388, 0.034, 0.11 * sin(i * 1.3))
          b.put('block', bright[i % 6], x, y - 0.43, -11.865, 0.273, 0.275, 0.03, 0.11 * sin(i * 1.3))
          b.put('block', oak, x, y - 0.088, -11.83, 0.049, 0.13, 0.06)
        } else {
          b.put('post', cord, x, y - 0.063, -11.98, 0.064, 0.133, 0.064)
          b.put('puff', i % 3 === 0 ? 0xffbe52 : 0xffeda6, x, y - 0.246, -11.98, 0.131, 0.18, 0.133)
          b.put('bead', light, x - 0.047, y - 0.19, -11.882, 0.036, 0.056, 0.035)
        }
      }
    }
    for (const a of sides) {
      const x = a * flank
      if (id === 'letters') {
        // Glazed turrets on the bookcases, with roof tiles and a gold finial.
        const { draw, bead } = local(x + a * 1.9 * scale, -9.3)
        draw('post', 0xd6ad79, 0, 2.5, 0.77, 0.407, 2.52, 0.404)
        for (let j = 0; j < 5; j++) {
          draw('post', vanilla, 0, 0.28 + j * 1.04, 0.77, 0.427, 0.078, 0.434)
          draw(
            'peak',
            j % 2 ? 0x735bb6 : 0x8468c3,
            0,
            5.26 + 0.22 * j,
            0.77,
            0.746 - j * 0.113,
            0.416,
            0.745 - j * 0.113,
          )
        }
        bead(honey, 0, 6.53, 0.77, 0.154)
        for (let i = 0; i < 3; i++) {
          draw('block', 0x704471, 0, 1.12 + i * 1.04, 1.16, 0.115, 0.232, 0.069)
          draw('block', 0xffdd76, 0, 1.12 + i * 1.04, 1.218, 0.07, 0.175, 0.036)
        }
        const arch = local(x - a * 3.58 * scale, -12, scale, 0.25)
        for (const s of sides) {
          arch.draw('post', 0x654493, s * 0.868, 2.39, 0, 0.109, 0.94, 0.12)
          arch.draw('block', 0x8bcede, s * 0.391, 2.36, 0, 0.39, 0.917, 0.065)
        }
        arch.draw('puff', 0xffcc73, 0, 3.25, 0, 0.837, 0.859, 0.08)
        arch.draw('ring', 0xffedac, 0, 3.23, 0.061, 0.84, 0.84, 0.84)
        for (let i = -2; i <= 2; i++)
          arch.draw('post', vanilla, i * 0.36, 2.33, 0.108, 0.027, 0.89, 0.027)
        arch.draw('block', vanilla, 0, 1.48, 0, 1.02, 0.097, 0.13)
        arch.flower(0, 3.23, 0.128, 0.67, light)
      }
      if (id === 'counting') {
        const { draw, shade, bead } = local(x, -8.56)
        shade(3.12, 1.64)
        draw('block', oak, 0, 0.265, 0, 2.34, 0.226, 0.646)
        draw('block', vanilla, 0, 0.43, 0, 2.28, 0.08, 0.651)
        for (const sign of sides) {
          draw('post', 0xa55831, sign * 1.96, 2.27, 0, 0.134, 2.1, 0.163)
          bead(honey, sign * 1.96, 4.46, 0, 0.221)
        }
        for (let row = 0; row < 5; row++) {
          const y = 1 + row * 0.676
          draw('post', 0xd19962, 0, y, 0, 0.059, 1.98, 0.056, PI * 0.5)
          for (let i = 0; i < 5; i++) {
            const u = i <= row ? -1.57 + i * 0.51 : 1.57 - (4 - i) * 0.51
            draw('puff', bright[4 - row], u * a, y, 0, 0.247, 0.301, 0.301)
            draw('puff', 0xffefca, u * a - 0.069, y + 0.117, 0.222, 0.046, 0.064, 0.033)
          }
        }
        draw('block', oak, 0, 4.19, 0, 1.98, 0.108, 0.16)
        for (let i = -2; i <= 2; i++) {
          const u = i * 0.77
          draw('block', bright[i + 2], u, 0.43, 0.67, 0.274, 0.134, 0.042)
        }
      }
      if (id === 'emotions') {
        // A small velvet puppet stage with two softly lit plush toys.
        const { draw, shade, bead, face } = local(x, -8.68)
        shade(3.1, 1.56)
        draw('block', 0x803c71, 0, 2.65, -0.57, 2.5, 2.31, 0.21)
        draw('block', 0x814665, 0, 0.62, 0, 2.38, 0.599, 0.781)
        draw('block', 0xffcc7a, 0, 1.21, 0, 2.48, 0.129, 0.81)
        for (let j = -3; j <= 3; j++)
          draw(
            'puff',
            j % 2 ? 0xb13c5e : 0xcd4d6f,
            j * 0.707,
            4.88 - 0.4 * cos(j * 1.05),
            0.021,
            0.699,
            0.66,
            0.39,
          )
        for (const s of sides)
          for (let j = 0; j < 4; j++) {
            const u = s * (1.61 + 0.21 * j)
            draw('puff', j % 2 ? 0xbe4062 : 0xe26480, u, 2.65, 0.06, 0.249, 2.12, 0.343, -0.05 * s)
            draw('puff', honey, u, 2.24, 0.117, 0.265, 0.119, 0.346)
          }
        const colour = a > 0 ? 0xf6bb84 : 0xffe8b8
        draw('puff', a > 0 ? mint : 0xbca4e7, 0, 1.898, 0.02, 0.707, 0.615, 0.54)
        draw('puff', colour, 0, 2.821, 0, 0.938, 0.857, 0.889)
        for (const s of sides) {
          draw('puff', colour, s * 0.647, 3.47, 0, 0.315, a > 0 ? 0.33 : 0.554, 0.297, -s * 0.35)
          draw('puff', blush, s * 0.672, 3.53, 0.212, 0.144, a > 0 ? 0.143 : 0.31, 0.091, -s * 0.35)
          draw('puff', colour, s * 0.63, 1.932, 0.36, 0.269, 0.32, 0.24, -0.68 * s)
          draw('puff', blush, s * 0.194, 0.701, 0.788, 0.274, 0.417, 0.119, -0.6 * s)
        }
        face(0, 2.869, 0.823, 1.04)
        bead(0xb36959, 0, 2.946, 0.887, 0.067)
      }
      if (id === 'routine' || id === 'palette') {
        const { draw, rosette, flower, shade } = local(a * (flank + 2.77 * scale), -6.31)
        shade(0.956, 0.81)
        draw('post', id === 'routine' ? 0xf58b54 : 0x437a9e, 0, 0.614, 0, 0.568, 0.608, 0.573)
        draw('post', vanilla, 0, 1.121, 0, 0.614, 0.124, 0.611)
        rosette(0, 1.2, 0, 1.23)
        for (let i = -1; i <= 1; i++) {
          draw('post', leaf, i * 0.297, 1.986, 0, 0.031, 0.89, 0.028, -i * 0.158)
          flower(i * 0.437, 2.82 - 0.389 * Math.abs(i), 0.12, 0.337, i ? blush : light)
        }
      }
    }
    return
  }
  for (const a of sides) {
    const x = a * flank
    if (id === 'fields' || id === 'market') {
      const { draw, shade, flower, rosette } = local(a * (flank + 2.439 * scale), -1.93)
      shade(1.56, 0.761)
      if (id === 'market') {
        draw('post', oak, 0, 0.469, 0, 0.694, 0.465, 0.689)
        for (const y of [0.27, 0.73]) draw('post', 0x654046, 0, y, 0, 0.735, 0.052, 0.725)
      }
      for (let i = -1; i <= 1; i++) {
        const y = 2.38 - 0.58 * Math.abs(i)
        draw('post', leaf, i * 0.304, y * 0.5, 0, 0.046, y * 0.5, 0.046, -i * 0.216)
        flower(
          i * 0.51,
          y,
          -i * 0.13,
          id === 'market' ? 0.406 : 0.48,
          id === 'market' ? (i ? blush : light) : i ? honey : 0xffdd41,
          id === 'market' ? 8 : 13,
        )
      }
      rosette(0, id === 'market' ? 0.873 : 0.021, 0.1, 1.31)
      if (id === 'fields' && a === 1 && width > 12) {
        const hub = x - 4.05 * scale
        const mill = local(hub, -12.09)
        mill.draw('post', 0xffd898, 0, 1.85, 0, 0.739, 1.86, 0.747)
        mill.draw('peak', 0xc95648, 0, 3.967, 0, 0.969, 0.751, 0.971)
        mill.draw('block', 0x7a4b40, 0, 0.523, 0.661, 0.26, 0.54, 0.136)
        drift(
          (k) => {
            const { draw, bead } = local(0, 0, scale, 0, k)
            for (let i = 0; i < 4; i++) {
              const angle = (i * PI) / 2
              draw('block', oak, -0.85 * sin(angle), 0.85 * cos(angle), 0, 0.062, 0.938, 0.046, angle)
              draw(
                'block',
                vanilla,
                -1.17 * sin(angle) + 0.196 * cos(angle),
                1.17 * cos(angle) + 0.196 * sin(angle),
                0,
                0.15,
                0.614,
                0.056,
                angle,
              )
            }
            bead(red, 0, 0, 0.06, 0.209)
          },
          (g, t) => {
            g.position.set(hub, 3.35 * scale, -11.18)
            g.rotation.z = 0.19 * t + 0.4
          },
        )
      }
    }
    if (id === 'habitats' || ['spring', 'autumn', 'summer', 'compare'].includes(id)) {
      const { draw, shade, rosette, bead } = local(x + a * 1.412 * scale, 1.18)
      shade(1.32, 0.656)
      for (let j = 0; j < 2; j++) {
        const size = j ? 0.583 : 1,
          u = j ? 0.776 : 0
        draw('post', vanilla, u, 0.367 * size, 0, 0.199 * size, 0.37 * size, 0.195 * size)
        draw('puff', j ? honey : red, u, 0.817 * size, 0, 0.57 * size, 0.356 * size, 0.576 * size)
        for (let m = -1; m <= 1; m++)
          bead(
            vanilla,
            u + 0.241 * m * size,
            (0.987 - 0.14 * Math.abs(m)) * size,
            0.461 * size,
            0.067 * size,
          )
      }
      rosette(-0.821, 0, 0.124, 1.17)
      if (!low)
        for (let j = 0; j < 4; j++)
          rosette((rng() - 0.5) * 3, 0.016, -2.7 - j * 0.94, 0.527 + 0.728 * rng())
      if (id === 'habitats' && a > 0) {
        for (const sign of sides)
          drift(
            (k) => {
              const { draw, bead } = local(0, 0, 0.69 * scale, 0, k)
              draw('leaf', 0xff9943, sign * 0.354, 0.259, 0, 0.33, 0.491, 0.218, -sign * 0.659)
              draw('leaf', 0xffc358, sign * 0.297, -0.168, 0, 0.26, 0.297, 0.224, sign * 0.91)
              bead(0x873b59, sign * 0.454, 0.337, 0.057, 0.112)
              bead(vanilla, sign * 0.47, 0.381, 0.143, 0.048)
              if (sign < 0) draw('puff', dark, 0, 0, 0, 0.059, 0.316, 0.057)
            },
            (g, t) => {
              g.position.set(
                x - 1.39 + 1.12 * sin(0.64 * t),
                3.09 + 0.69 * cos(t * 0.907) + 0.034 * sin(9 * t),
                -8.45,
              )
              g.rotation.set(-0.183, sign * (0.66 + 0.52 * sin(9 * t)), 0.28 * sin(t * 0.54))
            },
          )
      }
    }
    if (id === 'travel') {
      const { draw, shade, bead, rosette } = local(x + 2.579 * scale * a, -5.4)
      shade(0.815, 0.68)
      draw('post', 0x304963, 0, 1.8, 0, 0.112, 1.84, 0.107)
      draw('post', 0x466888, 0, 0.42, 0, 0.241, 0.424, 0.24)
      draw('puff', 0xffe49e, 0, 3.721, 0, 0.435, 0.621, 0.448)
      draw('peak', 0x426783, 0, 4.294, 0, 0.622, 0.33, 0.634)
      bead(honey, 0, 4.627, 0, 0.092)
      for (const s of sides) draw('post', 0x37546d, 0.368 * s, 3.712, 0, 0.04, 0.472, 0.04, -s * 0.123)
      rosette(0.468, 0, 0.1, 0.943)
      if (a > 0 && width > 18)
        for (let j = 0; j < 6; j++)
          b.put('block', vanilla, x - 5, 0.09, -6.468 + 0.708 * j, 0.54, 0.014, 0.197)
    }
    if (id === 'lagoon') {
      const { rosette, flower, shade } = local(x + a * 2 * scale, 0.76)
      shade(1.431, 0.951)
      rosette(0, 0, 0, 1.32)
      flower(0, 0.55, 0.33, 0.411, light, 5)
      if (a === 1)
        drift(
          (k) => {
            const { draw, bead } = local(0, 0, 0.671 * scale, 0, k)
            draw('puff', 0xb85449, 0, 0.031, 0, 1.193, 0.348, 0.515)
            draw('block', vanilla, 0, 0.226, 0, 1.028, 0.08, 0.418)
            draw('post', oak, -0.065, 1.304, 0, 0.04, 1.022, 0.04)
            draw('sail', light, 0.454, 1.39, 0, 0.972, 0.955, 0.16)
            draw('sail', blush, -0.543, 1.14, 0, 0.847, 0.72, 0.129, 0, PI)
            bead(honey, -0.064, 2.361, 0, 0.106)
          },
          (g, t) => {
            g.position.set(
              width * 0.278 + 0.839 * sin(0.219 * t),
              0.131 + 0.037 * sin(1.41 * t),
              -13.682,
            )
            g.rotation.z = 0.045 * sin(t * 1.38)
          },
        )
    }
    if (id === 'reef') {
      const { draw, shade, bead, rosette } = local(x + a * 1.732 * scale, 0.621)
      shade(1.46, 1.146)
      rosette(-a * 0.92, 0, 0, 1.86)
      for (let j = -4; j <= 4; j++) {
        const angle = 0.264 * j
        draw(
          'leaf',
          j % 2 ? 0xf3899d : 0xf6a5ad,
          0.564 * sin(angle),
          0.217 + 0.577 * cos(angle),
          -0.23,
          0.227,
          0.662,
          0.229,
          -angle,
          0,
          -0.21,
        )
        draw(
          'leaf',
          j % 2 ? 0xffd7ab : 0xffc7ab,
          0.538 * sin(angle),
          0.152,
          0.591 * cos(angle),
          0.218,
          0.653,
          0.185,
          -angle,
          0,
          1.59,
        )
      }
      draw('puff', 0xfff6e2, 0, 0.513, 0.231, 0.356, 0.361, 0.354)
      bead(light, -0.086, 0.621, 0.552, 0.081)
      if (a < 0)
        drift(
          (k) => {
            const { draw, bead } = local(0, 0, 0.62 * scale, 0, k)
            for (let j = 0; j < 3; j++) {
              const u = j === 0 ? 0 : -1.36,
                y = j === 0 ? 0 : j === 1 ? 0.85 : -0.633
              draw('puff', j === 0 ? 0xf9ba40 : 0xff8262, u, y, 0, 0.621, 0.344, 0.243)
              draw('leaf', 0xffdf69, u - 0.631, y, 0, 0.274, 0.421, 0.146, -0.21)
              draw('puff', vanilla, u - 0.127, y, 0, 0.088, 0.342, 0.251)
              bead(dark, u + 0.281, y + 0.073, 0.195, 0.061)
              bead(light, u + 0.3, y + 0.101, 0.236, 0.021)
            }
          },
          (g, t) => {
            g.position.set(x + 2 + 1.51 * sin(0.409 * t), 3.135 + 0.378 * sin(t * 0.747), -11.812)
            g.rotation.z = 0.05 * cos(t * 0.9)
          },
        )
    }
    if (id === 'shapes' && a === 1) {
      drift(
        (k) => {
          const { draw, bead } = local(0, 0, 0.691 * scale, 0, k)
          draw('block', vanilla, 0, 0, 0, 0.425, 0.412, 0.514)
          draw('post', honey, 0, 0.578, 0, 0.044, 0.189, 0.047)
          bead(red, 0, 0.806, 0, 0.098)
          for (const s of sides) {
            draw('block', 0xabc6f4, s * 1.179, 0, 0, 0.818, 0.413, 0.081)
            for (let row = 0; row < 2; row++)
              for (let j = 0; j < 4; j++)
                draw(
                  'block',
                  j % 2 ? 0x26487c : 0x425987,
                  s * (0.641 + j * 0.354),
                  row * 0.366 - 0.176,
                  0.077,
                  0.162,
                  0.15,
                  0.035,
                )
            bead(0x383665, 0.167 * s, 0.048, 0.506, 0.077)
          }
        },
        (g, t) => {
          g.position.set(
            x - 3.631 * scale + 0.742 * sin(0.25 * t),
            3.052 + 0.365 * sin(t * 0.73),
            -10.161,
          )
          g.rotation.z = -0.211 + 0.103 * cos(t * 0.52)
          g.rotation.y = 0.31 * sin(0.58 * t)
        },
      )
    }
  }
}
