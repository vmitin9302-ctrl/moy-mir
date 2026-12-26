import { qualityModes, type GraphicsSettings } from '../contracts/learning'
import './graphics.css'
const names = {
  auto: 'Автоматически',
  minimal: 'Минимальное · рисунки',
  low: 'Низкое · простая сцена',
  medium: 'Среднее · 3D',
  high: 'Высокое · 3D и мягкий свет',
}
const flags = [
  ['flat', 'Плоские задания'],
  ['magnify', 'Увеличить картинки'],
  ['still', 'Неподвижная камера'],
  ['gentle', 'Меньше движения'],
  ['effects', 'Фоновые эффекты'],
] as const
export default function Graphics({
  prefs,
  change,
}: {
  prefs: GraphicsSettings
  change: (patch: Partial<GraphicsSettings>) => void
}) {
  return (
    <details className="mm-graphics">
      <summary>Графика и движение</summary>
      <label>
        Качество графики
        <select
          value={prefs.quality}
          onChange={(e) => change({ quality: e.target.value as GraphicsSettings['quality'] })}
        >
          {qualityModes.map((k) => (
            <option key={k} value={k}>
              {names[k]}
            </option>
          ))}
        </select>
      </label>
      {flags.map(([key, title]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={prefs[key]}
            onChange={(e) => change({ [key]: e.target.checked })}
          />
          {title}
        </label>
      ))}
    </details>
  )
}
