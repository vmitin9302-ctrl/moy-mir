import { qualityModes, visuals, type GraphicsSettings } from '../contracts/learning'
export function qualityLevel(p: GraphicsSettings): Exclude<GraphicsSettings['quality'], 'auto'> {
  if (p.flat || p.quality === 'minimal') return 'minimal'
  if (p.quality !== 'auto') return p.quality
  const hw = globalThis.navigator as Navigator & { deviceMemory?: number }
  if (!globalThis.WebGL2RenderingContext || !hw) return 'minimal'
  const memory = hw.deviceMemory ?? 6,
    cores = hw.hardwareConcurrency || 4
  if (memory <= 2 || cores < 4) return 'low'
  return cores >= 8 && memory >= 8 && !matchMedia('(pointer:coarse)').matches ? 'high' : 'medium'
}
export type Preferences = GraphicsSettings & {
  boardLeft: boolean
  board: boolean
  theme: 'normal' | 'calm' | 'contrast'
  narrate: boolean
  voice: string
  volume: number
  secondVoice: string
  quiet: boolean
  large: boolean
  simple: boolean
  rate: number
}

function defaults(): Preferences {
  return {
    ...visuals,
    boardLeft: false,
    board: false,
    theme: 'normal',
    narrate: false,
    voice: '',
    volume: 0.7,
    secondVoice: '',
    quiet: false,
    large: false,
    simple: false,
    rate: 0.9,
  }
}

// Profiles live independently of the lesson version and assignment identifier.
export function preferencesStorageKey(home: boolean, profile: string) {
  return ['mm', 'preferences', 'v1', home ? 'home' : 'school', profile].join(':')
}

const volatile = new Map<string, Preferences>()
export function loadPreferences(key: string): Preferences {
  try {
    if (volatile.has(key)) return volatile.get(key)!
    const raw = localStorage.getItem(key)
    if (!raw) return defaults()
    const saved = JSON.parse(raw)
    return {
      quality: qualityModes.includes(saved.quality) ? saved.quality : 'auto',
      flat: saved.flat === true,
      still: saved.still === true,
      gentle: saved.gentle === true,
      effects: saved.effects !== false,
      magnify: saved.magnify === true,
      boardLeft: saved.boardLeft === true,
      board: saved.board === true,
      theme: ['calm', 'contrast'].includes(saved.theme) ? saved.theme : 'normal',
      narrate: saved.narrate === true,
      volume:
        typeof saved.volume === 'number' && saved.volume >= 0.1 && saved.volume <= 1
          ? saved.volume
          : 0.7,
      secondVoice: typeof saved.secondVoice === 'string' ? saved.secondVoice : '',
      voice: typeof saved.voice === 'string' ? saved.voice : '',
      quiet: saved.quiet === true,
      large: saved.large === true,
      simple: saved.simple === true,
      rate: [0.65, 0.9, 1.1].includes(saved.rate) ? saved.rate : 0.9,
    }
  } catch {
    return defaults()
  }
}

export function savePreferences(key: string, preferences: Preferences): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(preferences))
    volatile.delete(key)
    return true
  } catch {
    volatile.set(key, preferences)
    return false
  }
}
