export type Settings = {
  board: boolean
  large: boolean
  simple: boolean
  quiet: boolean
  narrate: boolean
  theme: 'normal' | 'calm' | 'contrast'
  volume: number
  rate: number
}
export type LearningProfile = { settings: Settings; child: number; version: number }
export const standard: Settings = {
  board: false,
  large: false,
  simple: false,
  quiet: false,
  narrate: false,
  theme: 'normal',
  volume: 0.7,
  rate: 0.9,
}
export function validSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const s = value as Settings
  return (
    Object.keys(s).length === Object.keys(standard).length &&
    [s.board, s.large, s.simple, s.quiet, s.narrate].every((v) => typeof v === 'boolean') &&
    ['normal', 'calm', 'contrast'].includes(s.theme) &&
    [0.65, 0.9, 1.1].includes(s.rate) &&
    typeof s.volume === 'number' &&
    s.volume >= 0.1 &&
    s.volume <= 1
  )
}
