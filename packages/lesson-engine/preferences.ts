export type Preferences = {
  narrate: boolean
  voice: string
  quiet: boolean
  large: boolean
  simple: boolean
  rate: number
}

function defaults(): Preferences {
  return { narrate: false, voice: '', quiet: false, large: false, simple: false, rate: 0.9 }
}

// Profiles live independently of the lesson version and assignment identifier.
export function preferencesStorageKey(home: boolean, profile: string) {
  return ['mm', 'preferences', 'v1', home ? 'home' : 'school', profile].join(':')
}

export function loadPreferences(key: string): Preferences {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return defaults()
    const saved = JSON.parse(raw)
    return {
      narrate: saved.narrate === true,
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
    return true
  } catch {
    return false
  }
}
