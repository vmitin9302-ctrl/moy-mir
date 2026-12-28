import { cadence } from './cadence'
import { drawIslet, greetingSeconds } from './islet'
import type { WorldId } from '../../content/lessons/library'

// Render at the same resolution as the printed sheet. No idle loop.
export function playGreeting(
  world: WorldId,
  paint: (image: HTMLCanvasElement) => void,
  restore: () => void,
  goodbye = false,
) {
  const sheet = document.createElement('canvas')
  sheet.width = 700
  sheet.height = 460
  const ctx = sheet.getContext('2d')
  if (!ctx) return
  ctx.scale(2.5, 2.5)
  ctx.translate(140, 132)
  const due = cadence(30)
  let start: number | undefined
  let id = requestAnimationFrame(frame)
  function frame(now: number) {
    start ??= now
    const seconds = (now - start) / 1000
    if (document.hidden || seconds >= greetingSeconds) {
      restore()
      return
    }
    if (due(now)) {
      ctx!.clearRect(-140, -132, 280, 184)
      drawIslet(ctx!, world, seconds, goodbye)
      paint(sheet)
    }
    id = requestAnimationFrame(frame)
  }
  return () => cancelAnimationFrame(id)
}
