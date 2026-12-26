import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, Square } from 'lucide-react'
import { claimVoice } from './voiceBus'
import { wave } from './personal'
import { audioWord, type SpeechWord } from '../character-system/expression'
type Props = {
  pcm: string
  rate: number
  volume: number
  paused: boolean
  onPlay: () => void
  onWord?: (value: SpeechWord | null) => void
}
export default function SceneVoice({ pcm, rate, volume, paused, onPlay, onWord }: Props) {
  const sound = useMemo(() => new Audio(wave(pcm)), [pcm])
  const [playing, set] = useState(false)
  const [failed, warn] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const publish = useRef(onWord)
  const release = useRef<(() => void) | null>(null)
  function free() {
    release.current?.()
    release.current = null
  }
  const generation = useRef(0)
  useEffect(() => {
    publish.current = onWord
  }, [onWord])
  useEffect(() => {
    let envelope: SpeechWord | undefined
    let live = true
    set(false)
    warn(false)
    const end = () => {
      if (!live) return
      free()
      generation.current++
      set(false)
      publish.current?.(null)
    }
    sound.onplaying = () => {
      if (!live || sound.paused || !publish.current) return
      if (!envelope) {
        const data = atob(pcm)
        const samples = new Float32Array(Math.floor(data.length / 2))
        for (let i = 0; i < samples.length; i++) {
          const v = data.charCodeAt(i * 2) | (data.charCodeAt(i * 2 + 1) << 8)
          samples[i] = (v >= 32768 ? v - 65536 : v) / 32768
        }
        envelope = audioWord(samples, 16000, performance.now(), sound.playbackRate)
        envelope.mediaTime = () => sound.currentTime
      }
      publish.current(envelope)
    }
    sound.onwaiting = () => publish.current?.(null)
    sound.onpause = () => {
      if (sound.paused) end()
    }
    sound.onended = end
    sound.onerror = () => {
      end()
      warn(true)
    }
    const hide = () => {
      if (document.hidden) sound.pause()
    }
    const stop = (e: Event) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) sound.pause()
    }
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('click', stop, true)
    return () => {
      live = false
      free()
      generation.current++
      publish.current?.(null)
      sound.onplaying = sound.onwaiting = sound.onerror = null
      sound.onpause = null
      sound.onended = null
      sound.pause()
      document.removeEventListener('click', stop, true)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [sound, pcm])
  useEffect(() => {
    if (paused) sound.pause()
  }, [paused, sound])
  return (
    <button
      type="button"
      ref={ref}
      disabled={paused}
      aria-pressed={playing}
      onClick={() => {
        if (playing) {
          sound.pause()
          return
        }
        onPlay()
        release.current = claimVoice(() => {
          generation.current++
          sound.pause()
          set(false)
          publish.current?.(null)
        })
        sound.volume = volume
        sound.playbackRate = rate / 0.9
        sound.currentTime = 0
        warn(false)
        set(true)
        const serial = ++generation.current
        void sound.play().catch((error) => {
          if (generation.current !== serial) return
          free()
          publish.current?.(null)
          set(false)
          if (error?.name !== 'AbortError') warn(true)
        })
      }}
    >
      {playing ? <Square /> : <Volume2 />}
      {failed ? 'Повторить запись' : playing ? 'Остановить запись' : 'Голос педагога'}
    </button>
  )
}
