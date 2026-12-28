import { useEffect, useRef, useState } from 'react'
import { drawActor, pose, type Pose } from './puppet'
import { cadence } from './cadence'
import { makeMotion, type Signals } from './motion'
import { guidePics, type GuideId } from './guideData'
import { pen } from './ink'

type Part = { id: GuideId; gesture: string; speaking?: boolean }
type Props = {
  parts: Part[]
  paused: boolean
  reduced?: boolean
  gentle?: boolean
  quality?: string
  speechWord?: Signals['speechWord']
  lesson?: string
  ready?: (live: boolean) => void
}
export function blend(prev: Pose, next: Pose, w: number) {
  const q = w * w * (3 - 2 * w)
  for (const name of Object.keys(next) as (keyof Pose)[])
    next[name] = prev[name] + (next[name] - prev[name]) * q
  return next
}
// Draw all the actors on a single transparent sheet. Their measured controls
// determine the framing, including when a teacher changes the board layout.
export default function Players(props: Props) {
  const host = useRef<HTMLCanvasElement>(null)
  const input = useRef(props)
  input.current = props
  const [failed, fail] = useState(false)
  const names = props.parts.map((p) => p.id).join(',')
  const flat = props.reduced || failed
  const redraw = useRef<() => void>(() => {})
  useEffect(() => {
    const canvas = host.current
    if (!canvas || flat) return
    const c = canvas.getContext('2d')
    if (!c) {
      fail(true)
      return
    }
    const parent = canvas.parentElement!
    const actors = input.current.parts.map(({ id }) => {
      const box = parent.querySelector<HTMLElement>('[data-player="' + id + '"]')!
      return {
        box,
        clock: makeMotion({ scene: 0, paused: false, fox: 0, tractor: 0 }),
        previous: pose(id, 'idle', 0, 0, true),
        from: pose(id, 'idle', 0, 0, true),
        start: -1,
        action: '',
        x: 0,
        y: 0,
        k: 0,
      }
    })
    let frame = 0,
      last = performance.now(),
      time = 0
    const accept = cadence(props.quality === 'low' || props.gentle ? 30 : 60)
    const draw = (dt: number) => {
      c.clearRect(0, 0, canvas.width, canvas.height)
      const { parts, gentle, speechWord } = input.current
      time += dt * (gentle ? 0.62 : 1)
      actors.forEach((actor, i) => {
        const part = parts[i]
        if (!part || actor.k === 0) return
        const { id, gesture, speaking } = part
        const state = actor.clock.step(
          { scene: 0, paused: false, speaking: speaking ? 'fox' : null, speechWord, fox: 0, tractor: 0 },
          dt,
        )
        const active = gesture === 'idle' && speaking ? 'talk' : gesture
        if (active !== actor.action) {
          actor.start = time
          actor.action = active
          actor.from = actor.previous
        }
        const age = time - actor.start
        const tick = active === 'talk' || active === 'breathing' ? age % 2 : Math.min(age, 2)
        const live = pose(id, active, tick, time + i * 1.45)
        if (age < 0.21) blend(actor.from, live, age / 0.21)
        actor.previous = live
        if (speaking) {
          live.mouth = state.foxMouth
          live.width = state.mouthWidth
          live.tilt += state.headTilt * 0.42
          live.chin += state.foxAccent * 3
        }
        const { k, x, y } = actor
        c.save()
        c.translate(x, y)
        c.scale(k, k)
        pen(c).oval(0, 0, id === 'tosha' ? 137 : 84, 11, '#582d4630')
        drawActor(c, id, live)
        c.restore()
      })
    }
    const size = () => {
      const bounds = canvas.getBoundingClientRect()
      const ratio = Math.min(
        devicePixelRatio,
        props.quality === 'low' ? 1 : props.quality === 'high' ? 2 : 1.6,
        2300 / Math.max(1, bounds.width),
      )
      canvas.width = Math.max(1, Math.round(bounds.width * ratio))
      canvas.height = Math.max(1, Math.round(bounds.height * ratio))
      for (const a of actors) {
        const box = a.box.getBoundingClientRect()
        a.x = (box.left - bounds.left + box.width / 2) * ratio
        a.y = (box.bottom - bounds.top - box.height * 0.045) * ratio
        a.k =
          Math.min(box.width / 329, box.height / (a.box.dataset.player === 'pryg' ? 387 : 351)) * ratio
      }
      draw(0)
    }
    const loop = (now: number) => {
      if (!input.current.paused && !document.hidden && accept(now)) {
        draw(Math.min(0.08, Math.max(0, (now - last) * 0.001)))
        last = now
      }
      frame = requestAnimationFrame(loop)
    }
    const resize = new ResizeObserver(size)
    resize.observe(canvas)
    actors.forEach(({ box }) => resize.observe(box))
    size()
    const lost = () => fail(true)
    canvas.addEventListener('contextlost', lost)
    const ready = input.current.ready
    ready?.(true)
    redraw.current = () => {
      cancelAnimationFrame(frame)
      if (!input.current.paused) {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
    }
    redraw.current()
    return () => {
      redraw.current = () => {}
      resize.disconnect()
      canvas.removeEventListener('contextlost', lost)
      cancelAnimationFrame(frame)
      ready?.(false)
    }
  }, [names, flat, props.quality, props.gentle])
  useEffect(() => redraw.current(), [props.paused])
  if (flat) return null
  return (
    <canvas
      ref={host}
      data-render="2d"
      data-actors={props.parts.length}
      data-lesson={props.lesson}
      data-quality={props.quality}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  )
}
export function portrait(id: GuideId) {
  return (
    <img
      src={guidePics[id]}
      alt=""
      style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center bottom' }}
    />
  )
}
