import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lightbulb,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Undo2,
  Volume2,
  X,
} from 'lucide-react'
import { heroes, library, type LibraryItem } from '../../content/lessons/library'
import { stories } from '../../content/lessons/stories'
import { Token, Sides, illustrated } from './PilotTokens'
import {
  joinSentences,
  lessonNote,
  promptLine,
  sayToken,
  spot,
} from '../../content/lessons/lessonLines'
import { LessonModel } from './LessonModel'
import type { Step } from '../../content/lessons/steps'
import PilotWorld from '../character-system/PilotWorld'
import { useNarration, NarrationSettings } from './Narration'
import {
  loadPreferences,
  preferencesStorageKey,
  savePreferences,
  type Preferences,
} from './preferences'
import Graphics from './Graphics'
import Board from './Board'
import AAC, { Help } from './AAC'
import Difficulty, { useDifficulty } from './Difficulty'
import {
  fresh,
  restore,
  tap,
  complete,
  arrangement,
  possible,
  program,
  position,
  trailCells,
  type State,
} from './pilot'
import './lesson.css'
import './pilot.css'

type Props = {
  id: string
  home: boolean
  onExit: () => void
  onFinish: () => void
  progressKey: string
  preferencesKey: string
}
export default function PilotLesson(props: Props) {
  const { id, home, progressKey, preferencesKey } = props
  const lesson = library.find((item) => item.id === id && item.draft)
  if (!lesson || !Object.hasOwn(stories, id))
    return (
      <section className="mm-lesson">
        <h1>Урок недоступен</h1>
        <button onClick={props.onExit}>Выйти из урока</button>
      </section>
    )
  const storage = ['mm', id, 'pilot1', home ? 'home' : 'school', progressKey].join(':')
  return (
    <Session
      {...props}
      key={JSON.stringify([storage, preferencesKey])}
      lesson={lesson}
      storage={storage}
      steps={program(stories[id], home)}
    />
  )
}

