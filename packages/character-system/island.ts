import { pen } from './ink'
import { toyPic } from './worlds'
import { cadence } from './cadence'
const landmarks = [
  'squirrel',
  'apple',
  'em',
  'three',
  'rocket3',
  'poppy',
  'glad',
  'ship',
  'fish',
  'pack',
  'house',
  'bus',
]
export function mountIsland(
  canvas: HTMLCanvasElement,
  high: boolean,
  low: boolean,
  motion: boolean,
  cursor: { current: number },
  stop: { current: boolean },
) {
  const c = canvas.getContext('2d')
  if (!c) throw Error('Canvas 2D')
  const host = canvas.parentElement!
  const { oval, at, path, line, star, wash } = pen(c)
  const pictures = landmarks.map((name) => {
    const image = new Image()
    image.onload = () => draw(0)
    image.src = toyPic(name)
    return image
  })
  let cells: { x: number; y: number; size: number }[] = []
  let width = 0,
    height = 0,
    frame = 0,
    age = 0,
    last = 0
  function draw(time: number) {
    c!.fillStyle = wash(0, height, '#b5eced', '#7ddad4', '#58bcd4')
    c!.fillRect(0, 0, width, height)
    for (let i = 0; i < 84; i++) {
      const x = width * ((i * 0.6132) % 1) + 4 * Math.sin(time + i),
        y = height * ((i * 0.153) % 1)
      if (i % 4) line(`M${x - 14} ${y}q7 7 14 0q7 7 14 0`, '#ffffff72', 2)
      else star(x, y, 4 + Math.sin(time + i), '#fffbed', 4, 0.3)
    }
    for (const [i, cell] of cells.entries()) {
      const next = cells[i + 1]
      const down = cells.find((b) => Math.abs(cell.x - b.x) < 2 && b.y > cell.y)
      for (const b of [next && cell.x < next.x ? next : null, down]) {
        if (!b) continue
        c!.setLineDash([4, 10])
        line(`M${cell.x} ${cell.y}L${b.x} ${b.y}`, '#ffffd0b0', 4)
        c!.setLineDash([])
      }
    }
    cells.forEach(({ x, y, size }, i) => {
      at(x, y, 0, size, size, () => {
        oval(0, 33, 105, 30, '#207b8a49')
        oval(0, 28, 105, 30, '#d48a52', '#337e81', 3)
        oval(0, 21, 106, 30, '#ffda86', '#fff4c8', 4)
        oval(0, 12, 99, 27, i === 8 ? '#91e5da' : '#78b95c', '#457753', 3)
        oval(0, 6, 96, 25, i === 8 ? '#a8edda' : '#aedf7a')
        for (const s of [-1, 1]) {
          at(62 * s, 3, 0, s, 1, () => {
            path('M-10 5Q-50 -52 -11 -44Q5 -42 0 -11 Q10 -55 24 -32Q33 -10 1 4', '#378968')
            line('M-7 1L-15 -27M1 2L17 -22', '#b0e377', 3)
            star(17, -7, 10, '#fff2a4')
          })
        }
        if (cursor.current === i) oval(0, -31, 70, 68, '#fff6b5', '#fff', 4)
        const im = pictures[i]
        if (im.naturalWidth)
          c!.drawImage(im, -62, -97 + (motion ? Math.sin(time * 1.1 + i) * 2 : 0), 124, 124)
      })
    })
  }
  const size = () => {
    const bounds = canvas.getBoundingClientRect()
    const ratio = Math.min(devicePixelRatio, low ? 1 : high ? 2 : 1.5, 2200 / bounds.width)
    width = bounds.width
    height = bounds.height
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    cells = Array.from(host.querySelectorAll('.arch-place')).map((button) => {
      const b = button.getBoundingClientRect()
      const label = button.querySelector('span')!.getBoundingClientRect()
      const size = Math.min(b.width / 226, (b.height - label.height * 0.7) / 117)
      return { x: b.x - bounds.x + b.width / 2, y: label.y - bounds.y - 17 * size, size }
    })
    draw(age)
  }
  const ro = new ResizeObserver(size)
  ro.observe(host)
  const inspect = new MutationObserver(() => {
    for (const node of host.querySelectorAll('.arch-place')) ro.observe(node)
    size()
  })
  inspect.observe(host, { childList: true })
  size()
  const due = cadence(30)
  function tick(t: number) {
    if (due(t) && !stop.current && !document.hidden) {
      age += Math.min(0.06, (t - last) / 1000)
      draw(age)
      last = t
    }
    frame = requestAnimationFrame(tick)
  }
  if (motion && !low) frame = requestAnimationFrame(tick)
  return () => {
    inspect.disconnect()
    ro.disconnect()
    for (const picture of pictures) picture.onload = null
    cancelAnimationFrame(frame)
  }
}
