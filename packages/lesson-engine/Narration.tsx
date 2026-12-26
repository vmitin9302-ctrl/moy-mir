import { useEffect, useRef, useState } from 'react'
import type { Preferences } from './preferences'
import { spokenLine } from './spoken'
import { narrationClock, type SpeechWord } from '../character-system/expression'

export function russianVoices() {
  return (
    window.speechSynthesis?.getVoices().filter((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang)) ??
    []
  )
}

export function useNarration(
  text: string,
  paused: boolean,
  prefs: Preferences,
  hero?: 'fox' | 'tractor',
) {
  const [voices, list] = useState(russianVoices)
  const [clockFor] = useState(narrationClock)
  const [speaking, mark] = useState(false)
  const [failed, fail] = useState(false)
  const active = useRef<SpeechSynthesisUtterance | null>(null)
  const [word, setWord] = useState<SpeechWord | null>(null)
  const main = voices.find((v) => v.voiceURI === prefs.voice) ?? voices[0]
  const second =
    voices.find((v) => v.voiceURI === prefs.secondVoice) ?? voices.find((v) => v !== main) ?? main
  const selected = hero === 'tractor' ? second : main
  function stop() {
    const phrase = active.current
    if (!phrase) return
    active.current = null
    setWord(null)
    phrase.onboundary = null
    phrase.onstart = phrase.onend = phrase.onerror = null
    window.speechSynthesis?.cancel()
    mark(false)
  }
  function play() {
    speak(text, selected)
  }
  function speak(line: string, voice: SpeechSynthesisVoice | undefined) {
    stop()
    if (!voice || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      fail(true)
      return
    }
    fail(false)
    const phrase = new SpeechSynthesisUtterance(spokenLine(line))
    active.current = phrase
    phrase.voice = voice
    phrase.lang = voice.lang
    phrase.rate = prefs.rate
    phrase.volume = prefs.volume
    const clock = clockFor(phrase.text, phrase.rate, voice.voiceURI)
    function anchor(index: number, provisional = false) {
      if (active.current !== phrase) return
      const word = clock(index, performance.now(), provisional)
      if (word) setWord(word)
      mark(true)
    }
    phrase.onboundary = (e) => {
      if (e.name === 'word' || !e.name) anchor(e.charIndex)
    }
    phrase.onstart = () => anchor(0, true)
    phrase.onend = () => {
      if (active.current !== phrase) return
      setWord(null)
      mark(false)
      active.current = null
    }
    phrase.onerror = (e) => {
      if (active.current !== phrase) return
      setWord(null)
      mark(false)
      active.current = null
      if (!['canceled', 'interrupted'].includes(e.error)) fail(true)
    }
    try {
      window.speechSynthesis.speak(phrase)
    } catch {
      stop()
      fail(true)
    }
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
  }, [text, paused, prefs.narrate, prefs.rate, prefs.volume, selected?.voiceURI, second?.voiceURI])
  return {
    speaking,
    word,
    voices,
    selected: main,
    second,
    play,
    stop,
    failed,
    preview: (tractor: boolean) =>
      speak(
        tractor ? 'Привет! Я Тоша. Давай собирать урожай!' : 'Привет! Давай начнём занятие.',
        tractor ? second : main,
      ),
  }
}

export function NarrationSettings({
  audio,
  prefs,
  change,
  farm,
}: {
  farm?: boolean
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
      {audio.selected && (
        <>
          {farm && (
            <label>
              Голос Тоши
              <select
                value={audio.second?.voiceURI}
                onChange={(e) => change({ secondVoice: e.target.value })}
              >
                {audio.voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name.replace(/ - Russian.*$/, '')}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Громкость
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={prefs.volume}
              onChange={(e) => change({ volume: Number(e.target.value) })}
            />
            {Math.round(prefs.volume * 100)}%
          </label>
          {audio.speaking ? (
            <button onClick={audio.stop}>Остановить пример</button>
          ) : (
            <div className="voice-samples">
              <button onClick={() => audio.preview(false)}>
                {farm ? 'Послушать Лучика' : 'Послушать голос'}
              </button>
              {farm && <button onClick={() => audio.preview(true)}>Послушать Тошу</button>}
            </div>
          )}
          {audio.failed && <small>Голос не отвечает. Выберите другой.</small>}
        </>
      )}
    </>
  )
}
