import { Presentation } from 'lucide-react'
import { useEffect, useRef } from 'react'

type Props = {
  enabled: boolean
  change: (board: boolean) => void
  left: boolean
  changeLeft: (left: boolean) => void
}

// Some panels send a second tap after the finger or pen has already lifted.
// Suppress only nearby repeats on the same control, never the next answer.
export function boardTouchFilter() {
  let last: { target: EventTarget; time: number; x: number; y: number } | undefined
  return (
    target: EventTarget,
    event: Pick<PointerEvent, 'pointerType' | 'timeStamp' | 'clientX' | 'clientY'>,
  ) => {
    const { pointerType, timeStamp: time, clientX: x, clientY: y } = event
    if (pointerType !== 'touch' && pointerType !== 'pen') {
      last = undefined
      return false
    }
    if (
      last?.target === target &&
      time >= last.time &&
      time - last.time < 300 &&
      Math.hypot(x - last.x, y - last.y) <= 36
    )
      return true
    last = { target, time, x, y }
    return false
  }
}

export default function Board({ enabled, change, left, changeLeft }: Props) {
  const option = useRef<HTMLLabelElement>(null)
  useEffect(() => {
    const lesson = option.current?.closest<HTMLElement>('.mm-lesson')
    if (!enabled || !lesson) return
    const repeated = boardTouchFilter()
    function guard(e: MouseEvent) {
      if (!(e.target instanceof Element)) return
      const button = e.target.closest('button')
      if (!button || button.closest('dialog')) return
      if (!button.matches('.mm-paper button, .pi-card button, .mm-bottom .mm-primary, .farm-hit')) return
      if (repeated(button, e as PointerEvent)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    lesson.addEventListener('click', guard, true)
    return () => lesson.removeEventListener('click', guard, true)
  }, [enabled])
  return (
    <>
      <label className="mm-board-option" ref={option}>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => change(event.currentTarget.checked)}
          aria-label="Режим доски"
        />
        <Presentation aria-hidden="true" />
        <span>
          Режим доски<small>Крупные кнопки внизу экрана</small>
        </span>
      </label>
      {enabled && (
        <label className="mm-board-side">
          <input
            type="checkbox"
            checked={left}
            onChange={(event) => changeLeft(event.currentTarget.checked)}
          />
          <span>Кнопка «Дальше» слева</span>
        </label>
      )}
    </>
  )
}
