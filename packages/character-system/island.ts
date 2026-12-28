import { pen } from './ink'
import { isletPic, places } from './worlds'
import { playGreeting } from './greeting'

type Cell = { x: number; y: number; size: number }
export function mountIsland(
  canvas: HTMLCanvasElement,
  high: boolean,
  low: boolean,
  motion: boolean,
  fail: () => void,
) {
  const c = canvas.getContext('2d')
  if (!c) throw Error('Canvas 2D')
  const host = canvas.parentElement!
  const { at, oval, line, star, wash, glow } = pen(c)
  let cells: Cell[] = []
  let width = 0,
    height = 0
  let cancel: (() => void) | undefined
  const pictures = places.map((id) => {
    const image = new Image()
    image.onload = () => draw()
    image.onerror = fail
    image.src = isletPic(id)
    return image
  })

  function sea() {
    c!.fillStyle = wash(0, height, '#a4e9eb', '#80dfd7', '#66c8e0')
    c!.fillRect(0, 0, width, height)
    const max = Math.max(width, height)
    oval(
      width * 0.45,
      height * 0.48,
      max,
      max,
      glow(width * 0.45, height * 0.48, max * 0.7, '#eaffd981', '#94ead727', '#077bc956'),
    )
    for (const [i, { x, y, size }] of cells.entries()) {
      const next = cells[i + 1]
      // A winding trail runs between neighbours without crossing their labels.
      if (next && next.x > x) {
        c!.setLineDash([1, 10 * size + 3])
        c!.beginPath()
        c!.moveTo(x, y)
        const mid = (next.x + x) / 2
        c!.bezierCurveTo(
          mid - 24 * size,
          y - 57 * size,
          mid + 24 * size,
          next.y + 30 * size,
          next.x,
          next.y,
        )
        c!.strokeStyle = '#ffffe2d9'
        c!.lineWidth = 4 * size
        c!.stroke()
        c!.setLineDash([])
      }
      at(x, y, 0, i % 2 ? -size : size, size, () => {
        oval(0, 6, 155, 58, '#ffffff24')
        line('M-137 -34q7 6 14 0q7 6 14 0M99 42q5 4 10 0q5 4 10 0', '#efffffb0', 2.7)
        star(109, -80, 6, '#fffde7', 4, 0.29)
        star(120, -89, 3, '#ffffffbb', 4, 0.32)
      })
    }
  }
  function draw(active = -1, sheet?: HTMLCanvasElement) {
    if (!width || !height) return
    c!.save()
    const cell = cells[active]
    if (cell) {
      c!.beginPath()
      c!.rect(cell.x - 141 * cell.size, cell.y - 133 * cell.size, 282 * cell.size, 186 * cell.size)
      c!.clip()
    }
    sea()
    cells.forEach(({ x, y, size }, i) => {
      at(x, y, 0, size, size, () => {
        const im = pictures[i]
        if (i === active && sheet) c!.drawImage(sheet, -140, -132, 280, 184)
        else if (im.naturalWidth) c!.drawImage(im, -140, -132, 280, 184)
      })
    })
    c!.restore()
  }
  const buttons = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.arch-place'))
  function size() {
    const bounds = canvas.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio, low ? 1 : high ? 2 : 1.5, 2400 / width, 3200 / height)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    c!.setTransform(ratio, 0, 0, ratio, 0, 0)
    c!.lineCap = 'round'
    c!.imageSmoothingQuality = low ? 'low' : 'high'
    cells = buttons().map((button) => {
      const b = button.getBoundingClientRect()
      const label = button.querySelector('span')!.getBoundingClientRect()
      const size = Math.max(0, Math.min(b.width / 277, (b.height - label.height) / 154))
      return { x: b.x - bounds.x + b.width / 2, y: label.y - bounds.y - 22 * size, size }
    })
    draw()
  }
  const ro = new ResizeObserver(size)
  ro.observe(host)
  const inspect = new MutationObserver(() => {
    for (const button of buttons()) ro.observe(button.querySelector('span')!)
    size()
  })
  inspect.observe(host, { childList: true })
  size()
  function stop() {
    if (!cancel) return
    cancel()
    cancel = undefined
    draw()
  }
  function greet(event: Event) {
    if (!motion || low || !(event.target instanceof Element)) return
    const button = event.target.closest('button')
    if (
      !button ||
      (event instanceof PointerEvent &&
        (event.pointerType === 'touch' || button.contains(event.relatedTarget as Node | null)))
    )
      return
    if (event.type === 'focusin' && !button.matches(':focus-visible')) return
    const i = buttons().indexOf(button)
    if (i < 0) return
    stop()
    if (places[i] !== 'calm') cancel = playGreeting(places[i], (sheet) => draw(i, sheet), stop)
  }
  host.addEventListener('pointerover', greet)
  host.addEventListener('focusin', greet)
  host.addEventListener('click', stop)
  host.addEventListener('pointerleave', stop)
  host.addEventListener('focusout', stop)
  return () => {
    cancel?.()
    inspect.disconnect()
    ro.disconnect()
    for (const picture of pictures) picture.onload = picture.onerror = null
    host.removeEventListener('pointerover', greet)
    host.removeEventListener('focusin', greet)
    host.removeEventListener('click', stop)
    host.removeEventListener('pointerleave', stop)
    host.removeEventListener('focusout', stop)
  }
}
