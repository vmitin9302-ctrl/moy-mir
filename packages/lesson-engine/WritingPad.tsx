import { useLayoutEffect, useRef } from 'react'
import WritingStory from './WritingStory'
import type { Model } from '../../content/lessons/airWriting'

export function Sample({ model }: { model: Model }) {
  return (
    <svg viewBox="20 -5 280 245" aria-hidden="true" className="aw-example">
      {model.strokes.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

// The tip of either tool is its local origin. It stays visible right up to the edge of the line.
function Pencil() {
  return (
    <g transform="rotate(31)" stroke="#70452e" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M-10 -18V-62H10V-18L0 0Z" fill="#ffbe3c" />
      <path d="M-5 -18V-61H2V-18Z" stroke="none" fill="#ffe67c" />
      <path d="M6 -18V-61H9V-18Z" stroke="none" fill="#f2943d" />
      <path d="M-10 -18L-5 -21L0 -18L5 -21L10 -18L0 0Z" fill="#ffe3be" />
      <path d="M-4 -7H4L0 0Z" fill="#126771" stroke="#104c5c" />
      <rect x="-10" y="-74" width="20" height="18" rx="7" fill="#ff8872" />
      <path d="M-6 -67Q-5 -71 1 -70" fill="none" stroke="#ffd9cc" strokeWidth="3" />
      <rect x="-11" y="-61" width="22" height="9" rx="2" fill="#8adbd0" />
      <path d="M-8 -58H4" stroke="white" />
      <g fill="#493545" stroke="none">
        <ellipse cx="-4.5" cy="-41" rx="1.6" ry="2.4" />
        <ellipse cx="4.5" cy="-41" rx="1.6" ry="2.4" />
        <path d="M-3 -36Q0 -32 3 -36" stroke="#493545" strokeLinecap="round" fill="none" />
        <path d="M-8 -37h2m12 0h2" stroke="#f57854" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </g>
  )
}

function Finger() {
  return (
    <g
      transform="rotate(-19)"
      stroke="#844d3e"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        d="M-4 62C-8 53 -18 45 -23 37C-28 28 -20 23 -14 29L-6 36V7C-6 -2 6 -2 6 7V23C8 17 17 18 18 25C22 20 29 23 30 29C36 24 43 30 41 39L36 62Z"
        fill="#ffc799"
      />
      <path d="M-3 59Q25 57 31 47L39 34L35 62H-1Z" fill="#f5aa7f" stroke="none" />
      <path d="M6 23V32M18 25V33M30 29V36M-6 36Q3 40 3 46" fill="none" />
      <rect
        x="-3"
        y="5"
        width="6"
        height="8"
        rx="3"
        fill="#ffe4cd"
        strokeWidth="1"
        stroke="#ed9d7b"
      />
      <rect x="-7" y="57" width="46" height="16" rx="5" fill="#48b6b3" stroke="#255b63" />
      <path d="M-1 61H32" stroke="#a6efdb" strokeWidth="3" />
      <circle cx="30" cy="66" r="2.6" fill="#ffe177" stroke="#38605d" />
    </g>
  )
}

type PadProps = {
  model: Model
  phase: number
  paused: boolean
  manual: boolean
  reveal: boolean
  stroke: number
  onEnd: () => void
}

export default function WritingPad({
  model,
  phase,
  paused,
  manual,
  stroke,
  reveal,
  onEnd,
}: PadProps) {
  const ink = useRef<SVGGElement>(null)
  const tool = useRef<SVGGElement>(null)
  const arrow = useRef<SVGGElement>(null)
  const start = useRef<SVGCircleElement>(null)
  const elapsed = useRef(0)
  const paper = phase === 2
  useLayoutEffect(() => {
    const paths = Array.from(ink.current!.querySelectorAll('path'))
    const lengths = paths.map((p) => p.getTotalLength())
    function point(index: number, distance: number) {
      const p = paths[index].getPointAtLength(distance)
      return 'translate(' + p.x + ' ' + p.y + ')'
    }
    const anchor = paper ? 0 : stroke
    const path = paths[anchor]
    const d = Math.min(32, lengths[anchor] / 2)
    const a = path.getPointAtLength(d - 2)
    const b = path.getPointAtLength(d + 2)
    const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    start.current!.setAttribute('transform', point(anchor, 0))
    arrow.current!.setAttribute('transform', point(anchor, d) + ' rotate(' + angle + ')')
    arrow.current!.style.display = lengths[anchor] < 10 ? 'none' : ''
    if (manual || paper) {
      start.current!.style.opacity = '1'
      paths.forEach((p, i) => {
        p.style.visibility = paper || i <= stroke ? 'visible' : 'hidden'
        p.style.strokeDasharray = 'none'
      })
      return
    }
    const durations = lengths.map((len) => Math.max(450, 350 + len * (phase === 0 ? 9 : 15)))
    const cursor = tool.current!
    const marker = start.current!
    let ticket = 0
    let last = performance.now()
    function paint(now: number) {
      if (!paused) elapsed.current += Math.max(0, Math.min(80, now - last))
      last = now
      let time = elapsed.current
      let active = false
      paths.forEach((p, i) => {
        const length = lengths[i]
        const duration = durations[i]
        const delay = phase === 1 && i === 0 ? 1350 : 520
        const span = delay + duration + 280
        const progress = Math.min(1, Math.max(0, (time - delay) / duration))
        p.style.strokeDasharray = String(length + 1)
        p.style.strokeDashoffset = String((length + 1) * (1 - progress))
        p.style.visibility = progress ? 'visible' : 'hidden'
        if (time >= 0 && time < span) {
          active = true
          marker.setAttribute('transform', point(i, 0))
          marker.style.opacity = progress > 0.18 ? '0' : '1'
          cursor.setAttribute('transform', point(i, length * progress))
          cursor.style.opacity = String(Math.min(1, time / 120, (span - time) / 200))
        }
        time -= span
      })
      if (!active) {
        cursor.style.opacity = '0'
        marker.style.opacity = '0'
        onEnd()
      } else if (!paused) ticket = requestAnimationFrame(paint)
    }
    paint(last)
    return () => cancelAnimationFrame(ticket)
  }, [model, manual, paper, phase, paused, stroke, onEnd])

  return (
    <svg
      className="aw-pad"
      viewBox="-42 -49 404 337"
      role="img"
      aria-label={'Образец. ' + model.name}
    >
      <path d="M-200 48H520M-200 194H520" stroke="var(--rule)" strokeWidth="1.6" />
      <path d="M-200 121H520" stroke="var(--rule)" strokeDasharray="6 7" strokeWidth="1" />
      {reveal && !paper && (
        <g className="aw-story">
          <WritingStory model={model} />
        </g>
      )}
      <g className="aw-guide">
        {model.strokes.map((d, i) => (
          <path d={d} key={i} />
        ))}
      </g>
      <g ref={ink} className="aw-ink">
        {model.strokes.map((d, i) => (
          <path d={d} key={i} />
        ))}
      </g>
      <circle ref={start} r="9" fill="#ffb52a" stroke="#704520" strokeWidth="1.8" />
      <g ref={arrow} visibility={paper || manual ? 'visible' : 'hidden'}>
        <path
          d="M-7 -8L3 0L-7 8"
          fill="none"
          stroke="white"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M-7 -8L3 0L-7 8"
          fill="none"
          stroke="#12364c"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      {!paper && !manual && (
        <g ref={tool}>
          <circle r="11" fill="#ffcc4b" opacity=".4" />
          <circle r="5" fill="#ffb32b" stroke="white" strokeWidth="2" />
          {phase === 0 ? <Pencil /> : <Finger />}
        </g>
      )}
    </svg>
  )
}
