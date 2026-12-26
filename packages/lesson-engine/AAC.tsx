import { PersonalCards, photoUrl, wave } from './personal'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Pencil,
  Ear,
  Calculator,
  Scissors,
  Paintbrush,
  Music,
  Puzzle,
  Gamepad2,
  Footprints,
  Wind,
  TreePine,
  Star,
  Undo2,
  Trash2,
  Smile,
  Users,
  Blocks,
  HandHelping,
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

export const topics: typeof groups = [
  {
    name: 'На уроке',
    cards: [
      ['читать', BookOpen],
      ['писать', Pencil],
      ['считать', Calculator],
      ['вырезать', Scissors],
      ['слушать', Ear],
      ['рисовать', Paintbrush],
    ],
  },
  {
    name: 'Игра',
    cards: [
      ['играть', Gamepad2],
      ['собирать пазл', Puzzle],
      ['строить башню', Blocks],
      ['петь', Music],
      ['танцевать', Footprints],
      ['играть вместе', Users],
    ],
  },
  {
    name: 'Отдых',
    cards: [
      ['попить воды', GlassWater],
      ['поесть', Utensils],
      ['отдохнуть', Bed],
      ['выйти на улицу', TreePine],
      ['подышать', Wind],
      ['пойти домой', House],
    ],
  },
]
const starts: Card[] = [
  ['Я хочу', Smile],
  ['Давай', Users],
  ['Помоги мне', HandHelping],
  ['Я не хочу', ThumbsDown],
]
type Props = { rate?: number; volume?: number; voice?: string; onOpen?: () => void }
type Mode = 'personal' | 'quick' | 'build' | 'saved'

// Share only display and sound flags between screens for the current pupil.
// Phrases, favorites and recordings stay in the active panel.
export const AACProfile = createContext('')
type Flags = { audio: boolean; large: boolean }
const temporary = new Map<string, Flags>()

function readFlags(key: string): Flags {
  if (key) {
    const pending = temporary.get(key)
    if (pending) return pending
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '{}')
      return { audio: raw.audio !== false, large: raw.large === true }
    } catch {}
  }
  return { audio: true, large: false }
}

export default function AAC(props: Props) {
  const profile = useContext(AACProfile)
  return <Cards key={profile} {...props} storage={profile ? profile + ':aac' : ''} />
}

