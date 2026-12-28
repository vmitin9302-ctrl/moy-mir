import { useEffect, useRef, useState } from 'react'
import type { Preferences } from './preferences'
import { playPrepared } from './voiceClips'
import { claimVoice } from './voiceBus'
import { spokenLine } from './spoken'
import { narrationClock, type SpeechWord } from '../character-system/expression'

export function russianVoices() {
  return (
    window.speechSynthesis
      ?.getVoices()
      .filter((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang)) ?? []
  )
}

export function useNarration(
  text: string,
  paused: boolean,
  prefs: Preferences,
  hero?: 'fox' | 'tractor',
  turn = 0,
) {
  const [voices, list] = useState(russianVoices)
  const [clockFor] = useState(narrationClock)
  const [speaking, mark] = useState(false)
  const [failed, fail] = useState(false)
  const active = useRef<(() => void) | null>(null)
  const [word, setWord] = useState<SpeechWord | null>(null)
  const main = voices.find((v) => v.voiceURI === prefs.voice) ?? voices[0]
  const second =
    voices.find((v) => v.voiceURI === prefs.secondVoice) ?? voices.find((v) => v !== main) ?? main
  const alternate = hero === 'tractor'
  const system = alternate ? second : main
  const chosen = alternate ? prefs.secondVoice : prefs.voice
  const selected = chosen ? system?.voiceURI : ''
  function stop() {
    active.current?.()
  }
  function play() {
    speak(text, alternate)
  }
  function speak(line: string, tractor: boolean) {
    stop()
    fail(false)
    const preferSystem = tractor ? prefs.secondVoice : prefs.voice
    const local = () => synthesize(line, tractor ? second : main)
    if (preferSystem && (tractor ? second : main)) local()
    else {
      active.current = playPrepared(line, prefs.rate, prefs.volume, {
        onFrame(word) {
          setWord(word)
          mark(!!word)
        },
        onFinish() {
          active.current = null
          mark(false)
        },
        fallback: local,
      })
    }
  }
  function synthesize(line: string, voice: SpeechSynthesisVoice | undefined) {
    if (!voice || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      fail(true)
      return
    }
    const phrase = new SpeechSynthesisUtterance(spokenLine(line))
    const release = claimVoice(cancel)
    function finish() {
      if (active.current !== cancel) return
      active.current = null
      release()
      setWord(null)
      phrase.onboundary = null
      phrase.onstart = phrase.onend = phrase.onerror = null
      mark(false)
    }
    function cancel() {
      if (active.current !== cancel) return
      finish()
      window.speechSynthesis?.cancel()
    }
    active.current = cancel
    phrase.voice = voice
    phrase.lang = voice.lang
    phrase.rate = prefs.rate
    phrase.volume = prefs.volume
    const clock = clockFor(phrase.text, phrase.rate, voice.voiceURI)
    function anchor(index: number, provisional = false) {
      if (active.current !== cancel) return
      const word = clock(index, performance.now(), provisional)
      if (word) setWord(word)
      mark(true)
    }
    phrase.onboundary = (e) => {
      if (e.name === 'word' || !e.name) anchor(e.charIndex)
    }
    phrase.onstart = () => anchor(0, true)
    phrase.onend = () => {
      if (active.current !== cancel) return
      finish()
    }
    phrase.onerror = (e) => {
      if (active.current !== cancel) return
      finish()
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
    if (!paused && prefs.narrate && !document.hidden) play()
    return stop
  }, [text, paused, prefs.narrate, prefs.rate, prefs.volume, alternate, selected, chosen, turn])
  return {
    speaking,
    word,
    voices,
    selected: (prefs.voice ? main : null) ?? { voiceURI: '' },
    second: (prefs.secondVoice ? second : null) ?? { voiceURI: '' },
    play,
    stop,
    failed,
    replay: (line: string) => speak(line, alternate),
    preview: (tractor: boolean) =>
      speak(
        tractor ? 'Привет! Я Тоша. Давай собирать урожай!' : 'Привет! Давай начнём занятие.',
        tractor,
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

      <label>
        Голос
        <select
          value={audio.selected?.voiceURI ?? ''}
          onChange={(e) => change({ voice: e.target.value })}
        >
          <option value="">Встроенная озвучка</option>
          {audio.voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name.replace(/ - Russian.*$/, '')}
            </option>
          ))}
        </select>
      </label>

      {!audio.voices.length && (
        <small>Для своих текстов установите русский голос на устройстве.</small>
      )}
      <>
        {farm && (
          <label>
            Голос Тоши
            <select
              value={audio.second?.voiceURI ?? ''}
              onChange={(e) => change({ secondVoice: e.target.value })}
            >
              <option value="">Встроенная озвучка</option>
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
    </>
  )
}