function Cue({
  id,
  s,
  p,
  hidden,
  select,
}: {
  id: string
  s: Step
  p: State
  hidden: boolean
  select: (value: string) => void
}) {
  // Keep columns aligned, including when the text is enlarged.
  if (s.cue.every((row) => /^[123?] [123?] [123?]$/.test(row))) {
    let slot = 0
    return (
      <div className="pi-matrix" role="table" aria-label="Числовая таблица">
        {s.cue.map((row, r) => (
          <div role="row" key={r}>
            {row.split(' ').map((value, k) => {
              const index = value === '?' ? slot++ : -1
              const digit = index < 0 ? value : (p.picks[index] ?? '?')
              return (
                <span
                  key={k}
                  role="cell"
                  data-slot={index >= 0}
                  data-current={index === p.picks.length}
                  aria-label={digit === '?' ? 'Пропуск' : digit}
                >
                  {digit}
                </span>
              )
            })}
          </div>
        ))}
      </div>
    )
  }
  if (s.kind === 'grid') {
    const cell = position(s, p)
    if (id === 'trail') {
      const marks = trailCells(s)
      return (
        <div className="pi-grid pi-trail" role="group" aria-label={'Дорожка. Сейчас ' + spot(cell)}>
          {Array.from({ length: 9 }, (_, i) => {
            const index = marks.indexOf(i)
            if (i === cell)
              return (
                <span key={i} data-current="true">
                  <Token text="●" />
                </span>
              )
            if (index < p.picks.length)
              return (
                <span key={i} data-visited={index >= 0}>
                  {index >= 0 && <Check aria-hidden />}
                </span>
              )
            return (
              <button
                key={i}
                data-marker={index + 1}
                aria-label={'Метка ' + (index + 1) + ', ' + spot(i)}
                disabled={index !== p.picks.length}
                onClick={() => select(s.answers[index])}
              >
                {i === +s.cue[1] ? <Token text="★" /> : index + 1}
              </button>
            )
          })}
        </div>
      )
    }
    return (
      <div
        className="pi-grid"
        role="img"
        aria-label={'Сейчас ' + spot(cell) + '. Цель — ' + spot(+s.cue[1])}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} data-current={cell === i}>
            {cell === i ? <Token text="●" /> : i === +s.cue[1] ? <Token text="★" /> : ''}
          </span>
        ))}
      </div>
    )
  }
  return (
    <div className="pi-cue" role="list" aria-label="Образец">
      {s.cue.map((c, i) => (
        <span
          role="listitem"
          key={i}
          data-token={hidden ? '' : c}
          data-current={s.kind === 'match' && p.picks.length === i}
          data-past={s.kind === 'match' && p.picks.length > i}
        >
          {hidden ? (
            '?'
          ) : (
            <>
              {id === 'both' && ['←', '→', '↔'].includes(c) && <Sides code={c} />}
              {c === '?' ? <span aria-label="Пропуск">?</span> : <Token text={c} />}
              {s.kind === 'match' && p.picks[i] && <b> → {p.picks[i]}</b>}
            </>
          )}
        </span>
      ))}
    </div>
  )
}
function Session({
  lesson,
  storage,
  home,
  preferencesKey,
  onExit,
  onFinish,
  steps,
}: Props & { lesson: LibraryItem; storage: string; steps: Step[] }) {
  const [p, set] = useState(() => {
    try {
      return restore(steps, localStorage.getItem(storage))
    } catch {
      return fresh()
    }
  })
  const [paused, pause] = useState(false)
  const round = p.round ?? 0
  const [feedback, tell] = useState('')
  const [error, warn] = useState(false)
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduce, setReduce] = useState(media.matches)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const tiles = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const profile = preferencesStorageKey(home, preferencesKey)
  const [prefs, update] = useState(() => loadPreferences(profile))
  const diff = useDifficulty(profile)
  const guided = diff.level === 'guided'
  const quiet = reduce || prefs.quiet || prefs.gentle || prefs.theme !== 'normal'
  const s = steps[p.index]
  const done = complete(s, p)
  const last = p.index === steps.length - 1
  const memory = s.kind === 'recall'
  const hidden = p.hidden && !done
  const preview = memory && !p.hidden
  const choices = arrangement(s, p, diff.level, round)
  // An isolated picture on just one option would give a misleading cue.
  const uniformArt = choices.every(illustrated)
  const longestWord = Math.max(
    ...choices
      .join(' ')
      .split(/\s+/)
      .map((word) => word.length),
  )
  const wordLimit = choices.length === 3 ? (prefs.large ? 5 : 7) : prefs.large ? 9 : 12
  const praise = last
    ? 'Готово! Спасибо за занятие.'
    : s.answers.length
      ? 'Получилось!'
      : 'Выбор сделан!'
  const autoHint = (prefs.simple || guided) && !preview && !done
  const message = done ? praise : feedback || (autoHint ? s.hint : '')
  const { task, focus, example, line } = promptLine(
    lesson.id,
    s,
    p,
    choices,
    autoHint ? s.hint : '',
  )
  const resultLine = joinSentences(
    s.pages ? p.picks.join(' ') : '',
    praise,
    lessonNote(lesson.id, false, last, home),
  )
  const audio = useNarration(
    done ? resultLine : feedback || line,
    paused,
    prefs,
    lesson.hero === 'tosha' ? 'tractor' : 'fox',
  )
  useEffect(() => {
    const change = () => setReduce(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [media])
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(p))
    } catch {
      warn(true)
    }
  }, [storage, p])
  useEffect(() => {
    if (paused) dialog.current?.showModal()
    else dialog.current?.close()
  }, [paused])
  useEffect(() => {
    if (done) next.current?.focus()
    else heading.current?.focus({ preventScroll: true })
  }, [p.index, done, preview, round])
  useEffect(() => {
    if (!done && p.picks.length && !preview && (s.kind === 'set' || s.pages))
      tiles.current
        ?.querySelector<HTMLButtonElement>('button:enabled')
        ?.focus({ preventScroll: true })
  }, [p.picks.length, done, preview, s])
  function setPref(changes: Partial<Preferences>) {
    const value = { ...prefs, ...changes }
    update(value)
    if (!savePreferences(profile, value)) warn(true)
  }
  function go(index: number) {
    set({ ...fresh(index), round: (round + 1) >>> 0 })
    tell('')
    pause(false)
  }
  function select(tile: string) {
    const result = tap(s, p, tile)
    if (result === p) {
      tell(
        diff.level === 'challenge' && !prefs.simple
          ? 'Попробуем ещё раз.'
          : 'Попробуем ещё раз. ' + s.hint,
      )
      return
    }
    tell('')
    set(result)
  }
  function leave(finish: boolean) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    if (!finish) {
      onExit()
      return
    }
    try {
      localStorage.removeItem(storage)
    } catch {
      warn(true)
    }
    onFinish()
  }
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      tell('Полный экран недоступен.')
    }
  }
  const action = done
    ? last
      ? 'finish'
      : 'success'
    : feedback
      ? 'hint'
      : preview
        ? 'think'
        : !p.index && !p.picks.length
          ? 'hello'
          : 'idle'
  return (
    <section
      className={'mm-lesson pilot' + (prefs.large ? ' mm-large' : '') + (quiet ? ' mm-quiet' : '')}
      data-id={lesson.id}
      data-theme={prefs.theme}
      data-board={prefs.board}
      data-magnify={prefs.magnify}
      aria-label={lesson.title}
    >
      <div className="mm-bar">
        <button aria-label="Пауза и настройки" onClick={() => pause(true)}>
          <Pause />
          <span>Пауза</span>
        </button>
        <Help
          pause={() => pause(true)}
          rate={prefs.rate}
          volume={prefs.volume}
          voice={prefs.voice}
        />
        <div
          className="mm-track"
          role="progressbar"
          aria-label="Сцена"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={p.index + 1}
        >
          {steps.map((_, i) => (
            <i key={i} className={i <= p.index ? 'mm-on' : ''} />
          ))}
          <b>
            {p.index + 1} / {steps.length}
          </b>
        </div>
        <button aria-label="Повторить задание" onClick={() => go(p.index)}>
          <RotateCcw />
        </button>
        {document.fullscreenEnabled && (
          <button aria-label="Полный экран" onClick={full}>
            <Maximize />
          </button>
        )}
      </div>
      <main className="pi-stage" data-kind={s.kind} data-step={p.index}>
        <div className="pi-ribbon">
          {heroes[lesson.hero]} · {lesson.title} <small>Черновик</small>
        </div>
        <div className="pilot-sky">
          <PilotWorld
            world={lesson.worldId}
            hero={lesson.hero}
            action={action}
            paused={paused}
            reduced={quiet}
            prefs={prefs}
            speaking={audio.speaking}
            speechWord={audio.word}
            object={lesson.object}
          />
        </div>
        <div className="pi-card">
          {example && <LessonModel id={lesson.id} />}
          <h1 ref={heading} tabIndex={-1}>
            {task}
          </h1>
          <div className="pi-demo">
            <Cue id={lesson.id} s={s} p={p} hidden={hidden} select={select} />
            {memory && !done && (
              <button
                className="pi-reveal"
                onClick={() => {
                  set({ ...p, hidden: !hidden })
                  tell('')
                }}
              >
                {hidden ? <Eye /> : <EyeOff />}
                {hidden ? 'Посмотреть снова' : 'Спрятать образец'}
              </button>
            )}
          </div>
          {!preview && s.slots > 1 && s.kind !== 'match' && (
            <div className="pi-slots" aria-live="polite" aria-label="Ответ">
              {Array.from({ length: s.slots }, (_, i) => (
                <span key={i} data-filled={!!p.picks[i]}>
                  {p.picks[i] ? <Token text={p.picks[i]} /> : i + 1}
                </span>
              ))}
              {p.picks.length > 0 && (
                <button
                  aria-label="Отменить последний шаг"
                  onClick={() => {
                    tell('')
                    set({ ...p, picks: p.picks.slice(0, -1) })
                  }}
                >
                  <Undo2 />
                </button>
              )}
            </div>
          )}
          {!preview && (
            <div
              ref={tiles}
              className="pi-choices"
              data-wide={longestWord > wordLimit}
              role="group"
              aria-label="Карточки ответа"
            >
              {choices.map((tile) => {
                const picked = p.picks.includes(tile) && (s.kind === 'set' || done)
                return (
                  <button
                    key={tile}
                    data-choice={tile}
                    data-example={guided && s.answers.length > 0 && possible(s, p).includes(tile)}
                    aria-label={sayToken(lesson.id, tile)}
                    disabled={done || picked}
                    data-token={tile}
                    data-picked={picked}
                    onClick={() => select(tile)}
                  >
                    <Token text={tile} showArt={uniformArt} />
                    {picked && <Check />}
                  </button>
                )
              })}
            </div>
          )}
          <div role="status" className={'pi-feedback' + (done ? ' mm-good' : '')}>
            {done && <Check />}
            {message || focus}
          </div>
          {done && last && <LessonModel id={lesson.id} closing home={home} />}
        </div>
      </main>
      {error && <small role="alert">Браузер не сохранил изменения.</small>}
      {(audio.failed || (prefs.narrate && !audio.selected)) && (
        <small role="alert">Проверьте русский голос на устройстве.</small>
      )}
      <div className="mm-bar mm-bottom">
        <button
          aria-label={audio.speaking ? 'Остановить озвучку' : 'Повторить инструкцию'}
          onClick={audio.speaking ? audio.stop : () => audio.replay(done ? resultLine : line)}
        >
          {audio.speaking ? <Pause /> : <Volume2 />}
          <span>{audio.speaking ? 'Стоп' : 'Слушать'}</span>
        </button>
        <button aria-label="Помоги мне" onClick={() => tell(done ? praise : s.hint)}>
          <Lightbulb />
          <span>Помоги мне</span>
        </button>
        <button
          className="mm-primary"
          ref={next}
          disabled={!done}
          onClick={() => (last ? leave(true) : go(p.index + 1))}
        >
          {last ? 'Завершить' : 'Дальше'}
          <ArrowRight />
        </button>
      </div>
      <dialog aria-label="Пауза" ref={dialog} onCancel={() => pause(false)}>
        <div className="mm-menu">
          <strong>Пауза</strong>
          <Difficulty {...diff} />
          <NarrationSettings
            audio={audio}
            prefs={prefs}
            farm={lesson.hero === 'tosha'}
            change={setPref}
          />
          <Board
            left={prefs.boardLeft}
            changeLeft={(boardLeft) => setPref({ boardLeft })}
            enabled={prefs.board}
            change={(board) => setPref({ board })}
          />
          <Graphics prefs={prefs} change={setPref} />
          <AAC volume={prefs.volume} voice={prefs.voice} rate={prefs.rate} />
          <label>
            <input
              type="checkbox"
              checked={prefs.quiet || reduce}
              disabled={reduce}
              onChange={() => setPref({ quiet: !prefs.quiet })}
            />
            Без анимации
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.large}
              onChange={() => setPref({ large: !prefs.large })}
            />
            Крупный текст
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.simple}
              onChange={() => setPref({ simple: !prefs.simple })}
            />
            Всегда показывать подсказки
          </label>
          <label>
            Скорость речи
            <select value={prefs.rate} onChange={(e) => setPref({ rate: Number(e.target.value) })}>
              <option value="0.65">Медленно</option>
              <option value="0.9">Обычно</option>
              <option value="1.1">Быстрее</option>
            </select>
          </label>
          {!home && (
            <label>
              Сцена
              <select value={p.index} onChange={(e) => go(Number(e.target.value))}>
                {steps.map((scene, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {scene.task}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="mm-primary" onClick={() => pause(false)}>
            <Play />
            Продолжить
          </button>
          <button onClick={() => go(0)}>
            <RotateCcw />
            Начать сначала
          </button>
          <button onClick={() => leave(false)}>
            <X />
            Выйти из урока
          </button>
        </div>
      </dialog>
    </section>
  )
}
