import { useEffect, useRef, useState } from 'react'
import { ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import type { WorldId } from '../../content/lessons/library'
import { cartoons, shotSeconds } from '../../content/lessons/cartoons'
import { label, packs } from '../../content/lessons/shortGames'
import { guideNames, guidePics } from '../character-system/guideData'
import { drawCartoon, filmToys, type FilmArt } from '../character-system/cartoon'
import { cadence } from '../character-system/cadence'
import { articulation } from '../character-system/expression'
import { toyPic, worldPics } from '../character-system/worlds'
import { useNarration } from './Narration'
import type { Preferences } from './preferences'
import './cartoon.css'

type Props = {
  world: WorldId
  prefs: Preferences
  still: boolean
  paused: boolean
  pause: (on: boolean) => void
  readAloud: (on: boolean) => void
  handOver: () => void
}

export default function Cartoon({
  world,
  prefs,
  still,
  paused,
  pause,
  readAloud,
  handOver,
}: Props) {
  const { script, moves } = cartoons[world]
  const hero = packs[world].hero
  const [shot, show] = useState(0)
  const [art, loaded] = useState<FilmArt | null>(null)
  const [failed, fallback] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const caption = useRef<HTMLHeadingElement>(null)
  const elapsed = useRef(0)
  const ready = !!art || failed
  const manual = still || failed
  const last = shot === script.length - 1
  const line = script[shot]
  const audio = useNarration(
    line,
    paused || !ready,
    prefs,
    hero === 'tosha' ? 'tractor' : undefined,
    shot,
  )
  const speech = useRef(audio)
  speech.current = audio
  const speed = Math.min(1, prefs.rate / 0.9)

  useEffect(() => {
    caption.current?.focus()
    let active = true
    const images: FilmArt = {}
    async function load() {
      if (!canvas.current?.getContext('2d')) return fallback(true)
      try {
        await Promise.all(
          ['background', ...filmToys[world]].map(async (key) => {
            const image = new Image()
            image.src = key === 'background' ? worldPics[world] : toyPic(key)
            await image.decode()
            images[key] = image
          }),
        )
        if (active) loaded(images)
      } catch {
        if (active) fallback(true)
      }
    }
    void load()
    function hide() {
      if (document.hidden) pause(true)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', hide)
    }
  }, [world, pause])

  function advance(index: number) {
    elapsed.current = 0
    show(index)
  }
  useEffect(() => {
    const c = canvas.current?.getContext('2d')
    if (!art || !c || failed) return
    let frame = 0
    let previous = performance.now()
    const accept = cadence(30)
    const paint = (now: number) => {
      if (accept(now)) {
        const word = speech.current.word
        const age =
          word?.mediaTime?.() ??
          (now - (word?.started ?? now)) * 0.001 * (word?.pace ?? 1) + (word?.offset ?? 0)
        const mouth = !manual && word?.timeline ? articulation(word.timeline.cues, age) : undefined
        if (!manual && !paused && !document.hidden)
          elapsed.current += Math.min(0.1, Math.max(0, now - previous) * 0.001) * speed
        previous = now
        const t = manual ? shotSeconds * 0.95 : Math.min(shotSeconds, elapsed.current)
        drawCartoon(c, world, art, shot, t, mouth)
        if (
          !paused &&
          !manual &&
          !document.hidden &&
          t >= shotSeconds &&
          !speech.current.speaking
        ) {
          if (last) handOver()
          else advance(shot + 1)
          return
        }
      }
      if (!manual && !paused) frame = requestAnimationFrame(paint)
    }
    paint(previous)
    return () => cancelAnimationFrame(frame)
  }, [art, failed, world, shot, manual, paused, speed, last, handOver])

  return (
    <section
      className="film"
      aria-label={'Мультик. ' + guideNames[hero]}
      data-shot={shot}
      data-still={manual}
    >
      <div className="film-screen">
        {failed ? (
          <div className="film-paper">
            <img src={guidePics[hero]} alt={guideNames[hero]} />
            <strong>{moves.slice(0, shot).map(label).join(' → ')}</strong>
          </div>
        ) : (
          <canvas
            ref={canvas}
            width="1440"
            height="690"
            role="img"
            aria-label={guideNames[hero] + '. ' + line}
          />
        )}
        {!ready && <span>Готовим мультик…</span>}
      </div>
      <div className="film-caption">
        <h1 ref={caption} tabIndex={-1} aria-live="polite">
          {line}
        </h1>
        <div className="film-dots" aria-hidden="true">
          {script.map((_, i) => (
            <i key={i} data-past={i < shot} data-current={i === shot} />
          ))}
        </div>
      </div>
      <div className="film-actions">
        <button aria-pressed={prefs.narrate} onClick={() => readAloud(!prefs.narrate)}>
          {prefs.narrate ? <Volume2 /> : <VolumeX />}
          {prefs.narrate ? 'Выключить голос' : 'Включить голос'}
        </button>
        {shot > 0 && (
          <button onClick={() => advance(0)}>
            <RotateCcw />
            Сначала
          </button>
        )}
        {manual && !last && (
          <button className="film-go" onClick={() => advance(shot + 1)}>
            Дальше
            <ArrowRight />
          </button>
        )}
        <button className={!manual || last ? 'film-go' : ''} onClick={handOver}>
          Мой ход
          <ArrowRight />
        </button>
      </div>
      {audio.failed && <small role="alert">Голос недоступен. Можно смотреть по картинкам.</small>}
    </section>
  )
}
