import { useNarration, NarrationSettings } from './Narration'
import { classicLine, joinSentences, lessonNote } from '../../content/lessons/lessonLines'
import { LessonModel } from './LessonModel'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  Lightbulb,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react'
import { library } from '../../content/lessons/library'
import { symbols, type Picture } from '../../content/lessons/adventures'
import { adventure, choose, initial, resume, solved } from './adventure'
import {
  loadPreferences,
  preferencesStorageKey,
  savePreferences,
  type Preferences,
} from './preferences'
import { PromptArt, Rocket, TileArt, Workshop, model } from './AdventureArt'
import { qualityLevel } from './preferences'
import Graphics from './Graphics'
import Board from './Board'
import World from '../character-system/World'
import AAC, { Help } from './AAC'
import Difficulty, { useDifficulty } from './Difficulty'
import './lesson.css'
import './adventures.css'

type Props = {
  id: string
  home: boolean
  onExit: () => void
  onFinish: () => void
  progressKey: string
  preferencesKey: string
}
export default function MoreLessons(props: Props) {
  const route = adventure(props.id, props.home)
  if (!route)
    return (
      <section className="mm-lesson">
        <h1>Урок недоступен</h1>
        <button onClick={props.onExit}>Выйти из урока</button>
      </section>
    )
  const storage = [
    'mm',
    props.id,
    route.version,
    props.home ? 'home' : 'school',
    props.progressKey,
  ].join(':')
  return (
    <Journey
      key={JSON.stringify([storage, props.preferencesKey])}
      {...props}
      storage={storage}
      route={route}
    />
  )
}

