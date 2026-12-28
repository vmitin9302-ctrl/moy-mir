import { flushSync } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  CirclePause,
  Eye,
  EyeOff,
  Flower2,
  Flower,
  Heart,
  Lightbulb,
  RotateCcw,
  Star,
  Volume2,
  Undo2,
  Pause,
} from 'lucide-react'
import type { WorldId } from '../../content/lessons/library'
import {
  arrows,
  completeGame,
  guideSteps,
  label,
  menu,
  nextChoices,
  packs,
  shortRoutes,
  phrases,
  position,
} from '../../content/lessons/shortGames'
import Guide from '../character-system/Guide'
import IslandGreeting from '../character-system/IslandGreeting'
import ReefFish from './ReefFish'
import GameLength, { type LengthChoice } from './GameLength'
import { guideNames } from '../character-system/guideData'
import { worldPics, toyPic, isletPic } from '../character-system/worlds'
import { type Preferences, qualityLevel } from './preferences'
import { useNarration } from './Narration'
import AAC, { Help } from './AAC'
import { AACPicture } from './AACPicture'
import './short-games.css'

const topics = Object.keys(packs) as WorldId[]
const icons = {
  star: Star,
  heart: Heart,
  daisy: Flower,
  tulip: Flower2,
  Вверх: ArrowUp,
  Вправо: ArrowRight,
  Вниз: ArrowDown,
  Влево: ArrowLeft,
}
function Picture({ name, caption = false }: { name: string; caption?: boolean }) {
  const card = phrases.get(name)
  const Icon = icons[name as keyof typeof icons]
  const src = toyPic(name)
  const image = card ? (
    <AACPicture card={card} />
  ) : src ? (
    <img src={src} alt="" />
  ) : Icon ? (
    <Icon aria-hidden="true" data-icon={name} />
  ) : null
  return (
    <span className="sg-picture">
      {image ?? <b>{name}</b>}
      {image && (caption || card) && <span>{label(name)}</span>}
    </span>
  )
}
type Props = LengthChoice & { prefs: Preferences; system: boolean; start?: WorldId; exit: () => void }
export default function ShortGames({ length, setLength, prefs, system, start, exit }: Props) {
  const [topic, open] = useState(start)
  const [index, go] = useState(0)
  const [still, freeze] = useState(
    prefs.quiet || prefs.gentle || prefs.still || qualityLevel(prefs) === 'minimal',
  )
  const [easy, simplify] = useState(prefs.simple)
  const pack = topic && packs[topic]
  const count = length
  const gameIndex = length === 3 && topic ? shortRoutes[topic][index] : index
  const [completed, record] = useState<number[]>([])
  const [creation, display] = useState<string[]>([])
  function restart() {
    display([])
    record([])
    go(0)
  }
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [topic, index])
  const back = () => {
    if (topic) {
      open(undefined)
      restart()
    } else exit()
  }
  const voice = { rate: prefs.rate, volume: prefs.volume, voice: prefs.voice }
  return (
    <main
      className="sg"
      data-theme={prefs.theme}
      data-large={prefs.large || prefs.magnify}
      data-quiet={system || still || !prefs.effects || prefs.theme !== 'normal'}
    >
      <header className="sg-top">
        <button onClick={back}>
          <ArrowLeft />
          {pack ? 'Все игры' : 'Назад'}
        </button>
        <strong>{pack?.name ?? 'Игры по шагам'}</strong>
        {!pack && (
          <div className="mm-lesson theatre-aac">
            <Help {...voice} />
            <AAC {...voice} />
          </div>
        )}
        {pack && (
          <span className="sg-number">
            {Math.min(index + 1, count)} из {count}
          </span>
        )}
      </header>
      {!pack ? (
        <section className="sg-lobby">
          <h1 ref={heading} tabIndex={-1}>
            Во что поиграем?
          </h1>
          <label className="sg-plan">
            Длина игры <GameLength length={length} setLength={setLength} />
          </label>
          <div className="sg-shelf">
            {topics.map((key) => {
              const set = packs[key]
              return (
                <button key={key} onClick={() => open(key)} aria-label={set.name}>
                  <span className="sg-cover">
                    <img src={isletPic(key)} alt="" />
                  </span>
                  <span>
                    <strong>{set.name}</strong>
                    <small>{set.topic}</small>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
          </div>
          <p className="sg-note">96 заданий для тренировки. Ответы не записываются в дневник.</p>
        </section>
      ) : index >= count ? (
        <section className="sg-finish">
          <IslandGreeting
            world={topic!}
            goodbye
            animate={
              !still &&
              !system &&
              prefs.effects &&
              prefs.theme === 'normal' &&
              !prefs.magnify &&
              qualityLevel(prefs) !== 'low' &&
              topic !== 'calm'
            }
          />
          <h1 ref={heading} tabIndex={-1}>
            Конец игры
          </h1>
          {creation.length > 0 && (
            <div
              className="sg-creation"
              role="img"
              aria-label={'Моя работа. ' + creation.map(label).join(', ')}
            >
              {creation.map((name, i) => (
                <Picture key={i} name={name} />
              ))}
            </div>
          )}
          <p>Можно отдохнуть или выбрать ещё одну игру.</p>
          <button onClick={restart}>
            <RotateCcw />
            Сыграть ещё
          </button>
          <button onClick={back}>
            Выбрать игру
            <ArrowRight />
          </button>
        </section>
      ) : (
        <Round
          key={topic + String(index)}
          topic={topic!}
          index={index}
          gameIndex={gameIndex}
          count={count}
          completed={completed}
          prefs={prefs}
          close={back}
          jump={(to, done, artwork) => {
            if (artwork) display(artwork)
            if (done && !completed.includes(index)) record([...completed, index])
            go(to)
          }}
          easy={easy}
          simplify={simplify}
          still={still || system}
          system={system}
          freeze={freeze}
        />
      )}
    </main>
  )
}
type RoundProps = Pick<Props, 'prefs' | 'system'> & {
  topic: WorldId
  index: number
  gameIndex: number
  count: number
  completed: number[]
  easy: boolean
  still: boolean
  simplify: (v: boolean) => void
  freeze: (v: boolean) => void
  close: () => void
  jump: (i: number, done: boolean, artwork?: string[]) => void
}
function Round({
  topic,
  index,
  gameIndex,
  count,
  completed,
  prefs,
  easy,
  still,
  system,
  freeze,
  simplify,
  close,
  jump,
}: RoundProps) {
  const pack = packs[topic],
    g = pack.games[gameIndex]
  const [picks, set] = useState<string[]>([])
  const [lastCell, depart] = useState<number>()
  const [paused, pause] = useState(false)
  const [hint, help] = useState(false)
  const [again, retry] = useState(false)
  const [covered, hide] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const path = g.kind === 'path'
  const free = g.kind === 'make' || g.kind === 'choice'
  const done = completeGame(g, picks)
  const accepted = nextChoices(g, picks)
  const tips = hint ? guideSteps(g, picks) : []
  const options = menu(g, gameIndex, easy, picks)
  const location = path ? position(g, picks) : 0
  const objective = path
    ? 'Рыбка в клетке ' + (location + 1) + '. Звезда в клетке ' + (Number(g.cue[1]) + 1) + '.'
    : covered
      ? ''
      : g.cue.map(label).join('. ')
  const note = done
    ? g.kind === 'choice'
      ? picks[0]
      : free
        ? 'Готово!'
        : path
          ? 'Рыбка у звезды!'
          : 'Получилось!'
    : hint
      ? g.hint
      : again
        ? 'Можно попробовать ещё. ' + g.hint
        : free
          ? 'Тут можно выбрать по-своему.'
          : path
            ? 'Один шаг — одна стрелка.'
            : g.kind === 'group'
              ? 'Выбирай в любом порядке.'
              : g.kind === 'memory'
                ? 'Когда захочешь, закрой образец.'
                : ''
  const speech = done ? note : hint || again ? g.hint : g.prompt
  const audio = useNarration(speech, paused, prefs)
  const voice = { rate: prefs.rate, volume: prefs.volume, voice: prefs.voice }
  function reset() {
    depart(undefined)
    set([])
    retry(false)
    help(false)
    hide(false)
    title.current?.focus()
  }
  function select(value: string) {
    if (done) return
    if (!accepted.includes(value)) {
      retry(true)
      return
    }
    if (path) depart(location)
    set([...picks, value])
    retry(false)
    help(false)
  }
  useEffect(() => {
    title.current?.focus()
  }, [])
  useEffect(() => {
    if (done) next.current?.focus({ preventScroll: true })
  }, [done])
  useEffect(() => {
    if (paused) modal.current?.showModal()
    else modal.current?.close()
  }, [paused])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) pause(true)
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  const imageRow = g.kind !== 'choice' && g.kind !== 'pick' && !path
  return (
    <div className="sg-play" data-kind={g.kind}>
      <div className="sg-menu">
        <button onClick={() => pause(true)}>
          <CirclePause />
          Пауза
        </button>
        <div className="mm-lesson theatre-aac">
          <Help {...voice} pause={() => pause(true)} />
          <AAC {...voice} onOpen={() => flushSync(() => pause(true))} />
        </div>
        <div className="sg-steps" role="group" data-count={count} aria-label="Выбор шага">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              aria-current={i === index ? 'step' : undefined}
              aria-label={'Шаг ' + (i + 1)}
              aria-description={completed.includes(i) ? 'Уже выполнено' : undefined}
              onClick={() => jump(i, done)}
            >
              {completed.includes(i) && i !== index ? <Check aria-hidden="true" /> : i + 1}
            </button>
          ))}
        </div>
      </div>
      <section className="sg-game">
        <aside className="sg-guide" style={{ backgroundImage: 'url(' + worldPics[topic] + ')' }}>
          <Guide
            id={pack.hero}
            gesture={done ? 'happy' : hint || again ? 'give_hint' : audio.speaking ? 'talk' : 'idle'}
            speaking={audio.speaking}
            speechWord={audio.word}
            paused={paused}
            still={still}
          />
          <span>{guideNames[pack.hero]}</span>
        </aside>
        <div className="sg-work">
          <h1 ref={title} tabIndex={-1}>
            {g.prompt}
          </h1>
          {path ? (
            <div
              className="sg-sea"
              role="img"
              aria-label={
                objective + (Number(g.cue[2]) >= 0 ? ' Камень в клетке ' + (Number(g.cue[2]) + 1) : '')
              }
            >
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} data-goal={i === Number(g.cue[1])}>
                  {i === location ? (
                    <ReefFish delta={location - (lastCell ?? location)} />
                  ) : i === Number(g.cue[1]) ? (
                    <Picture name="star" />
                  ) : i === Number(g.cue[2]) ? (
                    <span className="sg-rock" />
                  ) : (
                    <i />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <>
              {g.cue.length > 0 && (
                <div className="sg-cue" aria-label={covered ? 'Образец закрыт' : objective} role="img">
                  {g.cue.map((key, i) => (
                    <Picture name={covered ? '?' : key} key={i} />
                  ))}
                </div>
              )}
              {g.kind === 'memory' && (
                <button
                  className="sg-cover-toggle"
                  aria-pressed={covered}
                  onClick={() => hide(!covered)}
                >
                  {covered ? <Eye /> : <EyeOff />}
                  {covered ? 'Открыть образец' : 'Закрыть образец'}
                </button>
              )}
              {imageRow && (
                <div
                  className="sg-answer"
                  role="img"
                  aria-label={
                    'Собрано ' + picks.length + ' из ' + g.length + '. ' + picks.map(label).join(', ')
                  }
                >
                  {Array.from({ length: g.length }, (_, i) => (
                    <div data-full={!!picks[i]} key={i}>
                      {picks[i] ? <Picture name={picks[i]} /> : i + 1}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="sg-options" data-path={path}>
            {options.map((value) => {
              const selected =
                picks.includes(value) && (g.kind === 'group' || g.kind === 'pick' || g.kind === 'choice')
              const forward = path ? arrows.indexOf(value) + 1 : undefined
              return (
                <button
                  type="button"
                  key={value}
                  className="sg-card"
                  data-option={value}
                  data-dir={forward}
                  aria-label={label(value)}
                  data-hint={tips.includes(value)}
                  data-picked={selected}
                  disabled={done || selected || (path && !accepted.includes(value))}
                  onClick={() => select(value)}
                >
                  <Picture name={value} caption={!path} />
                  {selected ? (
                    <Check className="sg-check" />
                  ) : tips.includes(value) ? (
                    <Lightbulb className="sg-check" />
                  ) : null}
                </button>
              )
            })}
          </div>
          <div className="sg-feedback" role="status" data-done={done}>
            {note}
          </div>
          {audio.failed && (
            <small role="alert">Русский голос недоступен. Можно играть по картинкам.</small>
          )}
        </div>
      </section>
      <footer className="sg-controls">
        <button onClick={() => (audio.speaking ? audio.stop() : audio.play())}>
          {audio.speaking ? <Pause /> : <Volume2 />}
          {audio.speaking ? 'Стоп' : 'Слушать'}
        </button>
        {!done && !free && (
          <button
            onClick={() => {
              help(!hint)
              retry(false)
              hide(false)
            }}
          >
            <Lightbulb />
            {hint ? 'Скрыть' : 'Подсказка'}
          </button>
        )}
        {picks.length > 0 && (imageRow || path) && (
          <button
            onClick={() => {
              if (path) depart(location)
              set(picks.slice(0, -1))
              help(false)
              retry(false)
            }}
          >
            <Undo2 />
            Отменить шаг
          </button>
        )}
        <button onClick={reset}>
          <RotateCcw />
          Заново
        </button>
        <button
          ref={next}
          data-next={done}
          onClick={() =>
            jump(index + 1, done, done && index === count - 1 && g.kind === 'make' ? picks : undefined)
          }
        >
          {done ? (index === count - 1 ? 'Завершить' : 'Дальше') : 'Пропустить'}
          <ArrowRight />
        </button>
      </footer>
      <dialog ref={modal} className="sg-rest" aria-label="Пауза" onCancel={() => pause(false)}>
        <h2>Можно отдохнуть</h2>
        <p>Вернись к игре, когда захочешь.</p>
        <label>
          <input type="checkbox" checked={still} disabled={system} onChange={() => freeze(!still)} /> Без
          анимации
        </label>
        <label>
          <input type="checkbox" checked={easy} onChange={() => simplify(!easy)} /> Два варианта в
          заданиях на выбор
        </label>
        <button onClick={() => pause(false)}>
          Продолжить
          <ArrowRight />
        </button>
        <button onClick={close}>Все игры</button>
      </dialog>
    </div>
  )
}
