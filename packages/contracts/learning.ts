export const qualityModes = ['auto', 'minimal', 'low', 'medium', 'high'] as const
export type GraphicsSettings = {
  quality: (typeof qualityModes)[number]
  effects: boolean
  still: boolean
  gentle: boolean
  flat: boolean
  magnify: boolean
}
export const visuals: GraphicsSettings = {
  quality: 'auto',
  effects: true,
  still: false,
  gentle: false,
  flat: false,
  magnify: false,
}
export type Settings = GraphicsSettings & {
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
  ...visuals,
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
    Object.keys(standard).every((k) => Object.hasOwn(s, k)) &&
    qualityModes.includes(s.quality) &&
    [s.still, s.flat, s.effects, s.gentle, s.magnify].every((v) => typeof v === 'boolean') &&
    [s.board, s.large, s.simple, s.quiet, s.narrate].every((v) => typeof v === 'boolean') &&
    ['normal', 'calm', 'contrast'].includes(s.theme) &&
    [0.65, 0.9, 1.1].includes(s.rate) &&
    typeof s.volume === 'number' &&
    s.volume >= 0.1 &&
    s.volume <= 1
  )
}
