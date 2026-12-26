import { useEffect, useRef, useState } from 'react'
import type { Preferences } from './preferences'

export function russianVoices() {
  return (
    window.speechSynthesis?.getVoices().filter((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang)) ??
    []
  )
}

export function useNarration(text: string, paused: boolean, prefs: Preferences) {
  const [voices, list] = useState(russianVoices)
  const [speaking, mark] = useState(false)
  const [failed, fail] = useState(false)
  const active = useRef<SpeechSynthesisUtterance | null>(null)
  const selected = voices.find((v) => v.voiceURI === prefs.voice) ?? voices[0]
  function stop() {
    const phrase = active.current
    if (!phrase) return
    active.current = null
    phrase.onstart = phrase.onend = phrase.onerror = null
    window.speechSynthesis?.cancel()
    mark(false)
  }
  function play() {
    stop()
    if (!selected || !window.speechSynthesis) {
      fail(true)
      return
    }
    fail(false)
    const phrase = new SpeechSynthesisUtterance(text)
    active.current = phrase
    phrase.voice = selected
    phrase.lang = selected.lang
    phrase.rate = prefs.rate
    phrase.volume = 0.7
    phrase.onstart = () => mark(true)
    phrase.onend = () => {
      mark(false)
      active.current = null
    }
    phrase.onerror = (e) => {
      mark(false)
      active.current = null
      if (!['canceled', 'interrupted'].includes(e.error)) fail(true)
    }
    window.speechSynthesis.speak(phrase)
  }
  useEffect(() => {
    const refresh = () => list(russianVoices())
    const hide = () => {
      if (document.hidden) stop()
    }
    const synth = window.speechSynthesis
    synth?.addEventListener('voiceschanged', refresh)
    refresh()
    document.addEventListener('visibilitychange', hide)
    return () => {
      synth?.removeEventListener('voiceschanged', refresh)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  useEffect(() => {
    fail(false)
    if (!paused && prefs.narrate && selected && !document.hidden) play()
    return stop
  }, [text, paused, prefs.narrate, prefs.rate, selected?.voiceURI])
  return { speaking, voices, selected, play, stop, failed }
}

export function NarrationSettings({
  audio,
  prefs,
  change,
}: {
  audio: ReturnType<typeof useNarration>
  prefs: Preferences
  change: (p: Partial<Preferences>) => void
}) {
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={prefs.narrate}
          onChange={(e) => change({ narrate: e.target.checked })}
        />
        Озвучивать задания и подсказки
      </label>
      {audio.selected ? (
        <label>
          Голос
          <select value={audio.selected.voiceURI} onChange={(e) => change({ voice: e.target.value })}>
            {audio.voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name.replace(/ - Russian.*$/, '')}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <small>Для озвучки нужен русский голос на устройстве. Все задания доступны в тексте.</small>
      )}
    </>
  )
}
