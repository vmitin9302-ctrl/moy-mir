import { useEffect, useRef, useState } from 'react'
import {
  Bed,
  Check,
  CircleHelp,
  CloudMoon,
  EarOff,
  Frown,
  GlassWater,
  Hand,
  HandHeart,
  Heart,
  HeartPulse,
  House,
  MessageCircle,
  Plus,
  ThumbsDown,
  Toilet,
  Utensils,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react'
import './aac.css'

type Card = [message: string, icon: LucideIcon]
export const groups: { name: string; cards: Card[] }[] = [
  {
    name: 'Ответ',
    cards: [
      ['Да', Check],
      ['Нет', X],
      ['Ещё', Plus],
      ['Хватит', Hand],
      ['Я не хочу', ThumbsDown],
    ],
  },
  {
    name: 'Мне нужно',
    cards: [
      ['Помоги мне', CircleHelp],
      ['Я хочу пить', GlassWater],
      ['Я хочу кушать', Utensils],
      ['Я хочу в туалет', Toilet],
      ['Я хочу отдохнуть', Bed],
    ],
  },
  {
    name: 'Как я себя чувствую',
    cards: [
      ['Мне больно', HeartPulse],
      ['Мне страшно', Frown],
      ['Мне шумно', EarOff],
      ['Я устал', CloudMoon],
    ],
  },
  {
    name: 'Я хочу к близким',
    cards: [
      ['Я хочу домой', House],
      ['Я хочу к маме', Heart],
      ['Я хочу к папе', HandHeart],
    ],
  },
]

export default function AAC({ rate = 0.9 }: { rate?: number }) {
  const panel = useRef<HTMLDialogElement>(null)
  const [phrase, show] = useState('')
  const [audio, enable] = useState(true)
  const [silent, fallback] = useState(false)
  const [large, enlarge] = useState(false)
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)

  function stop() {
    if (utterance.current) {
      utterance.current.onerror = null
      window.speechSynthesis?.cancel()
      utterance.current = null
    }
  }
  useEffect(() => stop, [])
  function select(message: string) {
    show(message)
    stop()
    fallback(false)
    if (!audio) return
    const synth = window.speechSynthesis
    const local = synth?.getVoices().find((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang))
    if (!local) {
      fallback(true)
      return
    }
    const speech = new SpeechSynthesisUtterance(message)
    utterance.current = speech
    speech.voice = local
    speech.lang = local.lang
    speech.rate = rate
    speech.onerror = () => fallback(true)
    synth.speak(speech)
  }

  return (
    <>
      <button
        onClick={() => {
          window.speechSynthesis?.getVoices()
          panel.current?.showModal()
          if (panel.current) panel.current.scrollTop = 0
        }}
      >
        <MessageCircle />
        Карточки общения
      </button>
      <dialog
        ref={panel}
        className="mm-aac"
        aria-label="Карточки общения"
        onCancel={(e) => e.stopPropagation()}
        onClose={(e) => {
          e.stopPropagation()
          stop()
          show('')
          fallback(false)
        }}
      >
        <div className="mm-aac-top">
          <div>
            <button
              aria-label="Озвучивать карточки"
              aria-pressed={audio}
              onClick={() => {
                stop()
                enable(!audio)
                fallback(false)
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}Звук
            </button>
            <button aria-pressed={large} onClick={() => enlarge(!large)}>
              Крупнее
            </button>
            <button aria-label="Закрыть карточки" onClick={() => panel.current?.close()}>
              <X />
            </button>
          </div>
          <div role="status">
            <strong>{phrase || 'Что ты хочешь сказать?'}</strong>
            {silent && <small>Нет озвучки. Покажи текст взрослому.</small>}
          </div>
        </div>
        <div className={large ? 'mm-aac-big' : ''}>
          {groups.map(({ name, cards }) => (
            <section key={name}>
              <h2>{name}</h2>
              <div>
                {cards.map(([message, Icon]) => (
                  <button
                    key={message}
                    aria-pressed={message === phrase}
                    onClick={() => select(message)}
                  >
                    <Icon aria-hidden="true" />
                    {message}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </dialog>
    </>
  )
}
