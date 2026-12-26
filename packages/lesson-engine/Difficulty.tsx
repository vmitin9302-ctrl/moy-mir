import { useState } from 'react'
import type { Level } from './pilot'

export function useDifficulty(profile: string) {
  const key = profile + ':difficulty'
  const [level, set] = useState<Level>(() => {
    try {
      const value = localStorage.getItem(key)
      if (value === 'guided' || value === 'challenge') return value
    } catch {}
    return 'normal'
  })
  return {
    level,
    change: (value: Level) => {
      set(value)
      try {
        localStorage.setItem(key, value)
      } catch {}
    },
  }
}
export default function Difficulty({ level, change }: { level: Level; change: (l: Level) => void }) {
  return (
    <label>
      Сложность
      <select value={level} onChange={(e) => change(e.target.value as Level)}>
        <option value="guided">С опорой на образец</option>
        <option value="normal">Обычная</option>
        <option value="challenge">Самостоятельно</option>
      </select>
    </label>
  )
}
