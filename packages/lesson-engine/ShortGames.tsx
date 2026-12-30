import { flushSync } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CirclePause,
  Eye,
  EyeOff,
  Film,
  Lightbulb,
  RotateCcw,
  Volume2,
  Undo2,
  Pause,
} from 'lucide-react'
import type { WorldId } from '../../content/lessons/library'
import { cartoons } from '../../content/lessons/cartoons'
import Cartoon from './Cartoon'
import {
  arrows,
  completeGame,
  type Game,
  guidedMove,
  label,
  menu,
  nextChoices,
  packs,
  shortRoutes,
  storyRoutes,
  phrases,
  position,
} from '../../content/lessons/shortGames'
import Guide from '../character-system/Guide'
import IslandGreeting from '../character-system/IslandGreeting'
import ReefFish from './ReefFish'
import GameLength, { type LengthChoice } from './GameLength'
import { GameSteps, PointingHand } from './GameSteps'
import { guideNames, guidePics, type GuideGesture } from '../character-system/guideData'
import { worldPics, isletPic } from '../character-system/worlds'
import { type Preferences, qualityLevel } from './preferences'
import { useNarration } from './Narration'
import AAC, { Help } from './AAC'
import Picture from './GamePicture'
import { duets } from '../../content/lessons/duets'
import Duet from './Duet'
import './short-games.css'
import './story-games.css'
import './game-steps.css'

const topics = Object.keys(packs) as WorldId[]
function Postcard({
  world,
  stamps,
  animate = false,
}: {
  world: WorldId
  stamps: string[]
  animate?: boolean
}) {
  const hero = packs[world].hero
  const [settled, settle] = useState(false)
  useEffect(() => {
    if (!animate) return
    const end = window.setTimeout(() => settle(true), 2300)
    return () => window.clearTimeout(end)
  }, [animate])
  return (
    <div
      className="sg-postcard"
      data-world={world}
      data-animate={animate}
      style={{ backgroundImage: 'url(' + worldPics[world] + ')' }}
      role="img"
      aria-label={
        'Моя открытка. ' +
        guideNames[hero] +
        '. ' +
        stamps.length +
        ' из 3. ' +
        stamps.map(label).join(', ')
      }
    >
      {animate ? (
        <span className="sg-signature">
          <Guide id={hero} gesture="goodbye" paused={settled} />
        </span>
      ) : (
        <img src={guidePics[hero]} alt="" />
      )}
      {[0, 1, 2].map((i) => (
        <div key={i} data-full={!!stamps[i]} data-sticker={stamps[i]}>
          {stamps[i] ? <Picture name={stamps[i]} /> : i + 1}
        </div>
      ))}
    </div>
  )
}
type Props = LengthChoice & {
  prefs: Preferences
  system: boolean
  start?: WorldId
  exit: () => void
  family?: (world: WorldId) => void
}
type Attempt = { picks: string[]; hint: boolean; covered: boolean }
const empty: Attempt = { picks: [], hint: false, covered: false }