function Cards({ rate = 0.9, volume = 0.7, voice = '', onOpen, storage }: Props & { storage: string }) {
  const personal = useContext(PersonalCards)
  const player = useRef<HTMLAudioElement | null>(null)
  const current = useRef<number | null>(null)
  const panel = useRef<HTMLDialogElement>(null)
  const [phrase, show] = useState('')
  const [mode, setMode] = useState<Mode>('quick')
  const [start, setStart] = useState('')
  const [topic, setTopic] = useState(topics[0])
  const [favorites, save] = useState<string[]>([])
  const [{ audio, large }, setFlags] = useState(() => readFlags(storage))
  const [silent, fallback] = useState(false)
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)

  function configure(flags: Flags) {
    setFlags(flags)
    if (!storage) return
    try {
      localStorage.setItem(storage, JSON.stringify(flags))
      temporary.delete(storage)
    } catch {
      temporary.set(storage, flags)
    }
  }

  function stop() {
    if (player.current) {
      player.current.pause()
      player.current = null
    }
    if (utterance.current) {
      utterance.current.onerror = null
      utterance.current.onend = null
      window.speechSynthesis?.cancel()
      utterance.current = null
    }
  }
  useEffect(() => stop, [])
  function select(message: string, speak = true, cardId: number | null = null) {
    current.current = cardId
    show(message)
    stop()
    fallback(false)
    if (!audio || !message || !speak) return
    try {
      const clip = personal.find((c) => c.id === cardId)?.pcm
      if (clip) {
        const audio = new Audio(wave(clip))
        audio.volume = volume
        player.current = audio
        void audio.play().catch(() => {
          if (player.current === audio) fallback(true)
        })
        return
      }
      const synth = window.speechSynthesis
      const voices = synth?.getVoices().filter((v) => v.localService && /^ru(?:-|_|$)/i.test(v.lang))
      const local = voices?.find((v) => v.voiceURI === voice) ?? voices?.[0]
      if (!local) {
        fallback(true)
        return
      }
      const speech = new SpeechSynthesisUtterance(message)
      utterance.current = speech
      speech.voice = local
      speech.lang = local.lang
      speech.rate = rate
      speech.volume = volume
      speech.onend = () => {
        utterance.current = null
      }
      speech.onerror = () => {
        utterance.current = null
        fallback(true)
      }
      synth.cancel()
      synth.speak(speech)
    } catch {
      utterance.current = null
      fallback(true)
    }
  }

  function reset(next: Mode) {
    setMode(next)
    select('')
    setStart('')
    setTopic(topics[0])
    if (panel.current) panel.current.scrollTop = 0
  }
  const saved = favorites.includes(phrase)
  const partial = !!start && start === phrase
  function grid(cards: Card[], prefix = false) {
    return (
      <div>
        {cards.map(([message, Icon]) => {
          const action = mode === 'build' && !prefix
          const result = action ? start + ' ' + message : message
          return (
            <button
              key={message}
              disabled={action && !start}
              aria-pressed={prefix ? start === message : phrase === result}
              onClick={() => {
                if (prefix) setStart(message)
                select(
                  result,
                  !prefix,
                  mode === 'saved'
                    ? (personal.find((card) => card.phrase === result)?.id ?? null)
                    : null,
                )
              }}
            >
              <Icon aria-hidden="true" />
              {message}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <>
      <button
        onClick={() => {
          onOpen?.()
          if (storage) setFlags(readFlags(storage))
          panel.current?.showModal()
          if (panel.current) panel.current.scrollTop = 0
          window.speechSynthesis?.getVoices()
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
          reset('quick')
        }}
      >
        <div className="mm-aac-top">
          <div>
            <button
              aria-label="Озвучивать карточки"
              aria-pressed={audio}
              onClick={() => {
                stop()
                configure({ audio: !audio, large })
                fallback(false)
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}Звук
            </button>
            <button aria-pressed={large} onClick={() => configure({ audio, large: !large })}>
              Крупнее
            </button>
            <button aria-label="Закрыть карточки" onClick={() => panel.current?.close()}>
              <X />
            </button>
          </div>
          <div className="aac-phrase">
            <div role="status" aria-atomic="true">
              <strong>
                {phrase || (mode === 'build' ? 'Выбери начало фразы' : 'Что ты хочешь сказать?')}
              </strong>
              {silent && <small>Нет озвучки. Покажи текст взрослому.</small>}
            </div>
            <div>
              <button
                aria-label="Сказать ещё раз"
                disabled={!phrase || !audio}
                onClick={() => select(phrase, true, current.current)}
              >
                <Volume2 />
              </button>
              <button
                aria-label={saved ? 'Убрать из избранного' : 'Добавить в избранное'}
                disabled={!phrase || partial}
                aria-pressed={saved}
                onClick={() =>
                  save(saved ? favorites.filter((x) => x !== phrase) : [phrase, ...favorites])
                }
              >
                <Star fill={saved ? 'currentColor' : 'none'} />
              </button>
              {mode === 'build' && (
                <button
                  aria-label="Убрать действие"
                  disabled={!phrase || partial}
                  onClick={() => select(start, false)}
                >
                  <Undo2 />
                </button>
              )}
              <button
                aria-label="Очистить фразу"
                disabled={!phrase}
                onClick={() => {
                  select('')
                  setStart('')
                }}
              >
                <Trash2 />
              </button>
            </div>
          </div>
        </div>
        <div className="aac-tabs" role="group" aria-label="Выбор карточек">
          {personal.length > 0 && (
            <button aria-pressed={mode === 'personal'} onClick={() => reset('personal')}>
              Мои карточки
            </button>
          )}
          <button aria-pressed={mode === 'quick'} onClick={() => reset('quick')}>
            Готовые фразы
          </button>
          <button aria-pressed={mode === 'build'} onClick={() => reset('build')}>
            Составить фразу
          </button>
          <button aria-pressed={mode === 'saved'} onClick={() => reset('saved')}>
            Избранное
          </button>
        </div>
        <div className={large ? 'mm-aac-big' : ''}>
          {mode === 'personal' && (
            <section>
              <h2>Мои карточки</h2>
              <div>
                {personal.map((card) => (
                  <button
                    key={card.id}
                    aria-pressed={current.current === card.id}
                    onClick={() => select(card.phrase, true, card.id)}
                  >
                    {card.photo ? (
                      <img className="aac-photo" src={photoUrl(card.photo)} alt="" />
                    ) : (
                      <MessageCircle aria-hidden />
                    )}
                    {card.phrase}
                    {card.pcm && <Volume2 aria-hidden />}
                  </button>
                ))}
              </div>
            </section>
          )}
          {mode === 'quick' &&
            groups.map(({ name, cards }) => (
              <section key={name}>
                <h2>{name}</h2>
                {grid(cards)}
              </section>
            ))}
          {mode === 'build' && (
            <>
              <section>
                <h2>1. Начало</h2>
                {grid(starts, true)}
              </section>
              <section>
                <h2>2. Что делать?</h2>
                <nav aria-label="Темы карточек" className="aac-tabs">
                  {topics.map((item) => (
                    <button key={item.name} aria-pressed={item === topic} onClick={() => setTopic(item)}>
                      {item.name}
                    </button>
                  ))}
                </nav>
                {grid(topic.cards)}
              </section>
            </>
          )}
          {mode === 'saved' && (
            <section>
              <h2>Избранное на время урока</h2>
              {!favorites.length && <p>Выбери фразу и нажми звёздочку рядом с ней.</p>}
              {grid(
                favorites.map((text) => [
                  text,
                  groups
                    .concat(topics)
                    .flatMap((g) => g.cards)
                    .find(([value]) => text === value || text.endsWith(' ' + value))?.[1] ?? Star,
                ]),
              )}
            </section>
          )}
        </div>
      </dialog>
    </>
  )
}
