import { useEffect, useState } from 'react'
import { ArrowRight, Lightbulb, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { dialogue, duets, duetTime, secondVoice } from '../../content/lessons/duets'
import { label } from '../../content/lessons/shortGames'
import { drawDuet, duetProps } from '../character-system/duet'
import { guideNames, guidePics } from '../character-system/guideData'
import { type FilmControls, useFilm } from './Cartoon'
import Picture from './GamePicture'
import { PointingHand } from './GameSteps'
import './duet.css'

export default function Duet(
  props: FilmControls & {
    easy: boolean
    close: () => void
    onFinish?: (world: FilmControls['world']) => void
  },
) {
  const { world, prefs, readAloud, easy, close, onFinish } = props
  const [shot, setShot] = useState(0)
  const [answers, save] = useState<string[]>([])
  const [hint, showHint] = useState(false)
  const [turn, replay] = useState(0)
  const lines = dialogue(world, answers)
  const { who, text, request } = lines[shot]
  const last = shot === lines.length - 1
  useEffect(() => {
    if (last) onFinish?.(world)
  }, [last, world, onFinish])
  const line = hint && request?.hint ? request.hint : text
  const { audio, manual, failed, ready, canvas, caption } = useFilm(props, {
    shot,
    turn,
    line,
    alternate: secondVoice(who),
    duration: duetTime,
    items: duetProps[world],
    paint: (c, art, t, mouth) => drawDuet(c, world, art, shot, t, answers, mouth),
    after: last || request ? undefined : () => setShot(shot + 1),
  })
  useEffect(() => {
    if (request || last || manual) caption.current?.focus({ preventScroll: true })
  }, [shot, request, last, manual, caption])

  function repeat(withHint: boolean) {
    showHint(withHint)
    replay((v) => v + 1)
  }
  function answer(key: string) {
    if (!request || props.paused) return
    if (request.answer && key !== request.answer) return repeat(true)
    save([...answers, key])
    showHint(false)
    setShot(shot + 1)
  }
  const options = request?.options ?? []
  const alternative = options.find((key) => key !== request?.answer)
  const visible =
    easy && request?.answer && options.length > 2
      ? options.filter((key) => key === request.answer || key === alternative)
      : options
  const sound = prefs.narrate ? 'Выключить голос' : 'Включить голос'
  return (
    <section
      className="duet"
      aria-label={duets[world].title}
      data-shot={shot}
      data-speaker={who}
      data-still={manual}
    >
      <div className="film-screen">
        {failed ? (
          <div className="film-paper">
            <img src={guidePics[who]} alt={guideNames[who]} />
            <strong>{answers.map(label).join(' · ')}</strong>
          </div>
        ) : (
          <canvas
            ref={canvas}
            role="img"
            aria-label={guideNames[who] + ' говорит. ' + duets[world].title}
            width="1404"
            height="598"
          />
        )}
        {!ready && <span>Готовим мультик…</span>}
      </div>
      <div className="duet-dialogue">
        <h1 tabIndex={-1} ref={caption} aria-live="polite" aria-atomic="true">
          <span>{guideNames[who]} </span>
          {line}
        </h1>
        {request && (
          <div className="duet-choices" key={shot} role="group" aria-label={text}>
            {visible.map((key) => (
              <button
                key={key}
                data-option={key}
                aria-label={label(key)}
                data-hint={hint && key === request.answer}
                onClick={() => answer(key)}
              >
                <Picture name={key} caption />
                {hint && key === request.answer && <PointingHand />}
              </button>
            ))}
          </div>
        )}
        <div className="film-actions">
          <button
            aria-label={sound}
            title={sound}
            aria-pressed={prefs.narrate}
            onClick={() => readAloud(!prefs.narrate)}
          >
            {prefs.narrate ? <Volume2 /> : <VolumeX />}
          </button>
          {last ? (
            <>
              <button
                onClick={() => {
                  save([])
                  setShot(0)
                }}
              >
                <RotateCcw />
                Сначала
              </button>
              <button className="film-go" onClick={close}>
                Другая история
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <button onClick={() => repeat(false)}>
                <RotateCcw />
                Повторить
              </button>
              {request?.hint && !hint && (
                <button onClick={() => repeat(true)}>
                  <Lightbulb />
                  Подсказка
                </button>
              )}
              {!request && (
                <button className="film-go" onClick={() => setShot(shot + 1)}>
                  Дальше
                  <ArrowRight />
                </button>
              )}
            </>
          )}
        </div>
        {audio.failed && <small role="alert">Голос недоступен. Можно смотреть по картинкам.</small>}
      </div>
    </section>
  )
}
