import { useCardVoice } from './AACVoice'
import { PersonalCards, photoUrl, packagedSets, demoSets } from './personal'
import {
  byId,
  dictionary,
  essential,
  findCards,
  groupNames,
  phraseActions,
  phraseStarts,
  vocabulary,
  type Picture,
} from '../contracts/communication'
import { AACPicture } from './AACPicture'
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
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
      ['писать в тетради', Pencil],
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
      ['побыть в тишине', VolumeX],
      ['пойти домой', House],
    ],
  },
]
const starts: Card[] = phraseStarts.map((line, i) => [line, [Smile, Users, HandHelping, ThumbsDown][i]])
const forms = new Map<string, (typeof phraseActions)[number]>(phraseActions.map((row) => [row[0], row]))
const composed = new Map<string, Card>()
for (const topic of topics) {
  for (const card of topic.cards) {
    const actions = forms.get(card[0])!
    phraseStarts.forEach((start, i) => composed.set(start + ' ' + actions[i], card))
  }
}
type Props = { rate?: number; volume?: number; voice?: string; onOpen?: () => void }
type Mode = 'personal' | 'quick' | 'build' | 'saved' | 'dictionary' | 'sets'
const cardByText = new Map<string, Picture>(vocabulary.map((card) => [card.text, card]))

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

type Favorite = { phrase: string; cardId: number | null }

function QuickIcon({ value }: { value: string }) {
  const picture = cardByText.get(value)
  return picture ? <AACPicture card={picture} /> : <Check aria-hidden className="aac-yes" />
}

function QuickPanel({
  audio,
  large,
  request,
  close,
  ...speech
}: Flags & Props & { request?: boolean; close: () => void }) {
  const panel = useRef<HTMLDialogElement>(null)
  const [line, show] = useState<string>(request ? 'Помоги мне, пожалуйста' : '')
  const { silent, say, stop } = useCardVoice(speech)
  useLayoutEffect(() => {
    panel.current?.showModal()
    if (audio && request) say('Помоги мне, пожалуйста.', true)
    return () => {
      stop()
    }
  }, [])
  return createPortal(
    <dialog
      ref={panel}
      className="aac-request"
      data-large={large}
      aria-label={request ? 'Просьба о помощи' : 'Быстрые фразы'}
      onCancel={(event) => event.stopPropagation()}
      onClose={(event) => {
        event.stopPropagation()
        stop()
        close()
      }}
    >
      <div className="aac-request-top">
        <div>
          <strong role="status" aria-atomic="true">
            {line || 'Что сказать?'}
          </strong>
          <small>
            {silent ? 'Нет озвучки. Покажи текст взрослому.' : 'Покажи эту карточку взрослому рядом.'}
          </small>
        </div>
        <button type="button" aria-label="Закрыть" onClick={() => panel.current?.close()}>
          <X aria-hidden />
        </button>
      </div>
      <div className="aac-priority" role="group" aria-label="Быстрые фразы">
        {essential.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={line === value}
            onClick={() => {
              show(value)
              if (audio) say(value, true)
            }}
          >
            <QuickIcon value={value} />
            {value}
          </button>
        ))}
        <button
          type="button"
          className="aac-again"
          aria-label="Повторить быструю фразу"
          disabled={!line || !audio}
          onClick={() => say(line === 'Помоги мне, пожалуйста' ? line + '.' : line, true)}
        >
          <Volume2 aria-hidden />
          Повтор
        </button>
      </div>
    </dialog>,
    document.body,
  )
}

// A visible request is local to this screen. It does not notify an absent adult.
export function Help({ pause, ...speech }: Props & { pause?: () => void }) {
  const profile = useContext(AACProfile)
  const [open, set] = useState<{ profile: string; flags: Flags }>()
  return (
    <>
      <button
        className="aac-help"
        type="button"
        aria-label="Позвать взрослого"
        title="Позвать взрослого и показать быстрые фразы"
        onClick={() => {
          if (pause) flushSync(pause)
          set({ profile, flags: readFlags(profile ? profile + ':aac' : '') })
        }}
      >
        <HandHelping aria-hidden />
        <span>Помощь</span>
      </button>
      {open && open.profile === profile && (
        <QuickPanel {...speech} {...open.flags} request close={() => set(undefined)} />
      )}
    </>
  )
}

