export type Steps = 1 | 2 | 3 | 4 | 8
export type LengthChoice = { length: Steps; setLength: (length: Steps) => void }
export default function GameLength({ length, setLength }: LengthChoice) {
  return (
    <select
      aria-label="Длина игры"
      className="sg-length"
      value={length}
      onChange={(e) => setLength(Number(e.target.value) as Steps)}
    >
      <option value="1">Мультик</option>
      <option value="2">Помоги героям</option>
      <option value="3">3 шага</option>
      <option value="4">История</option>
      <option value="8">8 шагов</option>
    </select>
  )
}