export default function ShortGames({
  length,
  setLength,
  prefs,
  system,
  start,
  exit,
  family,
}: Props) {
  const [topic, open] = useState(start)
  const [index, go] = useState(0)
  const [still, freeze] = useState(
    prefs.quiet || prefs.gentle || prefs.still || qualityLevel(prefs) === 'minimal',
  )
  const [easy, simplify] = useState(prefs.simple)
  const [narrate, readAloud] = useState(prefs.narrate)
  const pack = topic && packs[topic]
  const duet = length === 2
  const film = length === 1 || duet
  const [paused, pause] = useState(false)
  const [sound, setSound] = useState(
    () =>
      prefs.narrate ||
      (!family && !start && !still && !system && prefs.effects && prefs.theme === 'normal'),
  )
  const story = length === 4
  const count = length
  const games =
    !topic || duet
      ? []
      : film
        ? [cartoons[topic].game]
        : (story ? storyRoutes[topic] : packs[topic]).games
  const route = length === 3 && topic ? shortRoutes[topic] : games.map((_, i) => i)
  // Keep only this visit. A different game or a replay always starts with an empty board.
  const [attempts, save] = useState<Record<number, Attempt>>({})
  const attempt = attempts[index] ?? empty
  const finish = games[route[count - 1]]
  const last = attempts[count - 1]?.picks ?? []
  const creation = finish?.kind === 'make' && completeGame(finish, last) ? last : []
  function restart() {
    pause(false)
    save({})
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
  const fixedFrames = system || (duet && (!prefs.effects || prefs.theme !== 'normal'))
  const menuProps = {
    prefs: { ...prefs, narrate: duet ? sound : narrate },
    readAloud: duet ? setSound : readAloud,
    close: back,
    easy,
    simplify,
    still: still || fixedFrames,
    system: fixedFrames,
    freeze,
  }
  const animatedEnding =
    !still &&
    !system &&
    prefs.effects &&
    prefs.theme === 'normal' &&
    !prefs.magnify &&
    qualityLevel(prefs) !== 'low' &&
    topic !== 'calm'
  return (
    <main
      className="sg"
      data-film={film}
      data-duet={duet}
      onKeyDown={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
      }}
      data-theme={prefs.theme}
      data-large={prefs.large || prefs.magnify}
      data-quiet={system || still || !prefs.effects || prefs.theme !== 'normal'}
    >
      <header className="sg-top">
        <button onClick={family && start && duet ? exit : back}>
          <ArrowLeft />
          {family && start && duet ? 'Домой' : pack ? (film ? 'Мультики' : 'Все игры') : 'Назад'}
        </button>
        <strong>
          {film
            ? topic
              ? duet
                ? duets[topic].title
                : cartoons[topic].title
              : 'Мультики'
            : topic && story
              ? storyRoutes[topic].name
              : (pack?.name ?? 'Игры по шагам')}
        </strong>
        {!pack && (
          <div className="mm-lesson theatre-aac">
            <Help {...voice} />
            <AAC {...voice} />
          </div>
        )}
        {pack && !film && (
          <span className="sg-number">
            {Math.min(index + 1, count)} из {count}
          </span>
        )}
      </header>
      {!pack ? (
        <section className="sg-lobby">
          {film ? (
            <>
              <h1 className="duet-tabs" ref={heading} tabIndex={-1}>
                <button aria-pressed={!duet} onClick={() => setLength(1)}>
                  Смотри и повторяй
                </button>
                <button aria-pressed={duet} onClick={() => setLength(2)}>
                  Помоги героям
                </button>
              </h1>
              {duet ? (
                <div className="duet-invite">
                  <p>Выбери историю. Друзья ждут твоей помощи!</p>
                  <label>
                    <input type="checkbox" checked={sound} onChange={() => setSound(!sound)} /> С
                    голосом
                  </label>
                </div>
              ) : (
                <p className="sg-invite">Герой покажет, а потом твой ход!</p>
              )}
            </>
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1}>
                Во что поиграем?
              </h1>
              <label className="sg-plan">
                Длина игры <GameLength length={length} setLength={setLength} />
              </label>
              <p className="sg-invite">
                {story
                  ? 'Четыре шага. В конце сделаем открытку!'
                  : 'Выбери «История», чтобы сделать открытку вместе с героем.'}
              </p>
            </>
          )}
          <div className="sg-shelf">
            {topics.map((key) => {
              const set = duet
                ? {
                    name: duets[key].title,
                    intro: guideNames[packs[key].hero] + ' и ' + guideNames[duets[key].guest],
                  }
                : film
                  ? { name: cartoons[key].title, intro: guideNames[packs[key].hero] }
                  : story
                    ? storyRoutes[key]
                    : packs[key]
              return (
                <button key={key} onClick={() => open(key)} aria-label={set.name}>
                  <span className="sg-cover">
                    {duet ? (
                      [packs[key].hero, duets[key].guest].map((id) => (
                        <img key={id} src={guidePics[id]} alt="" />
                      ))
                    ) : (
                      <img src={isletPic(key)} alt="" />
                    )}
                  </span>
                  <span>
                    <strong>{set.name}</strong>
                    <small>{'intro' in set ? set.intro : set.topic}</small>
                  </span>
                  {film ? <Film /> : <ChevronRight />}
                </button>
              )
            })}
          </div>
          <p className="sg-note">
            {duet
              ? '12 мультуроков. В каждом две просьбы.'
              : film
                ? '12 мультиков с заданиями.'
                : '144 задания для тренировки.'}{' '}
            {!family && 'Ответы не записываются в дневник.'}
          </p>
        </section>
      ) : duet ? (
        <div className="sg-play duet-play" data-paused={paused}>
          <GameMenu {...menuProps} paused={paused} pause={pause} film />
          <Duet
            world={topic!}
            onFinish={family}
            prefs={menuProps.prefs}
            readAloud={setSound}
            paused={paused}
            pause={pause}
            still={menuProps.still}
            easy={easy}
            close={back}
          />
        </div>
      ) : index >= count ? (
        <section className="sg-finish">
          {story && creation.length ? (
            <Postcard world={topic!} stamps={creation} animate={animatedEnding} />
          ) : (
            <IslandGreeting world={topic!} goodbye animate={animatedEnding} />
          )}
          <h1 ref={heading} tabIndex={-1}>
            {film
              ? completeGame(finish, last)
                ? 'Получилось!'
                : 'До встречи!'
              : story && creation.length
                ? 'Моя открытка'
                : 'Конец игры'}
          </h1>
          {!story && creation.length > 0 && (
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
            {film ? 'Другой мультик' : 'Выбрать игру'}
            <ArrowRight />
          </button>
        </section>
      ) : (
        <Round
          key={topic + String(index)}
          topic={topic!}
          {...menuProps}
          index={index}
          gameIndex={route[index]}
          games={route.map((i) => games[i])}
          completed={route.map((i, j) => completeGame(games[i], attempts[j]?.picks ?? []))}
          attempt={attempt}
          update={(change) =>
            save((all) => ({
              ...all,
              [index]: { ...(all[index] ?? empty), ...change },
            }))
          }
          jump={go}
        />
      )}
    </main>
  )
}
type RoundProps = Pick<Props, 'prefs' | 'system'> & {
  topic: WorldId
  index: number
  gameIndex: number
  games: Game[]
  completed: boolean[]
  attempt: Attempt
  update: (change: Partial<Attempt>) => void
  readAloud: (v: boolean) => void
  easy: boolean
  still: boolean
  simplify: (v: boolean) => void
  freeze: (v: boolean) => void
  close: () => void
  jump: (i: number) => void
}
function Round({
  topic,
  index,
  gameIndex,
  games,
  completed,
  attempt,
  update,
  readAloud,
  prefs,
  easy,
  still,
  system,
  freeze,
  simplify,
  close,
  jump,
}: RoundProps) {
  const pack = packs[topic]
  const count = games.length
  const g = games[index]
  const [watching, watch] = useState(count === 1)
  const film = cartoons[topic]
  const hunt = g.kind === 'find'
  const pairs = g.kind === 'pairs'
  const decorating = count === 4 && g.kind === 'make'
  const quiet = still || !prefs.effects || prefs.theme !== 'normal'
  const { picks, hint, covered } = attempt
  const [lastCell, depart] = useState<number>()
  const [paused, pause] = useState(false)
  const [miss, retry] = useState('')
  const again = !!miss
  const title = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const suggested = useRef<HTMLButtonElement>(null)
  const followWithKeyboard = useRef(false)
  const path = g.kind === 'path'
  const free = g.kind === 'make' || g.kind === 'choice'
  const done = completeGame(g, picks)
  const accepted = nextChoices(g, picks)
  const options = menu(g, gameIndex, easy, picks)
  const tip = hint ? guidedMove(g, picks, options) : undefined
  const location = path ? position(g, picks) : 0
  const objective = path
    ? 'Рыбка в клетке ' + (location + 1) + '. Звезда в клетке ' + (Number(g.cue[1]) + 1) + '.'
    : covered
      ? ''
      : g.cue.map(label).join('. ')
  function feedback() {
    if (done) {
      if (g.kind === 'choice') return picks[0]
      if (free) return 'Готово!'
      return path ? 'Рыбка у звезды!' : 'Получилось!'
    }
    if (tip) return tip.line
    if (again)
      return pairs
        ? 'Первая карточка остаётся. Найди такую же.'
        : 'Можно попробовать ещё. ' + g.hint
    if (pairs) return 'Найдено пар: ' + Math.floor(picks.length / 2) + ' из ' + g.length / 2
    if (hunt) return 'Найдено: ' + picks.length + ' из ' + g.length
    if (free) return 'Тут можно выбрать по-своему.'
    if (path) return 'Один шаг — одна стрелка.'
    if (g.kind === 'group') return 'Выбирай в любом порядке.'
    if (g.kind === 'memory') return 'Когда захочешь, закрой образец.'
    return ''
  }
  const note = feedback()
  const speech = done || tip ? note : again ? g.hint : g.prompt
  const audio = useNarration(speech, paused || watching, prefs, undefined, tip ? picks.length : 0)
  function reset() {
    depart(undefined)
    update(empty)
    retry('')
    title.current?.focus()
  }
  function select(value: string) {
    if (done) return
    if (!accepted.includes(value)) {
      retry(value)
      return
    }
    if (path) depart(location)
    const nextPicks = [...picks, value]
    update({ picks: nextPicks, hint: hint && !completeGame(g, nextPicks) })
    retry('')
  }
  useEffect(() => {
    title.current?.focus()
  }, [watching])
  useEffect(() => {
    if (done) next.current?.focus({ preventScroll: true })
    else if (followWithKeyboard.current && hint) suggested.current?.focus()
  }, [done, hint, picks, watching])
  const imageRow =
    g.kind !== 'choice' && g.kind !== 'pick' && !path && !hunt && !pairs && !decorating
  const last = picks.at(-1)
  const souvenir = last && (pairs ? g.cue[Number(last)] : path ? 'fish' : last)
  function reaction(): GuideGesture {
    if (done) return 'happy'
    if (hint) return 'point_right'
    if (again) return 'think'
    if (picks.length) return picks.length % 2 ? 'give_hint' : 'point_right'
    if (audio.speaking) return 'talk'
    return index === 0 ? 'wave' : 'idle'
  }
  return (
    <div className="sg-play" data-kind={g.kind} data-paused={paused} data-world={topic}>
      <GameMenu
        {...{ prefs, system, readAloud, easy, still, simplify, freeze, close, paused, pause }}
        film={count === 1}
      >
        {!watching && g === film.game && (
          <button className="sg-replay" onClick={() => watch(true)}>
            <Film />
            {count === 1 ? 'Показать ещё' : 'Мультик'}
          </button>
        )}
        {!watching && count > 1 && (
          <GameSteps games={games} index={index} completed={completed} jump={jump} />
        )}
      </GameMenu>
      {watching ? (
        <Cartoon
          world={topic}
          prefs={prefs}
          still={quiet}
          paused={paused}
          pause={pause}
          readAloud={readAloud}
          handOver={() => watch(false)}
        />
      ) : (
        <>
          <section className="sg-game">
            <aside
              className="sg-guide"
              style={{ backgroundImage: 'url(' + worldPics[topic] + ')' }}
            >
              <Guide
                id={pack.hero}
                gesture={reaction()}
                speaking={audio.speaking}
                speechWord={audio.word}
                paused={paused}
                still={quiet}
              />
              <span>{guideNames[pack.hero]}</span>
              {souvenir && !phrases.has(souvenir) && !again && (
                <div className="sg-souvenir" key={picks.length} aria-hidden="true">
                  <Picture name={souvenir} />
                </div>
              )}
            </aside>
            <div className="sg-work">
              <h1 ref={title} tabIndex={-1}>
                {g.prompt}
              </h1>
              {decorating ? (
                <Postcard world={topic} stamps={picks} />
              ) : pairs ? null : path ? (
                <div
                  className="sg-sea"
                  role="img"
                  aria-label={
                    objective +
                    (Number(g.cue[2]) >= 0 ? ' Камень в клетке ' + (Number(g.cue[2]) + 1) : '')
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
                    <div
                      className="sg-cue"
                      aria-label={covered ? 'Образец закрыт' : objective}
                      role="img"
                    >
                      {g.cue.map((key, i) => (
                        <Picture name={covered ? '?' : key} key={i} />
                      ))}
                    </div>
                  )}
                  {g.kind === 'memory' && (
                    <button
                      className="sg-cover-toggle"
                      aria-pressed={covered}
                      onClick={() => update({ covered: !covered, hint: false })}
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
                        'Собрано ' +
                        picks.length +
                        ' из ' +
                        g.length +
                        '. ' +
                        picks.map(label).join(', ')
                      }
                    >
                      {Array.from({ length: g.length }, (_, i) => (
                        <div
                          data-full={!!picks[i]}
                          data-next-slot={!!tip && i === picks.length}
                          key={i}
                        >
                          {picks[i] ? <Picture name={picks[i]} /> : i + 1}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div
                className={'sg-options' + (hunt ? ' sg-search' : pairs ? ' sg-pairs' : '')}
                data-path={path}
                style={hunt ? { backgroundImage: 'url(' + worldPics[topic] + ')' } : undefined}
              >
                {options.map((value) => {
                  const selected =
                    picks.includes(value) &&
                    (hunt ||
                      pairs ||
                      g.kind === 'group' ||
                      g.kind === 'pick' ||
                      g.kind === 'choice')
                  const face = pairs ? g.cue[Number(value)] : value
                  const hidden = pairs && !selected && !hint && miss !== value
                  const matched =
                    selected && (!pairs || picks.indexOf(value) < picks.length - (picks.length % 2))
                  const forward = path ? arrows.indexOf(value) + 1 : undefined
                  return (
                    <button
                      type="button"
                      key={value}
                      className="sg-card"
                      ref={tip?.value === value ? suggested : undefined}
                      data-option={value}
                      data-dir={forward}
                      aria-label={
                        pairs
                          ? 'Карточка ' + (Number(value) + 1) + (hidden ? '' : '. ' + label(face))
                          : label(value)
                      }
                      data-hidden={hidden}
                      data-hint={tip?.value === value}
                      data-picked={matched}
                      disabled={done || selected || (path && !accepted.includes(value))}
                      onClick={(event) => {
                        followWithKeyboard.current = event.detail === 0
                        select(value)
                      }}
                    >
                      <Picture
                        key={hidden ? 'back' : face}
                        name={hidden ? '?' : face}
                        caption={!path && !hunt && !pairs}
                      />
                      {matched && <Check className="sg-check" />}
                      {pairs && tip && !selected && (
                        <span className="sg-pair-number" aria-hidden="true">
                          {Number(value) + 1}
                        </span>
                      )}
                      {tip?.value === value && <PointingHand key={picks.length} />}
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
                aria-pressed={hint}
                onClick={(event) => {
                  followWithKeyboard.current = event.detail === 0
                  update({ hint: !hint, covered: false })
                  retry('')
                }}
              >
                <Lightbulb />
                {hint ? 'Скрыть' : 'Подсказка'}
              </button>
            )}
            {picks.length > 0 && (imageRow || path || pairs || decorating || hunt) && (
              <button
                onClick={() => {
                  if (path) depart(location)
                  update({
                    picks: picks.slice(0, pairs && picks.length % 2 === 0 ? -2 : -1),
                    hint: false,
                  })
                  retry('')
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
            <button ref={next} data-next={done} onClick={() => jump(index + 1)}>
              {done ? (index === count - 1 ? 'Завершить' : 'Дальше') : 'Пропустить'}
              <ArrowRight />
            </button>
          </footer>
        </>
      )}
    </div>
  )
}
type MenuProps = Pick<
  RoundProps,
  'prefs' | 'system' | 'readAloud' | 'easy' | 'still' | 'simplify' | 'freeze' | 'close'
> & {
  paused: boolean
  pause: (v: boolean) => void
  film: boolean
  children?: React.ReactNode
}
function GameMenu({
  prefs,
  system,
  readAloud,
  easy,
  still,
  simplify,
  freeze,
  close,
  paused,
  pause,
  film,
  children,
}: MenuProps) {
  const modal = useRef<HTMLDialogElement>(null)
  const voice = { rate: prefs.rate, volume: prefs.volume, voice: prefs.voice }
  useEffect(() => {
    if (paused) modal.current?.showModal()
    else modal.current?.close()
  }, [paused])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        pause(true)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [pause])
  return (
    <>
      <div className="sg-menu">
        <button onClick={() => pause(true)}>
          <CirclePause />
          Пауза
        </button>
        <div className="mm-lesson theatre-aac">
          <Help {...voice} pause={() => pause(true)} />
          <AAC {...voice} onOpen={() => flushSync(() => pause(true))} />
        </div>
        {children}
      </div>
      <dialog ref={modal} className="sg-rest" aria-label="Пауза" onCancel={() => pause(false)}>
        <h2>Можно отдохнуть</h2>
        <p>Вернись к игре, когда захочешь.</p>
        <label>
          <input
            type="checkbox"
            checked={prefs.narrate}
            onChange={() => readAloud(!prefs.narrate)}
          />{' '}
          Читать задания и подсказки вслух
        </label>
        <label>
          <input
            type="checkbox"
            checked={still}
            disabled={system}
            onChange={() => freeze(!still)}
          />{' '}
          Без анимации
        </label>
        <label>
          <input type="checkbox" checked={easy} onChange={() => simplify(!easy)} /> Два варианта в
          заданиях на выбор
        </label>
        <button onClick={() => pause(false)}>
          Продолжить
          <ArrowRight />
        </button>
        <button onClick={close}>{film ? 'Мультики' : 'Все игры'}</button>
      </dialog>
    </>
  )
}