function Cards({ rate = 0.9, volume = 0.7, voice = '', onOpen, storage }: Props & { storage: string }) {
  const personal = useContext(PersonalCards)
  const profile = useContext(AACProfile)
  const sets = packagedSets.get(personal) ?? demoSets.get(profile) ?? []
  const [category, chooseCategory] = useState('')
  const [query, search] = useState('')
  const [fast, priority] = useState(false)
  const [current, selectedCard] = useState<number | null>(null)
  const panel = useRef<HTMLDialogElement>(null)
  const [phrase, show] = useState('')
  const [mode, setMode] = useState<Mode>('quick')
  const [start, setStart] = useState('')
  const [topic, setTopic] = useState(topics[0])
  const [favorites, save] = useState<Favorite[]>([])
  const [{ audio, large }, setFlags] = useState(() => readFlags(storage))
  const { say, stop, silent } = useCardVoice({ rate, volume, voice })
  const matches = mode === 'dictionary' ? findCards(category, query) : []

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

  function select(message: string, speak = true, cardId: number | null = null) {
    selectedCard(cardId)
    show(message)
    const recording = personal.find((c) => c.id === cardId)?.pcm
    const prepared =
      cardId === null &&
      (mode === 'build' && composed.has(message)
        ? 'composition'
        : cardByText.has(message) || composed.has(message) || message === 'Да' || message === 'Ещё')
    say(audio && speak ? message : '', prepared, recording)
  }

  function reset(next: Mode) {
    setMode(next)
    select('')
    setStart('')
    setTopic(topics[0])
    chooseCategory('')
    search('')
    if (panel.current) panel.current.scrollTop = 0
  }
  const saved = favorites.find((entry) => entry.phrase === phrase && entry.cardId === current)
  const partial = !!start && start === phrase
  function pictures(items: Picture[]) {
    return (
      <div className="aac-picture-grid">
        {items.map((card) => (
          <button
            type="button"
            key={card.id}
            onClick={() => select(card.text)}
            aria-pressed={phrase === card.text}
          >
            <AACPicture card={card} />
            {card.text}
          </button>
        ))}
      </div>
    )
  }
  function grid(cards: Card[], prefix = false) {
    return (
      <div>
        {cards.map(([message, Icon]) => {
          const action = mode === 'build' && !prefix
          const column = phraseStarts.findIndex((s) => s === start)
          const label = action && column >= 0 ? forms.get(message)![column] : message
          const result = action ? start + ' ' + label : message
          const picture = cardByText.get(action ? 'Я хочу ' + message : message)
          return (
            <button
              key={message}
              disabled={action && !start}
              aria-pressed={prefix ? start === message : phrase === result}
              onClick={() => {
                if (prefix) setStart(message)
                select(result, !prefix)
              }}
            >
              {picture ? <AACPicture card={picture} /> : <Icon aria-hidden="true" />}
              {label}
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
          priority(false)
          reset('quick')
        }}
      >
        {fast && (
          <QuickPanel
            rate={rate}
            voice={voice}
            volume={volume}
            audio={audio}
            large={large}
            close={() => priority(false)}
          />
        )}
        <div className="mm-aac-top">
          <div>
            <button
              type="button"
              className="aac-priority-button"
              aria-label="Быстрые фразы"
              aria-haspopup="dialog"
              onClick={() => {
                stop()
                priority(true)
              }}
            >
              <HandHelping aria-hidden /> <span>Сказать</span>
            </button>
            <button
              aria-label="Озвучивать карточки"
              aria-pressed={audio}
              onClick={() => {
                stop()
                configure({ audio: !audio, large })
                say('', false)
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}
              <span>Звук</span>
            </button>
            <button
              aria-pressed={large}
              aria-label="Крупнее"
              onClick={() => configure({ audio, large: !large })}
            >
              <span aria-hidden="true" className="aac-zoom">
                А+
              </span>
              <span>Крупнее</span>
            </button>
            <button aria-label="Закрыть карточки" onClick={() => panel.current?.close()}>
              <X />
            </button>
          </div>
          <div className="aac-phrase">
            <div className="aac-message">
              <strong role="status" aria-atomic="true">
                {phrase || (mode === 'build' ? 'Выбери начало фразы' : 'Что ты хочешь сказать?')}
              </strong>
              {silent && <small aria-live="polite">Нет озвучки. Покажи текст взрослому.</small>}
            </div>
            <div>
              <button
                aria-label="Сказать ещё раз"
                disabled={!phrase || !audio}
                onClick={() => select(phrase, true, current)}
              >
                <Volume2 />
              </button>
              <button
                aria-label={saved ? 'Убрать из избранного' : 'Добавить в избранное'}
                disabled={!phrase || partial}
                aria-pressed={!!saved}
                onClick={() =>
                  save(
                    saved
                      ? favorites.filter((x) => x !== saved)
                      : [{ phrase, cardId: current }, ...favorites],
                  )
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
          <button aria-pressed={mode === 'dictionary'} onClick={() => reset('dictionary')}>
            Словарь
          </button>
          {sets.some((group) => group.length > 0) && (
            <button aria-pressed={mode === 'sets'} onClick={() => reset('sets')}>
              Мои наборы
            </button>
          )}
          <button aria-pressed={mode === 'build'} onClick={() => reset('build')}>
            Составить фразу
          </button>
          <button aria-pressed={mode === 'saved'} onClick={() => reset('saved')}>
            Избранное
          </button>
        </div>
        <div className={large ? 'mm-aac-big' : ''}>
          {mode === 'dictionary' && (
            <section className="aac-library">
              <h2>{dictionary.find((g) => g.id === category)?.name ?? 'Выбери тему'}</h2>
              <label>
                Поиск по словарю
                <input
                  type="search"
                  value={query}
                  placeholder="Найти карточку"
                  onChange={(e) => {
                    search(e.target.value)
                    chooseCategory('')
                  }}
                />
              </label>
              {(category || query) && (
                <button className="aac-back" onClick={() => reset('dictionary')}>
                  Все темы
                </button>
              )}
              {!category && !query ? (
                <div className="aac-picture-grid">
                  {dictionary.map((group) => (
                    <button
                      type="button"
                      key={group.id}
                      onClick={() => {
                        chooseCategory(group.id)
                        if (panel.current) panel.current.scrollTop = 0
                      }}
                    >
                      <AACPicture card={group.cards[0]} />
                      {group.name}
                    </button>
                  ))}
                </div>
              ) : matches.length ? (
                pictures(matches)
              ) : (
                <p>Нет подходящих карточек. Попробуй другое слово.</p>
              )}
            </section>
          )}
          {mode === 'sets' &&
            sets.map(
              (group, i) =>
                group.length > 0 && (
                  <section key={i}>
                    <h2>{groupNames[i]}</h2>
                    {pictures(group.flatMap((id) => byId.get(id) ?? []))}
                  </section>
                ),
            )}
          {mode === 'personal' && (
            <section>
              <h2>Мои карточки</h2>
              <div>
                {personal.map((card) => (
                  <button
                    key={card.id}
                    aria-pressed={current === card.id}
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
          {mode === 'quick' && (
            <>
              <section>
                <h2>Быстрые фразы</h2>
                <div className="aac-essentials">
                  {essential.map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={phrase === value}
                      onClick={() => select(value)}
                    >
                      <QuickIcon value={value} />
                      {value}
                    </button>
                  ))}
                </div>
              </section>
              {groups.map(({ name, cards }) => {
                const extra = cards.filter(([text]) => !essential.some((value) => value === text))
                return (
                  extra.length > 0 && (
                    <section key={name}>
                      <h2>{name}</h2>
                      {grid(extra)}
                    </section>
                  )
                )
              })}
            </>
          )}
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
              <div>
                {favorites.map(({ phrase: text, cardId }) => {
                  const card = personal.find((item) => item.id === cardId)
                  const action = composed.get(text)
                  const picture =
                    cardByText.get(text) ?? (action && cardByText.get('Я хочу ' + action[0]))
                  const Icon =
                    action?.[1] ??
                    groups.flatMap((g) => g.cards).find(([value]) => text === value)?.[1] ??
                    Star
                  return (
                    <button
                      type="button"
                      key={String(cardId) + ':' + text}
                      aria-pressed={phrase === text && current === cardId}
                      aria-label={card ? text + ' · моя карточка' : text}
                      onClick={() => select(text, true, cardId)}
                    >
                      {card?.photo ? (
                        <img className="aac-photo" src={photoUrl(card.photo)} alt="" />
                      ) : picture ? (
                        <AACPicture card={picture} />
                      ) : (
                        <Icon aria-hidden />
                      )}
                      {text}
                      {card && <small>Моя карточка</small>}
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </dialog>
    </>
  )
}
