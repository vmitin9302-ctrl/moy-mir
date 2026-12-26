import { Presentation } from 'lucide-react'

export default function Board({
  enabled,
  change,
}: {
  enabled: boolean
  change: (board: boolean) => void
}) {
  return (
    <label className="mm-board-option">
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
  )
}
