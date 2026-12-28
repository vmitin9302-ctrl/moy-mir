import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Flower2,
  Hand,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { airCue, copybooks, gardenCue, paperCue, watchCue } from '../../content/lessons/airWriting'
import { worldPics } from '../character-system/worlds'
import Guide from '../character-system/Guide'
import AAC, { Help } from './AAC'
import { useNarration } from './Narration'
import { boardTouchFilter } from './Board'
import { qualityLevel, type Preferences } from './preferences'
import WritingPad, { Sample } from './WritingPad'
import './short-games.css'
import './air-writing.css'

const steps = [
  { title: 'Смотри', icon: Eye },
  { title: 'В воздухе', icon: Hand },
  { title: 'На бумаге', icon: Pencil },
]

function Blossom({ index, open }: { index: number; open: boolean }) {
  const color = ['#fb8275', '#ffd34e', '#bc9bff'][index]
  return (
    <svg className="aw-flower" viewBox="0 0 90 106" aria-hidden="true">
      <ellipse cx="45" cy="96" rx="37" ry="6" fill="#35744d" opacity=".22" />
      <path d="M45 95Q43 69 46 40" stroke="#277a57" strokeWidth="6" fill="none" />
      <path
        d="M46 94Q11 94 10 65Q39 64 46 94M46 83Q47 53 81 53Q81 81 46 83"
        fill="#77c85d"
        stroke="#277a57"
        strokeWidth="2.5"
      />
      <path d="M19 73L42 91M52 78L71 61" stroke="#439655" strokeWidth="3" strokeLinecap="round" />
      {open ? (
        <g className="aw-bloom">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx="45"
              cy="19"
              rx="13"
              ry="17"
              fill={color}
              stroke="#8d4942"
              strokeWidth="1.6"
              transform={'rotate(' + angle + ' 45 40)'}
            />
          ))}
          <circle cx="45" cy="40" r="19" fill="#fff2a2" stroke="#9c6236" strokeWidth="2" />
          <path
            d="M37 38v2M53 38v2M41 45Q45 50 49 45"
            stroke="#664234"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <path
          d="M45 55Q22 41 44 21Q67 41 45 55"
          stroke="#277a57"
          strokeWidth="2.5"
          fill="#b0da67"
        />
      )}
    </svg>
  )
}

