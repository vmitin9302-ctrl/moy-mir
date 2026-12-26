// A local Android TTS adapter. No JavaScript interface and no access to the school page.
if (location.hostname === 'appassets.androidplatform.net') {
  const service = new EventTarget()
  let voices: SpeechSynthesisVoice[] = []
  let port: MessagePort | undefined
  let current: SpeechSynthesisUtterance | undefined
  let serial = 0
  function cancel() {
    const phrase = current
    current = undefined
    port?.postMessage('cancel')
    phrase?.onerror?.call(phrase, { error: 'canceled' } as SpeechSynthesisErrorEvent)
  }
  function speak(phrase: SpeechSynthesisUtterance) {
    cancel()
    current = phrase
    port?.postMessage(
      JSON.stringify({
        id: String(++serial),
        text: phrase.text,
        rate: phrase.rate,
        volume: phrase.volume,
        voice: phrase.voice?.voiceURI ?? voices[0]?.voiceURI,
      }),
    )
  }
  if (!window.SpeechSynthesisUtterance)
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    })
  Object.defineProperty(window, 'speechSynthesis', {
    value: Object.assign(service, { getVoices: () => voices, cancel, speak }),
  })
  window.addEventListener('message', (e) => {
    if (e.data !== 'mm-local-voice' || !e.ports[0] || (e.source && e.source !== window)) return
    port?.close()
    port = e.ports[0]
    port.onmessage = ({ data }) => {
      if (typeof data !== 'string') return
      if (data.startsWith('[')) {
        const names = JSON.parse(data) as string[]
        voices = names.map((name, i) => ({
          voiceURI: name,
          name,
          lang: 'ru-RU',
          localService: true,
          default: i === 0,
        }))
        service.dispatchEvent(new Event('voiceschanged'))
        return
      }
      const [kind, id, start] = data.split(' '),
        phrase = current
      if (Number(id) !== serial || !phrase) return
      const event = { charIndex: Number(start), name: 'word' } as SpeechSynthesisEvent
      if (kind === 'word') phrase.onboundary?.call(phrase, event)
      if (kind === 'start') phrase.onstart?.call(phrase, event)
      if (kind === 'end' || kind === 'error') {
        current = undefined
        if (kind === 'end') phrase.onend?.call(phrase, event)
        else phrase.onerror?.call(phrase, { error: 'synthesis-failed' } as SpeechSynthesisErrorEvent)
      }
    }
  })
}
export {}
