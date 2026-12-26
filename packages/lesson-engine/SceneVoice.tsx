import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, Square } from 'lucide-react'
import { wave } from './personal'
type Props = { pcm: string; rate: number; volume: number; paused: boolean; onPlay: () => void }
export default function SceneVoice({ pcm, rate, volume, paused, onPlay }: Props) {
  const sound = useMemo(() => new Audio(wave(pcm)), [pcm])
  const [playing, set] = useState(false)
  const [failed, warn] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    sound.onpause = () => set(false)
    sound.onended = () => set(false)
    const hide = () => {
      if (document.hidden) sound.pause()
    }
    const stop = (e: Event) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) sound.pause()
    }
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('click', stop, true)
    return () => {
      sound.onpause = null
      sound.onended = null
      sound.pause()
      document.removeEventListener('click', stop, true)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [sound])
  useEffect(() => {
    if (paused) sound.pause()
  }, [paused, sound])
  return (
    <button
      type="button"
      ref={ref}
      aria-pressed={playing}
      onClick={() => {
        if (playing) {
          sound.pause()
          return
        }
        onPlay()
        sound.volume = volume
        sound.playbackRate = rate / 0.9
        sound.currentTime = 0
        warn(false)
        set(true)
        void sound.play().catch(() => {
          set(false)
          warn(true)
        })
      }}
    >
      {playing ? <Square /> : <Volume2 />}
      {failed ? 'Повторить запись' : playing ? 'Остановить запись' : 'Голос педагога'}
    </button>
  )
}
