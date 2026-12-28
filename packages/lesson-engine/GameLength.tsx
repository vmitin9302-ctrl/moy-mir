export type Steps = 3 | 8
export type LengthChoice = { length: Steps; setLength: (length: Steps) => void }
export default function GameLength({ length, setLength }: LengthChoice) {
  return (
    <select
      aria-label="Длина игры"
      className="sg-length"
      value={length}
      onChange={(e) => setLength(e.target.value === '3' ? 3 : 8)}
    >
      <option value="3">3 шага</option>
      <option value="8">8 шагов</option>
    </select>
  )
}