type Props = { prefs: Preferences; system: boolean; exit: () => void }
export default function AirWriting({ prefs, system, exit }: Props) {
  const [book, select] = useState(0)
  const [first, pick] = useState<number | null>(null)
  const [index, move] = useState(0)
  const [phase, setPhase] = useState(0)
  const [stroke, setStroke] = useState(0)
  const [pass, restart] = useState(0)
  const [ended, end] = useState(false)
  const [paused, pause] = useState(false)
  const [narrate, speak] = useState(prefs.narrate)
  const [repeated] = useState(boardTouchFilter)
  const heading = useRef<HTMLHeadingElement>(null)
  const stopDrawing = useCallback(() => end(true), [])
  const { title, models, prefix } = copybooks[book]
  const round = first === null ? [] : models.slice(first, first + 3)
  const model = round[index]
  const finished = first !== null && !model
  const manual =
    system ||
    prefs.quiet ||
    prefs.gentle ||
    prefs.still ||
    !prefs.effects ||
    prefs.theme !== 'normal'
  const calm = manual || qualityLevel(prefs) === 'minimal'
  const piece = model && prefix + model.name
  const byHand = manual && phase !== 2
  const another = byHand && model && stroke + 1 < model.strokes.length
  const line = finished
    ? gardenCue
    : !model
      ? ''
      : [watchCue(prefix, model), airCue, paperCue][phase]
  const audio = useNarration(line, paused || !line, { ...prefs, narrate })
  const voice = { rate: prefs.rate, volume: prefs.volume, voice: prefs.voice }
  const pauseGame = () => {
    if (first !== null) pause(true)
  }
  const name = model ? piece : finished ? 'Полянка Лучика' : 'С чего начнём?'
  function reset(nextPhase: number) {
    setPhase(nextPhase)
    pause(false)
    end(false)
    setStroke(0)
    restart((n) => n + 1)
  }
  function open(start: number | null) {
    pick(start)
    move(0)
    reset(0)
  }
  function advance() {
    if (another) setStroke(stroke + 1)
    else if (phase < 2) reset(phase + 1)
    else {
      move(index + 1)
      reset(0)
    }
  }
  useEffect(() => {
    heading.current?.focus()
  }, [first, index])
  useEffect(() => {
    function hide() {
      if (document.hidden) pause(true)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) pause(true)
    }
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <main
      className="sg aw"
      data-theme={prefs.theme}
      data-large={prefs.large || prefs.magnify || prefs.board}
      data-calm={calm}
      style={{
        backgroundImage: prefs.theme === 'normal' ? 'url(' + worldPics.forest + ')' : undefined,
      }}
    >
      <header className="sg-top">
        <button onClick={() => (first === null ? exit() : open(null))}>
          <ArrowLeft />
          {first === null ? 'Назад' : 'К образцам'}
        </button>
        <strong>Прописи с Лучиком</strong>
        <div className="mm-lesson theatre-aac">
          <Help {...voice} pause={pauseGame} />
          <AAC {...voice} onOpen={pauseGame} />
        </div>
      </header>
      <div className="aw-book">
        <div className="aw-host">
          <div className="aw-bubble">
            <h1 tabIndex={-1} ref={heading}>
              {name}
            </h1>
            <p aria-live="polite">
              {finished
                ? gardenCue
                : !model
                  ? 'Выбери образец. Давай вырастим цветы!'
                  : phase === 0
                    ? model.clue
                    : phase === 1
                      ? airCue
                      : paperCue}
            </p>
          </div>
          <div className="aw-friend">
            <Guide
              id="luchik"
              still={calm}
              paused={paused}
              gesture={
                finished ? 'happy' : !model ? 'wave' : phase === 0 ? 'point_right' : 'give_hint'
              }
              speaking={audio.speaking}
              speechWord={audio.word}
            />
            {round.length > 0 && (
              <div
                className="aw-garden"
                role="img"
                aria-label={'Цветов на полянке ' + index + ' из ' + round.length}
              >
                {round.map((m, i) => (
                  <Blossom key={m.name} index={i} open={index > i} />
                ))}
              </div>
            )}
          </div>
        </div>
        <section className="aw-page" aria-label={first === null ? 'Выбери образец' : name}>
          {first === null ? (
            <>
              <nav className="aw-tabs" aria-label="Тетради">
                {copybooks.map((b, i) => (
                  <button key={b.title} aria-pressed={i === book} onClick={() => select(i)}>
                    {b.title}
                  </button>
                ))}
              </nav>
              <div className="aw-models" data-compact={!!prefix}>
                {models.map((m, i) => (
                  <button key={m.name} onClick={() => open(i)} aria-label={prefix + m.name}>
                    <Sample model={m} />
                    {!prefix && <span>{m.name}</span>}
                  </button>
                ))}
              </div>
              <div className="aw-caption">
                <button aria-pressed={narrate} onClick={() => speak(!narrate)}>
                  {narrate ? <Volume2 /> : <VolumeX />} Озвучка
                </button>
                <span>До трёх примеров за игру. Начни с любого.</span>
              </div>
            </>
          ) : finished ? (
            <div className="aw-finish">
              <h2>Вот что мы рисовали!</h2>
              <div>
                {round.map((m, i) => (
                  <div key={m.name}>
                    <Sample model={m} />
                    <Blossom index={i} open />
                  </div>
                ))}
              </div>
              <button className="aw-main" onClick={() => open(first)}>
                <RotateCcw />
                Сыграть ещё
              </button>
            </div>
          ) : (
            <>
              <div className="aw-tabs" aria-label="Этапы" role="group">
                {steps.map(({ title, icon: Icon }, i) => (
                  <button
                    key={title}
                    aria-current={i === phase ? 'step' : undefined}
                    onClick={() => reset(i)}
                  >
                    <Icon />
                    {title}
                  </button>
                ))}
              </div>
              <div className="aw-stage">
                <span className="aw-count">
                  {title} · {index + 1} из {round.length}
                </span>
                <WritingPad
                  key={pass}
                  model={model}
                  phase={phase}
                  paused={paused}
                  manual={manual}
                  stroke={stroke}
                  reveal={ended && !calm}
                  onEnd={stopDrawing}
                />
                <span className="aw-note" role="status">
                  {paused
                    ? 'Пауза'
                    : byHand
                      ? 'Штрих ' + (stroke + 1) + ' из ' + model.strokes.length
                      : phase === 2
                        ? 'Начни с жёлтой точки'
                        : ended
                          ? 'Повтори, когда захочешь'
                          : phase === 1
                            ? 'Веди пальчиком в воздухе'
                            : 'Следи за карандашом'}
                </span>
              </div>
              <div className="aw-tools" data-left={prefs.boardLeft}>
                <button
                  aria-pressed={narrate}
                  aria-label="Озвучка"
                  title="Озвучка"
                  onClick={() => speak(!narrate)}
                >
                  {narrate ? <Volume2 /> : <VolumeX />}
                </button>
                {((!manual && phase !== 2 && !ended) || paused || audio.speaking) && (
                  <button
                    onClick={() => pause(!paused)}
                    aria-label={paused ? 'Продолжить' : 'Пауза'}
                    title={paused ? 'Продолжить' : 'Пауза'}
                  >
                    {paused ? <Play /> : <Pause />}
                  </button>
                )}
                <button
                  onClick={() => {
                    reset(phase === 2 ? 0 : phase)
                    if (phase !== 2 && narrate && !paused) audio.play()
                  }}
                  aria-label="Показать ещё раз"
                >
                  <RotateCcw />
                  <span>Ещё раз</span>
                </button>
                <button
                  className="aw-main"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && event.repeat) event.preventDefault()
                  }}
                  onClick={(event) => {
                    if (!repeated(event.currentTarget, event.nativeEvent as PointerEvent)) advance()
                  }}
                >
                  {another
                    ? 'Ещё штрих'
                    : phase === 0
                      ? 'Вместе'
                      : phase === 1
                        ? 'Теперь я'
                        : 'Готово'}
                  {phase === 2 ? <Flower2 /> : <ArrowRight />}
                </button>
              </div>
              {audio.failed && (
                <small role="status">Не удалось включить голос. Подсказка рядом с Лучиком.</small>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}
