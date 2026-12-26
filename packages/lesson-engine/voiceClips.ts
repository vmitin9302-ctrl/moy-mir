import { claimVoice } from './voiceBus'
import { timedWord, type SpeechWord } from '../character-system/expression'

type Events = {
  onFrame?: (word: SpeechWord | null) => void
  onFinish?: () => void
  fallback: () => void
}

// Cache only bundled public clips. Never persist recordings or instructions typed by users.
const packs = new Map<string, Blob>()
async function pack(url: string, signal: AbortSignal) {
  const hit = packs.get(url)
  if (hit) return hit
  const response = await fetch(url, { signal, credentials: 'omit' })
  if (!response.ok) throw Error('Не удалось загрузить звук')
  const blob = await response.blob()
  if (signal.aborted) throw signal.reason
  if (packs.size >= 3) packs.delete(packs.keys().next().value!)
  packs.set(url, blob)
  return blob
}

export function playPrepared(line: string, rate: number, volume: number, events: Events) {
  const controller = new AbortController()
  const { signal } = controller
  let current: HTMLAudioElement | undefined
  let source: string | undefined
  const release = claimVoice(stop)
  function detach() {
    if (current) {
      current.onplaying = current.onwaiting = current.onended = current.onerror = null
      current.onpause = null
      current.pause()
      current.removeAttribute('src')
      current.load()
      current = undefined
    }
    if (source) URL.revokeObjectURL(source)
    source = undefined
    events.onFrame?.(null)
  }
  function stop() {
    if (signal.aborted) return
    controller.abort()
    release()
    detach()
    document.removeEventListener('visibilitychange', hide)
    events.onFinish?.()
  }
  function hide() {
    if (document.hidden) stop()
  }
  function fallback() {
    if (signal.aborted) return
    stop()
    events.fallback()
  }
  document.addEventListener('visibilitychange', hide)
  void import('./voiceLibrary')
    .then(async ({ clipsFor, clipFile, decodeMarks }) => {
      if (signal.aborted) return
      const list = clipsFor(line)
      if (!list) return fallback()
      const advance = async (index: number): Promise<void> => {
        if (signal.aborted) return
        if (index === list.length) return stop()
        const entry = list[index]
        const [, offset, size, alignment] = entry
        const pending = window.setTimeout(fallback, 8000)
        let blob: Blob
        try {
          blob = await pack(clipFile(entry), signal)
        } finally {
          window.clearTimeout(pending)
        }
        if (signal.aborted) return
        if (blob.size < offset + size) return fallback()
        const audio = new Audio()
        const marks = decodeMarks(alignment)
        const word = timedWord(marks, performance.now())
        word.mediaTime = () => audio.currentTime
        current = audio
        source = URL.createObjectURL(blob.slice(offset, offset + size, 'audio/mpeg'))
        audio.src = source
        audio.playbackRate = rate / 0.9
        audio.volume = volume
        audio.onplaying = () => {
          if (!signal.aborted) events.onFrame?.(word)
        }
        audio.onwaiting = () => events.onFrame?.(null)
        audio.onended = () => {
          detach()
          void advance(index + 1).catch(fallback)
        }
        audio.onpause = () => {
          if (!audio.ended) stop()
        }
        audio.onerror = fallback
        await audio.play()
      }
      await advance(0)
    })
    .catch(fallback)
  return stop
}

export function playCard(
  line: string,
  rate: number,
  volume: number,
  fallback: () => void,
): (() => void) | null {
  return playPrepared(line, rate, volume, { fallback })
}
