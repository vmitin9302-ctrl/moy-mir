import { useNarration, NarrationSettings } from './Narration'
import { classicLine, joinSentences, lessonNote } from '../../content/lessons/lessonLines'
import { LessonModel } from './LessonModel'
import { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  Check,
  Lightbulb,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  ShoppingBasket,
  Volume2,
  X,
  StepForward,
} from 'lucide-react'
import Farm from '../character-system/Farm'
import { harvest } from '../../content/lessons/harvest'
import { answer, complete, course, restore, start } from './engine'
import { names, Produce } from './Produce'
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
import './lesson.css'

type Props = {
  home: boolean
  progressKey: string
  preferencesKey?: string
  onExit: () => void
  onFinish: () => void
}
export default function Lesson(props: Props) {
  const profile = preferencesStorageKey(props.home, props.preferencesKey || props.progressKey)
  return <Session key={JSON.stringify([profile, props.progressKey])} {...props} profile={profile} />
}

function Session({ home, progressKey, profile, onExit, onFinish }: Props & { profile: string }) {
  const scenes = course(harvest, home)
  const key = ['mm', harvest.id, harvest.version, home ? 'home' : 'school', progressKey].join(':')
  const [p, set] = useState(() => {
    try {
      return restore(scenes, localStorage.getItem(key))
    } catch {
      return start()
    }
  })
  const s = scenes[p.index]
  const done = complete(s, p.picked)
  const [note, tell] = useState('')
  const [paused, pause] = useState(false)
  const [preferences, setPreferences] = useState(() => loadPreferences(profile))
  const [unsaved, setUnsaved] = useState(false)
  const [motion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reducedBySystem, setReducedBySystem] = useState(motion.matches)
  const { large, simple, rate } = preferences
  const difficulty = useDifficulty(profile)
  function example(i: number) {
    if (done || difficulty.level !== 'guided' || !('items' in s)) return false
    if (s.kind === 'pair' && !p.picked.length)
      return s.items.indexOf(s.items[i]) === i && s.items.lastIndexOf(s.items[i]) !== i
    return answer(s, p, i) !== p
  }
  const quiet = reducedBySystem || preferences.quiet
  function changePreferences(change: Partial<Preferences>) {
    const next = { ...preferences, ...change }
    setPreferences(next)
    setUnsaved(!savePreferences(profile, next))
  }
  useEffect(() => {
    const update = () => setReducedBySystem(motion.matches)
    motion.addEventListener('change', update)
    update()
    return () => motion.removeEventListener('change', update)
  }, [motion])
  const [full, setFull] = useState(!!document.fullscreenElement)
  const [storageError, warn] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const instruction =
    s.kind === 'sort' && !done ? names[s.items[p.picked.length]] + '. ' + s.text : s.text
  const message = note || (done && 'items' in s ? s.praise : instruction)

  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => {
      document.removeEventListener('fullscreenchange', update)
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(p))
    } catch {
      warn(true)
    }
  }, [key, p])
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [p.index])
  useEffect(() => {
    if (done && p.picked.length) nextButton.current?.focus({ preventScroll: true })
  }, [done, p])
  useEffect(() => {
    if (paused) {
      dialog.current?.showModal()
    } else dialog.current?.close()
  }, [paused])

  const line = classicLine(harvest.id, s.title, instruction, s.kind === 'intro')
  const replay =
    s.kind === 'end' ? joinSentences(line, lessonNote(harvest.id, false, true, home)) : line
  const audio = useNarration(
    note || (done && 'items' in s ? s.praise : replay),
    paused,
    preferences,
    note.startsWith('Тоша') ? 'tractor' : 'fox',
  )
  function choose(n: number) {
    const next = answer(s, p, n)
    if (p === next) {
      if (s.kind === 'pair') set(start(p.index))
      tell('Попробуем ещё раз. ' + (difficulty.level === 'challenge' && !simple ? '' : s.hint))
    } else {
      tell('')
      set(next)
    }
  }
  function go(i: number) {
    tell('')
    set(start(i))
    pause(false)
  }
  function leave(finish: boolean) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    if (finish) {
      try {
        localStorage.removeItem(key)
      } catch {
        warn(true)
      }
      onFinish()
    } else onExit()
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      tell('Полный экран недоступен в этом браузере.')
    }
  }
  return (
    <section
      data-board={preferences.board}
      data-theme={preferences.theme}
      className={
        'mm-lesson' +
        (quiet ||
        preferences.gentle ||
        preferences.theme !== 'normal' ||
        preferences.flat ||
        preferences.quality === 'minimal'
          ? ' mm-quiet'
          : '') +
        (large ? ' mm-large' : '')
      }
      aria-label={harvest.title}
    >
      <div className="mm-bar">
        <button aria-label="Пауза и настройки" onClick={() => pause(true)}>
          <Pause />
          <span>Пауза</span>
        </button>
        <Help
          pause={() => pause(true)}
          rate={rate}
          volume={preferences.volume}
          voice={preferences.voice}
        />
        <div
          className="mm-track"
          role="progressbar"
          aria-label="Сцена"
          aria-valuenow={p.index + 1}
          aria-valuemin={1}
          aria-valuemax={scenes.length}
        >
          {scenes.map((v, i) => (
            <i key={v.id} className={i <= p.index ? 'mm-on' : ''} />
          ))}
          <b>
            {p.index + 1} / {scenes.length}
          </b>
        </div>
        <button aria-label="Повторить задание" onClick={() => go(p.index)}>
          <RotateCcw />
        </button>
        {document.fullscreenEnabled && (
          <button aria-label={full ? 'Свернуть' : 'Полный экран'} onClick={fullscreen}>
            {full ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      <div
        data-step={s.id}
        data-large={preferences.magnify}
        className={'mm-stage ' + (done && !('items' in s) ? 'mm-story' : '')}
      >
        <Farm
          prefs={preferences}
          picked={p.picked}
          scene={s.id}
          speechWord={audio.word}
          speaking={audio.speaking ? (note.startsWith('Тоша') ? 'tractor' : 'fox') : null}
          mood={done && 'items' in s ? 'success' : note ? 'hint' : 'neutral'}
          paused={paused}
          reduced={quiet || preferences.theme !== 'normal'}
          onHero={(hero) =>
            tell(
              harvest.heroes[hero] +
                ': ' +
                (s.kind === 'intro' || s.kind === 'end' ? s.praise : s.hint),
            )
          }
        />
        <div className="mm-paper">
          <div key={s.id} className="farm-prompt">
            <h1 tabIndex={-1} ref={heading}>
              {s.title}
            </h1>
            {s.kind === 'intro' && <LessonModel id={harvest.id} />}
            {note && 'items' in s && !done && <div className="mm-task">{instruction}</div>}
            <div role="status" className={done && 'items' in s ? 'mm-good' : ''}>
              {message}
            </div>
            {s.kind === 'end' && <LessonModel id={harvest.id} home={home} closing />}
            {(simple || difficulty.level === 'guided') && !done && !note && <small>{s.hint}</small>}
          </div>
          {s.kind === 'sort' ? (
            <>
              <div className="mm-line">
                <Produce item={s.items[Math.min(p.picked.length, s.items.length - 1)]} />
                <b>
                  {p.picked.length} из {s.items.length}
                </b>
              </div>
              <div className="mm-line">
                {s.groups.map((g, i) => (
                  <button
                    disabled={done}
                    key={g}
                    data-example={example(i)}
                    onClick={() => choose(i)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </>
          ) : (
            'items' in s && (
              <>
                <div className="mm-line">
                  {s.items.map((item, i) => {
                    const selected = p.picked.includes(i)
                    const label =
                      s.kind === 'count'
                        ? 'Яблоко ' + (i + 1)
                        : names[item] +
                          (s.kind === 'pair' && s.items.filter((v) => item === v).length > 1
                            ? ' ' + (i + 1)
                            : '')
                    return (
                      <button
                        className="mm-tile"
                        data-fruit={i}
                        data-example={example(i)}
                        key={i}
                        disabled={done || selected}
                        aria-pressed={selected}
                        aria-label={label}
                        onClick={() => choose(i)}
                      >
                        <Produce item={item} />
                        {selected && <Check />}
                      </button>
                    )
                  })}
                </div>
                {s.kind === 'count' && (
                  <div className="mm-line mm-basket" role="status">
                    <ShoppingBasket />
                    {p.picked.length} из {s.items.length}
                    {p.picked.map((i) => (
                      <Produce item={s.items[i]} key={i} />
                    ))}
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
      {storageError && <div role="alert">Браузер не сохраняет ход занятия.</div>}
      {(audio.failed || (preferences.narrate && !audio.selected)) && (
        <small role="alert">Озвучка недоступна. Проверьте русский голос на устройстве.</small>
      )}
      <div className="mm-bar mm-bottom">
        <button
          aria-label={audio.speaking ? 'Остановить озвучку' : 'Повторить инструкцию'}
          onClick={audio.speaking ? audio.stop : () => audio.replay(replay)}
        >
          {audio.speaking ? <Pause /> : <Volume2 />}
          <span>{audio.speaking ? 'Стоп' : 'Слушать'}</span>
        </button>
        <button aria-label="Помоги мне" onClick={() => tell(s.hint)}>
          <Lightbulb />
          <span>Помоги мне</span>
        </button>
        {s.kind === 'break' && (
          <button aria-label="Пропустить" onClick={() => go(p.index + 1)}>
            <StepForward />
            <span>Пропустить</span>
          </button>
        )}
        <button
          ref={nextButton}
          title={s.kind === 'intro' ? 'Пропустить вступление' : undefined}
          className="mm-primary"
          disabled={!done}
          onClick={() => (s.kind === 'end' ? leave(true) : go(p.index + 1))}
        >
          {s.kind === 'end' ? 'Завершить' : 'Дальше'}
          <ArrowRight />
        </button>
      </div>
      <dialog ref={dialog} aria-label="Пауза" onCancel={() => pause(false)}>
        <div className="mm-menu">
          <strong>Пауза</strong>
          <Difficulty {...difficulty} />
          <NarrationSettings farm audio={audio} prefs={preferences} change={changePreferences} />
          <Graphics prefs={preferences} change={changePreferences} />
          <Board
            left={preferences.boardLeft}
            changeLeft={(boardLeft) => changePreferences({ boardLeft })}
            enabled={preferences.board}
            change={(board) => changePreferences({ board })}
          />
          <AAC volume={preferences.volume} voice={preferences.voice} rate={rate} />
          <label>
            <input
              type="checkbox"
              checked={quiet}
              disabled={reducedBySystem}
              onChange={() => changePreferences({ quiet: !quiet })}
            />
            Без анимации
          </label>
          {reducedBySystem && <small>Уменьшение движения включено на устройстве.</small>}
          <label>
            <input
              type="checkbox"
              checked={large}
              onChange={() => changePreferences({ large: !large })}
            />
            Крупный текст
          </label>
          <label>
            <input
              type="checkbox"
              checked={simple}
              onChange={() => changePreferences({ simple: !simple })}
            />
            Всегда показывать подсказки
          </label>
          <label>
            Скорость речи
            <select
              value={rate}
              onChange={(e) => changePreferences({ rate: Number(e.target.value) })}
            >
              <option value="0.65">Медленно</option>
              <option value="0.9">Обычно</option>
              <option value="1.1">Быстрее</option>
            </select>
          </label>
          {unsaved && (
            <small role="alert">
              Настройки действуют только в этом занятии. Браузер не сохранил их.
            </small>
          )}
          {!home && (
            <label>
              Сцена
              <select value={p.index} onChange={(e) => go(Number(e.target.value))}>
                {scenes.map((scene, i) => (
                  <option key={scene.id} value={i}>
                    {i + 1}. {scene.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="mm-primary" onClick={() => pause(false)}>
            <Play />
            Продолжить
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