function Journey({
  id,
  home,
  onExit,
  onFinish,
  preferencesKey,
  storage,
  route,
}: Props & { storage: string; route: NonNullable<ReturnType<typeof adventure>> }) {
  const { scenes } = route
  const [p, move] = useState(() => {
    try {
      return resume(scenes, localStorage.getItem(storage))
    } catch {
      return initial()
    }
  })
  const [round, restart] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [speaker, setSpeaker] = useState<'fox' | 'tractor'>('fox')
  function tell(line: string, hero: 'fox' | 'tractor' = 'fox') {
    setSpeaker(hero)
    setFeedback(line)
  }
  const [error, warn] = useState(false)
  const [paused, pause] = useState(false)
  const profile = preferencesStorageKey(home, preferencesKey)
  const difficulty = useDifficulty(profile)
  const [prefs, update] = useState(() => loadPreferences(profile))
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduce, setReduce] = useState(media.matches)
  const heading = useRef<HTMLHeadingElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const scene = scenes[p.index]
  const done = solved(scene, p)
  const last = p.index === scenes.length - 1
  const space = id === 'shapes'
  const current = p.answers.length
  const parts = scenes.slice(0, p.index + (done ? 1 : 0)).flatMap((s) => (s.part ? [s.part] : []))
  const animal = scene.animals?.[current]
  const instruction =
    animal && scene.animals?.length !== 1
      ? symbols[animal] + '. Где ' + (animal === 'bird' ? 'его' : 'её') + ' дом?'
      : scene.text
  const prompt = scene.prompt?.[current]
  const [missing, fallback] = useState(false)
  const [live, ready] = useState(false)
  const quality = qualityLevel(prefs)
  const rich = !missing && quality !== 'minimal' && prefs.theme === 'normal'
  const quiet = reduce || prefs.quiet || prefs.gentle || paused || !rich
  const volume = rich && !prefs.quiet && !reduce && !!globalThis.WebGL2RenderingContext
  const art = scene.prompt?.[Math.min(current, scene.prompt.length - 1)]
  const season =
    art && 'season' in art
      ? done && art.next
        ? scene.solution[current - 1]
        : art.season
      : undefined
  const background = season && season !== 'winter' ? season : id
  // Only request the next assembly stage. Existing lessons keep their offline cache.
  useEffect(() => {
    if (volume || !rich || paused || !space || quality === 'low' || parts.length >= 3) return
    const nextPart = new Image()
    nextPart.decoding = 'async'
    nextPart.src = model('rocket' + (parts.length + 1))
  }, [quality, paused, rich, space, parts.length, volume])
  const stage = useRef<HTMLDivElement>(null)
  const task =
    prompt && scene.prompt!.length > 1
      ? 'cue' in prompt
        ? prompt.cue
        : 'word' in prompt
          ? 'Слово «' + prompt.word.toLowerCase() + '». Выбери первую букву.'
          : 'Полка ' + (current + 1) + '. Сколько игрушек?'
      : instruction
  const message = feedback || (done ? scene.praise : task)
  function setPref(changes: Partial<Preferences>) {
    const value = { ...prefs, ...changes }
    update(value)
    if (!savePreferences(profile, value)) warn(true)
  }
  function go(index: number) {
    restart((n) => n + 1)
    move(initial(index))
    tell('')
    pause(false)
  }
  useEffect(() => {
    const changed = () => setReduce(media.matches)
    media.addEventListener('change', changed)
    return () => {
      media.removeEventListener('change', changed)
    }
  }, [media])
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(p))
    } catch {
      warn(true)
    }
  }, [storage, p])
  useEffect(() => {
    if (done) next.current?.focus({ preventScroll: true })
    else heading.current?.focus({ preventScroll: true })
  }, [p.index, done])
  useEffect(() => {
    if (paused) {
      dialog.current?.showModal()
    } else dialog.current?.close()
  }, [paused])
  const start = !p.index && !current
  const line = classicLine(id, scene.title, task, start)
  const audio = useNarration(
    feedback || (done ? joinSentences(scene.praise, lessonNote(id, false, last, home)) : line),
    paused,
    prefs,
    speaker,
  )
  function select(item: Picture, source: HTMLButtonElement) {
    const result = choose(scene, p, item)
    if (result === p)
      tell(
        'Попробуем ещё раз. ' +
          (difficulty.level === 'challenge' && !prefs.simple ? '' : scene.hint),
      )
    else {
      if (live && space && scene.part && !quiet)
        stage.current?.dispatchEvent(new CustomEvent('fit-part', { detail: { item, source } }))
      if (!live && rich && space && scene.part && !quiet && quality !== 'low') {
        const target = stage.current?.querySelector('.rocket-box svg')?.getBoundingClientRect()
        const start = source.querySelector('svg')?.getBoundingClientRect()
        if (target && start && stage.current) {
          const origin = stage.current.getBoundingClientRect()
          const chip = new Image()
          chip.src = model(item)
          chip.alt = ''
          chip.className = 'flying-chip'
          chip.width = chip.height = start.height
          chip.style.left = start.left + (start.width - start.height) / 2 - origin.left + 'px'
          chip.style.top = start.top - origin.top + 'px'
          stage.current.appendChild(chip)
          const x = target.left + target.width / 2 - start.left - start.width / 2
          const y =
            target.top +
            target.height * (item === 'triangle' ? 0.23 : 0.59) -
            start.top -
            start.height / 2
          const scale = (target.height * (item === 'circle' ? 0.36 : 0.62)) / start.height
          const flight = chip.animate(
            [
              { transform: 'none' },
              { transform: `translate(${x}px,${y}px) scale(${scale})`, offset: 0.85 },
              { transform: `translate(${x}px,${y}px) scale(${scale})`, opacity: 0 },
            ],
            { duration: 380, easing: 'ease-out' },
          )
          flight.onfinish = flight.oncancel = () => chip.remove()
        }
      }
      move(result)
      tell('')
    }
  }
  function leave(finish: boolean) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    if (finish) {
      try {
        localStorage.removeItem(storage)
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
      tell('Полный экран недоступен.')
    }
  }
  return (
    <section
      data-board={prefs.board}
      data-theme={prefs.theme}
      data-workshop={rich}
      data-effects={prefs.effects && quality !== 'low' && prefs.theme === 'normal'}
      data-magnify={prefs.magnify}
      className={
        'mm-lesson adventure ' +
        (space ? 'space' : id === 'habitats' ? 'woods' : id) +
        (prefs.large ? ' mm-large' : '') +
        (quiet ? ' mm-quiet' : '')
      }
      aria-label={library.find((l) => l.id === id)?.title}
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
          aria-valuenow={p.index + 1}
          aria-valuemin={1}
          aria-valuemax={scenes.length}
        >
          {scenes.map((s, i) => (
            <i key={s.title} className={i <= p.index ? 'mm-on' : ''} />
          ))}
          <b>
            {p.index + 1} / {scenes.length}
          </b>
        </div>
        <button aria-label="Повторить задание" onClick={() => go(p.index)}>
          <RotateCcw />
        </button>
        {document.fullscreenEnabled && (
          <button aria-label="Полный экран" onClick={fullscreen}>
            <Maximize />
          </button>
        )}
      </div>
      <div
        ref={stage}
        className="adventure-stage"
        data-live={live && volume}
        onError={() => fallback(true)}
      >
        {volume && (
          <World
            id={id}
            environment={background}
            prefs={prefs}
            ready={ready}
            signals={{
              paused,
              scene: [2, 3, 5, 7][p.index % 4],
              mood: done ? 'success' : feedback ? 'hint' : 'neutral',
              speaking: audio.speaking ? speaker : null,
              speechWord: audio.word,
            }}
            onHero={(hero) =>
              tell(
                (hero === 'fox' ? 'Лучик. ' : 'Тоша. ') + (done ? scene.praise : scene.hint),
                hero,
              )
            }
          />
        )}
        {rich && <img alt="" className="workshop-backdrop" src={model(background)} />}
        <Workshop.Provider value={rich}>
          <div className="mm-paper">
            <div key={'title' + p.index} className="workshop-note">
              <h1 ref={heading} tabIndex={-1}>
                {scene.title}
              </h1>
              {start && <LessonModel id={id} />}
              {feedback && !done && <div className="mm-task">{task}</div>}
              <div className={done ? 'mm-good' : ''} role="status">
                {message}
              </div>
              {last && done && <LessonModel id={id} closing home={home} />}
            </div>
            {space ? (
              <div className={'rocket-box' + (scene.pattern ? ' small' : '')}>
                <Rocket parts={parts} launch={last && done} />
              </div>
            ) : scene.prompt ? (
              <PromptArt key={'step' + round} scene={scene} current={current} />
            ) : (
              <div className="animal-path">
                {scene.animals?.map((a, i) => (
                  <div
                    data-animal={a}
                    data-home={i < current ? scene.solution[i] : undefined}
                    key={a}
                    className={i < current ? 'home' : i === current ? 'now' : 'waiting'}
                    role="img"
                    aria-label={
                      symbols[a] + (i < current ? ' дома' : i === current ? ' ищет дом' : ' ждёт')
                    }
                  >
                    {i < current && <TileArt item={scene.solution[i]} />}
                    <TileArt item={a} />
                  </div>
                ))}
              </div>
            )}
            {scene.pattern && (
              <div
                className="shape-path"
                role="img"
                aria-label={[...scene.pattern, ...p.answers].map((k) => symbols[k]).join(', ')}
              >
                {scene.pattern.map((item, i) => (
                  <TileArt key={i} item={item} />
                ))}
                {scene.solution.map((_, i) =>
                  p.answers[i] ? (
                    <TileArt key={'done' + i} item={p.answers[i]} />
                  ) : (
                    <span key={'todo' + i}>{current === i ? '?' : '·'}</span>
                  ),
                )}
              </div>
            )}
            <div className="mm-line">
              {scene.options.map((item) => (
                <button
                  key={item}
                  className="mm-tile"
                  data-example={
                    !done && difficulty.level === 'guided' && choose(scene, p, item) !== p
                  }
                  aria-label={symbols[item]}
                  disabled={done}
                  onClick={(event) => select(item, event.currentTarget)}
                >
                  <div data-choice={item}>
                    <TileArt item={item} />
                    {!space && !scene.prompt && <span>{symbols[item]}</span>}
                  </div>
                  {p.answers.includes(item) && <Check />}
                </button>
              ))}
            </div>
            {(prefs.simple || difficulty.level === 'guided') && !done && !feedback && (
              <small>{scene.hint}</small>
            )}
          </div>
        </Workshop.Provider>
      </div>
      {error && <small role="alert">Браузер не сохранил изменения.</small>}
      {(audio.failed || (prefs.narrate && !audio.selected)) && (
        <small role="alert">Озвучка недоступна. Проверьте русский голос на устройстве.</small>
      )}
      <div className="mm-bar mm-bottom">
        <button
          aria-label={audio.speaking ? 'Остановить озвучку' : 'Повторить инструкцию'}
          onClick={audio.speaking ? audio.stop : () => audio.replay(done ? scene.praise : line)}
        >
          {audio.speaking ? <Pause /> : <Volume2 />}
          <span>{audio.speaking ? 'Стоп' : 'Слушать'}</span>
        </button>
        <button aria-label="Помоги мне" onClick={() => tell(done ? scene.praise : scene.hint)}>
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
          <Difficulty {...difficulty} />
          <NarrationSettings
            farm={id === 'travel' || id === 'market' || id === 'shapes'}
            audio={audio}
            prefs={prefs}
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
              disabled={reduce}
              checked={reduce || prefs.quiet}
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
                {scenes.map((s, i) => (
                  <option value={i} key={i}>
                    {i + 1}. {s.title}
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
