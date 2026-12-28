import { qualityModes, type GraphicsSettings } from '../contracts/learning'
import './graphics.css'
const names = {
  auto: 'Автоматически',
  minimal: 'Статичные рисунки',
  low: 'Экономное · 2D',
  medium: 'Обычное · 2D',
  high: 'Чёткие рисунки · 2D',
}
const flags = [
  ['flat', 'Упрощённое оформление'],
  ['magnify', 'Увеличить картинки'],
  ['still', 'Без фонового движения'],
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
