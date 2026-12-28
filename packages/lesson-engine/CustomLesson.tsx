import type { SpeechWord } from '../character-system/expression'
import { useNarration, NarrationSettings } from './Narration'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import PilotWorld from '../character-system/PilotWorld'
import { actorId, toys } from '../contracts/scenery'
import { worldPics as backgrounds } from '../character-system/worlds'
import bird from '../../art/paper/toys/bird.webp'
import rabbit from '../../art/paper/toys/rabbit0.webp'
import fish from '../../art/paper/toys/fish.webp'
import carrot from '../../art/paper/toys/carrot.webp'

import { ArrowRight, Check, Lightbulb, Maximize, Pause, Play, RotateCcw, Volume2, X } from 'lucide-react'
import {
  loadPreferences,
  preferencesStorageKey,
  qualityLevel,
  savePreferences,
  type Preferences,
} from './preferences'
import { nextScene, type Created } from '../contracts/builder'
import AAC, { Help } from './AAC'
import Graphics from './Graphics'
import Board from './Board'
import { photoUrl } from './personal'
import SceneVoice from './SceneVoice'
import './lesson.css'
import './custom-lesson.css'

const richArt = createContext(false)

const art = import.meta.glob<string>('./custom-art/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const icon = (name: string) => art['./custom-art/' + name + '.webp']
const cards = new Map<string, string>([
  ['🐦', bird],
  ['🐈', icon('cat')],
  ['🐌', icon('snail')],
  ['🍓', icon('berry')],
  ['🥕', carrot],
  ['🫐', icon('blueberry')],
  ['🥔', icon('potato')],
  ['🍽', icon('plate')],
  ['🧦', icon('socks')],
  ['👒', icon('hat')],
  ['🐇', rabbit],
  ['🐟', fish],
  ['🐞', icon('ladybird')],
  ['🍋', icon('lemon')],
  ['🌰', icon('nut')],
  ['⭐', icon('star')],
])
const tokens = new RegExp('([' + [...cards.keys()].join('') + ']\uFE0F?)', 'u')
function PictureText({ text }: { text: string }) {
  const rich = useContext(richArt)
  return (
    <>
      {text.split(tokens).map((part, i) => {
        const symbol = part.replace('\uFE0F', '')
        const src = cards.get(symbol)
        if (!src) return part
        if (symbol === '⭐' && !rich)
          return (
            <svg key={i} className="custom-glyph" viewBox="0 0 100 100" role="img" aria-label="Звезда">
              <path
                fill="#ffcc34"
                stroke="#955415"
                strokeWidth="5"
                d="M50 6L64 34L95 38L73 60L78 91L50 76L22 91L27 60L5 38L36 34Z"
              />
            </svg>
          )
        return (
          <img
            key={i}
            className="custom-glyph"
            alt={symbol === '⭐' ? 'Звезда' : ''}
            draggable={false}
            src={src}
          />
        )
      })}
    </>
  )
}

type Props = {
  lesson: Created
  home: boolean
  onExit: () => void
  onFinish: () => void
  progressKey: string
  preferencesKey: string
}
export default function CustomLesson(props: Props) {
  const storage = [
    'mm',
    'custom',
    props.lesson.id,
    props.lesson.version,
    props.home ? 'home' : 'school',
    props.progressKey,
  ].join(':')
  return <Player key={storage} storage={storage} {...props} />
}
function Player({
  lesson,
  home,
  onExit,
  onFinish,
  preferencesKey,
  storage,
}: Props & { storage: string }) {
  const { scenes } = lesson
  const [progress, move] = useState(() => {
    try {
      const value = lesson.id ? JSON.parse(localStorage.getItem(storage) ?? '0') : 0
      const index = typeof value === 'number' ? value : value.index
      if (Number.isInteger(index) && index >= 0 && index < scenes.length)
        return { index: index as number, assisted: value.assisted === true }
    } catch {}
    return { index: 0, assisted: false }
  })
  const { index, assisted } = progress
  const [chosen, solve] = useState<number[]>([])
  const count = chosen.length
  const scene = scenes[index]
  const ordered = scene.mode === 'order'
  const multiple = scene.mode === 'multiple'
  const drag = scene.mode === 'drag'
  const [attempt, restart] = useState(0)
  const expected = ordered || drag ? scene.options.map((_, i) => i) : (scene.answers ?? [scene.correct])
  const done = count === expected.length
  const options = useMemo(() => {
    const ids = scene.options.map((_, i) => i)
    if (ordered || drag) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[ids[i], ids[j]] = [ids[j], ids[i]]
      }
      if (ids.every((id, i) => id === i)) ids.reverse()
    }
    return ids
  }, [scene, ordered, drag])
  const target = expected.find((i) => !chosen.includes(i)) ?? scene.correct
  const destination = nextScene(scenes, index, assisted)
  const last = destination === scenes.length
  const hint = done
    ? ''
    : drag
      ? 'Попробуй соединить «' + scene.options[target] + '» и «' + scene.targets![target] + '».'
      : (count ? '' : scene.hint) || 'Подходит ответ «' + scene.options[target] + '».'
  const praise = drag
    ? 'Верно! Все пары на месте.'
    : 'Верно! ' + expected.map((i) => scene.options[i]).join(', ')
  const [feedback, tell] = useState('')
  const [error, warn] = useState(false)
  const [paused, pause] = useState(false)
  const profile = preferencesStorageKey(home, preferencesKey)
  const [prefs, update] = useState(() => loadPreferences(profile))
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduce, setReduce] = useState(media.matches)
  const [fallback, setFallback] = useState(false)
  const rich = !fallback && qualityLevel(prefs) !== 'minimal' && prefs.theme === 'normal'
  const heading = useRef<HTMLHeadingElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  function setPref(changes: Partial<Preferences>) {
    const value = { ...prefs, ...changes }
    update(value)
    if (!savePreferences(profile, value)) warn(true)
  }
  function go(target: number) {
    restart((n) => n + 1)
    move({ index: target, assisted: false })
    solve([])
    tell('')
    pause(false)
    heading.current?.focus()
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
      if (lesson.id) localStorage.setItem(storage, JSON.stringify(progress))
    } catch {
      warn(true)
    }
  }, [storage, progress])
  useEffect(() => {
    if (done) next.current?.focus()
    else heading.current?.focus()
  }, [index, done])
  useEffect(() => {
    if (paused) {
      dialog.current?.showModal()
    } else dialog.current?.close()
  }, [paused])

  const [recordedWord, setRecordedWord] = useState<SpeechWord | null>(null)
  const audio = useNarration(
    done
      ? praise
      : (scene.line ? scene.line + '. ' : '') +
          scene.question +
          (feedback ? ' ' + feedback : prefs.simple ? ' ' + hint : ''),
    paused,
    prefs,
    lesson.hero === 'tractor' ? 'tractor' : 'fox',
  )
  function help(message: string) {
    if (!done) move({ index, assisted: true })
    tell(message)
  }
  function select(item: number) {
    if (done || chosen.includes(item)) return
    if (multiple ? expected.includes(item) : item === target) {
      solve([...chosen, item])
      tell(
        multiple && count + 1 < expected.length
          ? 'Нашли! Осталось выбрать ещё ' + (expected.length - count - 1) + '.'
          : ordered && count + 1 < options.length
            ? 'Верно! ' + scene.options[item] + '. Что дальше?'
            : '',
      )
    } else help('Попробуем ещё раз. ' + hint)
  }
  function match(card: number, place: number) {
    if (chosen.includes(card) || chosen.includes(place)) return
    if (card !== place) {
      help(
        'Попробуем ещё раз. ' +
          (!count && scene.hint
            ? scene.hint
            : 'Для «' + scene.options[card] + '» подходит «' + scene.targets![card] + '».'),
      )
      return
    }
    solve([...chosen, card])
    tell('Верно! ' + scene.options[card] + ' — ' + scene.targets![card] + '.')
  }
  function leave(finish: boolean) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    if (finish) {
      try {
        if (lesson.id) localStorage.removeItem(storage)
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
      data-world={lesson.world ?? 'forest'}
      data-illustrated={rich}
      data-magnify={prefs.magnify}
      data-effects={prefs.effects}
      className={
        'mm-lesson custom-lesson' +
        (prefs.large ? ' mm-large' : '') +
        (reduce || prefs.quiet || prefs.gentle || paused || !rich ? ' mm-quiet' : '')
      }
      aria-label={lesson.title}
    >
      {!lesson.id && (
        <div className="preview-route">
          <label>
            Начать со сцены{' '}
            <select
              aria-label="Начать со сцены"
              value={index}
              onChange={(e) => go(Number(e.target.value))}
            >
              {scenes.map((s, i) => (
                <option key={i} value={i}>
                  {i + 1}. {s.question.replaceAll('⭐', '★')}
                </option>
              ))}
            </select>
          </label>
          <span role="status">
            {assisted ? 'С помощью' : 'Самостоятельно'} →{' '}
            {last ? 'завершение' : 'сцена ' + (destination + 1)}
          </span>
          <button onClick={() => go(0)}>С начала</button>
        </div>
      )}
      <div className="mm-bar">
        <button aria-label="Пауза и настройки" onClick={() => pause(true)}>
          <Pause />
          <span>Пауза</span>
        </button>
        <Help rate={prefs.rate} volume={prefs.volume} voice={prefs.voice} pause={() => pause(true)} />
        <div
          className="mm-track"
          role="progressbar"
          aria-label="Сцена"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={scenes.length}
        >
          {scenes.map((_, i) => (
            <i key={i} className={i <= index ? 'mm-on' : ''} />
          ))}
          <b>
            {index + 1} / {scenes.length}
          </b>
        </div>
        <button aria-label="Повторить задание" onClick={() => go(index)}>
          <RotateCcw />
        </button>
        {lesson.id > 0 && document.fullscreenEnabled && (
          <button aria-label="Полный экран" onClick={fullscreen}>
            <Maximize />
          </button>
        )}
      </div>

      <div className="custom-stage" data-counting={scene.question.includes('⭐')}>
        {rich ? (
          <img
            alt=""
            className="custom-scenery"
            src={backgrounds[lesson.world ?? 'forest']}
            onError={() => setFallback(true)}
          />
        ) : (
          <Scenery world={lesson.world} />
        )}
        {lesson.world === 'space' && scene.question.includes('⭐') && prefs.theme === 'normal' && (
          <svg
            className="custom-orbits"
            aria-hidden="true"
            viewBox="0 0 1200 540"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <radialGradient id="custom-mars" cx=".27" cy=".22" r=".79">
                <stop stopColor="#ffc587" />
                <stop offset=".66" stopColor="#f9854c" />
                <stop offset="1" stopColor="#b05347" />
              </radialGradient>
              <radialGradient id="custom-ice" cx=".29" cy=".27" r=".77">
                <stop stopColor="#cbf2ff" />
                <stop offset=".65" stopColor="#5ab8e5" />
                <stop offset="1" stopColor="#336cab" />
              </radialGradient>
            </defs>
            <g transform="translate(97 150) rotate(-18)">
              <ellipse rx="137" ry="23" stroke="#f6c670" fill="none" strokeWidth="13" />
              <circle r="87" fill="url(#custom-mars)" />
              <path d="M-137 0 A137 23 0 0 0 137 0" stroke="#ffe49e" fill="none" strokeWidth="13" />
              <circle cx="108" cy="81" r="18" fill="url(#custom-ice)" />
            </g>
            <circle cx="1138" cy="377" r="117" fill="url(#custom-ice)" />
            <circle cx="1046" cy="248" r="24" fill="url(#custom-mars)" />
          </svg>
        )}
        <richArt.Provider value={rich}>
          <div className="mm-paper">
            <small>
              <PictureText text={lesson.title} />
            </small>
            {scene.line && <p className="custom-line">{scene.line}</p>}
            <h1 ref={heading} tabIndex={-1} aria-label={scene.question}>
              <PictureText text={scene.question} />
            </h1>
            {(scene.prop || (lesson.hero && lesson.hero !== 'none')) && (
              <div
                key={'stage-' + index}
                className="script-stage"
                role={scene.prop ? 'img' : undefined}
                aria-label={scene.prop ? toys[scene.prop.toy] : undefined}
              >
                <PilotWorld
                  world={lesson.world ?? 'forest'}
                  hero={actorId(lesson.hero)}
                  paused={paused}
                  reduced={reduce || prefs.gentle || !rich}
                  action={done ? 'success' : feedback ? 'hint' : 'idle'}
                  gesture={
                    done || feedback
                      ? undefined
                      : scene.action === 'still'
                        ? 'idle'
                        : scene.action === 'jump'
                          ? 'happy'
                          : scene.action
                  }
                  jump={scene.action === 'jump'}
                  speaking={!!recordedWord || audio.speaking}
                  speechWord={recordedWord ?? audio.word}
                  prefs={prefs}
                  object={scene.prop?.toy}
                  placement={scene.prop}
                />
              </div>
            )}
            {(scene.photo || scene.pcm) && (
              <div className="custom-illustration">
                {scene.photo && (
                  <img className="custom-photo" src={photoUrl(scene.photo)} alt={scene.alt} />
                )}
                {scene.pcm && (
                  <div className="custom-voice">
                    <SceneVoice
                      key={attempt}
                      pcm={scene.pcm}
                      rate={prefs.rate}
                      volume={prefs.volume}
                      paused={paused}
                      onPlay={audio.stop}
                      onWord={setRecordedWord}
                    />
                  </div>
                )}
              </div>
            )}
            {ordered && (
              <small>
                <PictureText
                  text={count ? scene.options.slice(0, count).join(' → ') : 'Выбирай по порядку'}
                />
              </small>
            )}
            {multiple && (
              <small>
                Выбери все подходящие карточки · {count} из {expected.length}
              </small>
            )}
            {drag ? (
              <Matching
                key={attempt}
                options={scene.options}
                targets={scene.targets!}
                order={options}
                solved={chosen}
                match={match}
                tell={tell}
                paused={paused}
              />
            ) : (
              <div className="custom-options">
                {options.map((i) => {
                  const picked = chosen.includes(i)
                  return (
                    <button
                      key={index + '-' + i}
                      disabled={done || picked}
                      aria-label={scene.options[i]}
                      data-number={/^[0-9]$/.test(scene.options[i])}
                      aria-pressed={picked}
                      onClick={() => select(i)}
                    >
                      {picked && <Check aria-hidden />}
                      <span>
                        <PictureText text={scene.options[i]} />
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
            <div role="status" className={done ? 'mm-good' : ''}>
              <PictureText text={done ? praise : feedback || (prefs.simple ? hint : '')} />
            </div>
          </div>
        </richArt.Provider>
      </div>
      {error && <small role="alert">Браузер не сохранил изменения.</small>}
      {(audio.failed || (prefs.narrate && !audio.selected)) && (
        <small role="alert">Озвучка недоступна. Проверьте русский голос на устройстве.</small>
      )}
      <div className="mm-bar mm-bottom">
        <button
          aria-label={audio.speaking ? 'Остановить озвучку' : 'Повторить инструкцию'}
          onClick={audio.speaking ? audio.stop : audio.play}
        >
          {audio.speaking ? <Pause /> : <Volume2 />}
          <span>{audio.speaking ? 'Стоп' : 'Слушать'}</span>
        </button>
        <button aria-label="Помоги мне" onClick={() => help(done ? praise : hint)}>
          <Lightbulb />
          <span>Помоги мне</span>
        </button>
        <button
          className="mm-primary"
          ref={next}
          disabled={!done}
          onClick={() => (last ? leave(true) : go(destination))}
        >
          {last ? 'Завершить' : 'Дальше'}
          <ArrowRight />
        </button>
      </div>
      <dialog aria-label="Пауза" ref={dialog} onCancel={() => pause(false)}>
        <div className="mm-menu">
          <strong>Пауза</strong>
          <NarrationSettings audio={audio} prefs={prefs} change={setPref} />
          <AAC rate={prefs.rate} voice={prefs.voice} volume={prefs.volume} />
          <Graphics prefs={prefs} change={setPref} />
          <Board
            enabled={prefs.board}
            change={(board) => setPref({ board })}
            left={prefs.boardLeft}
            changeLeft={(boardLeft) => setPref({ boardLeft })}
          />
          <label>
            Оформление
            <select
              value={prefs.theme}
              onChange={(e) => setPref({ theme: e.target.value as Preferences['theme'] })}
            >
              <option value="normal">Обычное</option>
              <option value="calm">Спокойное</option>
              <option value="contrast">Контрастное</option>
            </select>
          </label>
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
              <select value={index} onChange={(e) => go(Number(e.target.value))}>
                {scenes.map((s, i) => (
                  <option value={i} key={i}>
                    {i + 1}. {s.question}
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

type MatchProps = {
  options: string[]
  targets: string[]
  order: number[]
  solved: number[]
  match: (card: number, place: number) => void
  tell: (message: string) => void
  paused: boolean
}
function Matching({ options, targets, order, solved, match, tell, paused }: MatchProps) {
  const root = useRef<HTMLDivElement>(null)
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const moved = useRef(false)
  const [drag, track] = useState<{ card: number; x: number; y: number; over?: number }>()
  const [selected, pick] = useState<number>()
  function release() {
    start.current = null
    track(undefined)
  }
  useEffect(() => {
    if (paused) release()
  }, [paused])
  function destination(x: number, y: number) {
    const button = document.elementFromPoint(x, y)?.closest<HTMLButtonElement>('button[data-place]')
    if (button && !button.disabled && root.current?.contains(button)) return Number(button.dataset.place)
  }
  function place(card: number, target: number) {
    match(card, target)
    pick(card === target ? undefined : card)
    if (card === target && solved.length + 1 < options.length) {
      root.current
        ?.querySelector<HTMLButtonElement>('button[data-card]:enabled:not([data-card="' + card + '"])')
        ?.focus({ preventScroll: true })
    }
  }
  function choose(i: number) {
    pick(i)
    tell('Выбрано «' + options[i] + '». Найди пару справа.')
  }
  return (
    <>
      <small>Перетащи карточку вправо или нажми сначала на карточку, потом на её пару.</small>
      <div className="match-grid" ref={root}>
        <div role="group" aria-label="Карточки">
          {order.map((i) => (
            <button
              key={i}
              type="button"
              data-card={i}
              disabled={solved.includes(i)}
              aria-label={options[i]}
              aria-pressed={(drag?.card ?? selected) === i}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0 || paused) return
                moved.current = false
                e.currentTarget.setPointerCapture(e.pointerId)
                start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
              }}
              onPointerMove={(e) => {
                const p = start.current
                if (!p || p.id !== e.pointerId || paused) return
                if (!moved.current && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return
                moved.current = true
                track({
                  card: i,
                  x: e.clientX,
                  y: e.clientY,
                  over: destination(e.clientX, e.clientY),
                })
              }}
              onPointerUp={(e) => {
                if (start.current?.id !== e.pointerId) return
                release()
                if (!moved.current || paused) return
                const dest = destination(e.clientX, e.clientY)
                if (dest === undefined) choose(i)
                else place(i, dest)
              }}
              onLostPointerCapture={release}
              onPointerCancel={release}
              onClick={(e) => {
                if (!e.detail || !moved.current) choose(i)
              }}
            >
              {solved.includes(i) && <Check aria-hidden />}
              <span>
                <PictureText text={options[i]} />
              </span>
            </button>
          ))}
        </div>
        <div role="group" aria-label="Места для карточек">
          {targets.map((name, i) => (
            <button
              type="button"
              key={i}
              data-place={i}
              aria-label={solved.includes(i) ? '✓ ' + options[i] + ' ' + name : name}
              disabled={solved.includes(i)}
              className={drag?.over === i ? 'match-over' : ''}
              onClick={() =>
                selected === undefined ? tell('Сначала выбери карточку слева.') : place(selected, i)
              }
            >
              {solved.includes(i) && (
                <small>
                  ✓ <PictureText text={options[i]} />
                </small>
              )}
              <span>
                <PictureText text={name} />
              </span>
            </button>
          ))}
        </div>
        {drag && (
          <span aria-hidden="true" className="match-ghost" style={{ left: drag.x, top: drag.y }}>
            <PictureText text={options[drag.card]} />
          </span>
        )}
      </div>
    </>
  )
}

function Scenery({ world }: { world: Created['world'] }) {
  return (
    <svg className="custom-scenery" aria-hidden="true" viewBox="0 0 1200 540" preserveAspectRatio="none">
      {world === 'space' ? (
        <>
          <g transform="translate(1070 150) rotate(-24)">
            <circle r="64" fill="#ec9f82" />
            <path
              d="M-62 -12 Q0 22 62 -12M-54 25Q0 54 54 25"
              stroke="#ffc3a1"
              strokeWidth="10"
              fill="none"
            />
            <path
              d="M-65 -15 C-220 55 220 55 65 -15"
              fill="none"
              stroke="#ffe59a"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </g>
          <path
            fill="#fff0ae"
            d="M78 310q8 37 34 40q-26 4-34 40q-6-36-34-40q28-3 34-40M974 409q5 20 20 24q-15 4-20 24q-5-20-20-24q15-4 20-24"
          />
        </>
      ) : world === 'sea' ? (
        <>
          <g transform="translate(48 205)">
            <path fill="#367085" d="M0 116H161L134 154H31Z" />
            <path fill="#fff8de" d="M77 0V105H8Z" />
            <path fill="#ef985a" d="M85 12V105H151Z" />
            <circle cx="81" cy="134" r="11" fill="#ffe19a" />
          </g>
          <path
            d="M1010 130Q1050 97 1080 148Q1112 109 1158 148"
            stroke="#458199"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          {[
            [-20, 235],
            [140, 130],
            [1120, 210],
            [1010, 105],
          ].map(([x, h]) => (
            <g key={x} transform={'translate(' + x + ' ' + (415 - h) + ') scale(' + h / 220 + ')'}>
              <rect x="72" y="135" width="20" height="91" rx="6" fill="#b17e52" />
              <path d="M82 6L19 102H47L3 176Q82 200 160 176L116 102H144Z" fill="#3d9778" />
              <path d="M82 6L19 102Q82 118 144 102Z" fill="#72b679" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
