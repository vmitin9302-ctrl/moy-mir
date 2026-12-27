import { useEffect, useRef, useState } from 'react'
import { claimVoice } from './voiceBus'
import { playCard } from './voiceClips'
import { wave } from './personal'

type SpeechOptions = { rate?: number; volume?: number; voice?: string }

// Each attempt owns only its own stop callback. A late failure after a switch
// must not speak over the next card or claim the next pupil's output.
export function useCardVoice({ rate = 0.9, volume = 0.7, voice }: SpeechOptions) {
  const cancel = useRef<(() => void) | undefined>(undefined)
  const [silent, fallback] = useState(false)

  function stop() {
    const release = cancel.current
    cancel.current = undefined
    release?.()
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', stop)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', stop)
    }
  }, [])

  function say(message: string, prepared: boolean | 'composition', recording?: string | null) {
    stop()
    fallback(false)
    if (!message || !volume) return

    function synthetic() {
      const synth = window.speechSynthesis
      const list = synth?.getVoices().filter((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang))
      const local = list?.find((v) => v.voiceURI === voice) ?? list?.[0]
      if (!local) return fallback(true)
      const line = new SpeechSynthesisUtterance(message)
      line.voice = local
      line.lang = local.lang
      line.rate = rate
      line.volume = volume
      const release = claimVoice(interrupt)
      function finish() {
        line.onend = line.onerror = null
        if (cancel.current === interrupt) cancel.current = undefined
        release()
      }
      function interrupt() {
        finish()
        synth.cancel()
      }
      cancel.current = interrupt
      line.onend = finish
      line.onerror = () => {
        finish()
        fallback(true)
      }
      synth.cancel()
      synth.speak(line)
    }

    function useLocal() {
      try {
        synthetic()
      } catch {
        stop()
        fallback(true)
      }
    }

    function personal(pcm: string) {
      const player = new Audio(wave(pcm))
      player.volume = volume
      const release = claimVoice(finish)
      function finish() {
        if (cancel.current !== finish) return
        cancel.current = undefined
        player.onended = player.onerror = null
        player.pause()
        player.removeAttribute('src')
        player.load()
        release()
      }
      const failed = () => {
        if (cancel.current !== finish) return
        finish()
        useLocal()
      }
      cancel.current = finish
      player.onended = finish
      player.onerror = failed
      void player.play().catch(failed)
    }

    try {
      if (recording) return personal(recording)
      const local = window.speechSynthesis
        ?.getVoices()
        .some((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang))
      // Keep the child's local voice while building a phrase. The offline library
      // also covers every combination when no Russian voice is installed.
      if (prepared && ((!voice && prepared !== 'composition') || voice === 'mm:studio' || !local)) {
        const interrupt = playCard(message, rate, volume, useLocal)
        if (interrupt) {
          cancel.current = interrupt
          return
        }
      }
      useLocal()
    } catch {
      stop()
      useLocal()
    }
  }
  return { say, stop, silent }
}
