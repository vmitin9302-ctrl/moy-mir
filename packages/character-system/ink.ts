// Drawing coordinates are local to each piece of the illustration.
export type Paper = CanvasRenderingContext2D
type Colour = string | CanvasGradient
export const tau = Math.PI * 2
export const ink = '#50344a'
export const cream = '#fff5d9'
export const teal = '#158e89'
export const sun = '#ffca48'
export const coral = '#ef6854'

export function pen(c: Paper) {
  c.lineJoin = c.lineCap = 'round'
  function finish(shape: Path2D, fill: Colour, border: string, width: number) {
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    if (border && width) {
      c.lineWidth = width
      c.strokeStyle = border
      c.stroke(shape)
    }
  }
  function path(d: string, fill: Colour, border = '', width = 3) {
    finish(new Path2D(d), fill, border, width)
  }
  function line(d: string, color = ink, width = 3) {
    path(d, '', color, width)
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: Colour,
    border = '',
    width = 3,
    a = 0,
  ) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, a, 0, tau)
    finish(p, fill, border, width)
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: Colour,
    border = '',
    width = 3,
  ) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    finish(p, fill, border, width)
  }
  function at(x: number, y: number, a: number, sx: number, sy: number, draw: () => void) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(sx, sy)
    draw()
    c.restore()
  }
  function star(x: number, y: number, r: number, fill: Colour, n = 5, core = 0.54, border = '') {
    const shape = new Path2D()
    for (let i = 0; i < 2 * n; i++) {
      const a = (i * Math.PI) / n,
        z = i % 2 ? core * r : r
      shape.lineTo(x + Math.sin(a) * z, y - Math.cos(a) * z)
    }
    shape.closePath()
    finish(shape, fill, border, 2)
  }
  function flower(x: number, y: number, r: number, fill: Colour = '#fffaf0') {
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      oval(x + Math.sin(a) * r * 0.63, y - Math.cos(a) * r * 0.63, r * 0.41, r * 0.5, fill, '', 0, a)
    }
    oval(x, y, r * 0.43, r * 0.43, sun)
  }
  function wash(y: number, h: number, ...colours: string[]) {
    const fill = c.createLinearGradient(0, y, 0, y + h)
    colours.forEach((col, i) => fill.addColorStop(i / (colours.length - 1), col))
    return fill
  }
  function glow(x: number, y: number, r: number, ...colours: string[]) {
    const fill = c.createRadialGradient(x, y, 0, x, y, r)
    colours.forEach((col, i) => fill.addColorStop(i / (colours.length - 1), col))
    return fill
  }
  function text(word: string, x: number, y: number, size: number, color: string) {
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `900 ${size}px "Nunito Variable", "Segoe UI", sans-serif`
    c.fillText(word, x, y)
  }
  return { path, line, oval, at, box, star, flower, wash, glow, text }
}
