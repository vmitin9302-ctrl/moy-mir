import { Check } from 'lucide-react'
import type { Game } from '../../content/lessons/shortGames'

const pictures = {
  find: [
    'Поиск',
    <>
      <path strokeWidth="8" d="m29 29 11 11" />
      <path stroke="#ff965e" strokeWidth="4" d="m29 29 11 11" />
      <circle cx="19" cy="19" r="14" fill="#92e0eb" />
      <path d="M11 19q1-7 8-8" stroke="white" strokeWidth="4" />
    </>,
  ],
  pairs: [
    'Пары',
    <>
      {[6, 24].map((x, i) => (
        <g key={x} transform={'rotate(' + (i ? 9 : -9) + ' ' + (x + 9) + ' 24)'}>
          <rect x={x} y="9" width="18" height="30" rx="4" fill="#fff9dd" />
          <circle cx={x + 9} cy="25" r="5" fill="#ff7867" />
          <path d={'M' + (x + 9) + ' 20q0-5 4-5'} />
        </g>
      ))}
    </>,
  ],
  chain: [
    'Собери',
    <>
      <path fill="#ffc556" d="M5 18h9a6 6 0 1 1 11 0h9v8a6 6 0 1 1 0 11v5H5v-9a5 5 0 1 0 0-10z" />
      <path d="M13 22h9" stroke="#fff9db" strokeWidth="3" />
    </>,
  ],
  group: [
    'Собери',
    <>
      <path d="M12 24q2-20 12-20t12 20" fill="none" />
      <circle cx="17" cy="21" r="8" fill="#99d776" />
      <circle cx="31" cy="20" r="9" fill="#ff836c" />
      <path fill="#ffca6c" d="M4 23h40l-4 14q-1 5-6 5H14q-5 0-6-5z" />
      <path d="M15 29l1 7m8-7v7m9-7-1 7" />
    </>,
  ],
  memory: [
    'Повтори',
    <>
      <path fill="white" d="M3 24Q24-5 45 24 24 53 3 24Z" />
      <circle cx="24" cy="24" r="10" fill="#64cde0" />
      <circle cx="24" cy="24" r="5" fill="#203853" />
      <circle cx="21" cy="21" r="3" stroke="none" fill="white" />
    </>,
  ],
  choice: [
    'Выбор',
    <>
      <path
        d="M14 6h20q10 0 10 10v10q0 10-10 10H22l-11 7 1-7q-8-1-8-10V16Q4 6 14 6Z"
        fill="#fff8e9"
      />
      <path fill="#ff8791" d="M24 30C2 16 19 10 24 17c6-7 22-1 0 13Z" />
    </>,
  ],
  path: [
    'Путь',
    <>
      <path fill="#ffa065" d="M14 24 4 12v24l10-12" />
      <ellipse cx="28" cy="24" rx="16" ry="13" fill="#ffc35d" />
      <path d="M23 13q-9 11 0 22" stroke="white" strokeWidth="4" />
      <circle cx="36" cy="22" r="2" fill="#203853" />
      <circle cx="14" cy="7" r="3" fill="#97eff5" />
    </>,
  ],
  make: [
    'Придумай',
    <>
      <path fill="#ffdba4" d="M6 23A19 18 0 1 1 43 23q-3 10-12 7-8-1-5 6 3 9-9 5Q5 36 6 23Z" />
      <circle cx="15" cy="20" r="4" fill="#fd7360" />
      <circle cx="25" cy="13" r="4" fill="#ffee60" />
      <circle cx="35" cy="21" r="4" fill="#75d1cc" />
      <circle cx="17" cy="32" r="3" fill="white" />
    </>,
  ],
  postcard: [
    'Открытка',
    <>
      <rect x="3" y="8" width="42" height="32" rx="5" fill="#fff9ee" />
      <path d="M8 13h32v22H8z" fill="#9fe3fa" stroke="none" />
      <circle cx="31" cy="20" r="5" fill="#ffce4c" stroke="none" />
      <path d="m8 32 11-11 9 9 6-5 6 6v4H8z" fill="#58b68a" stroke="none" />
    </>,
  ],
} as const

type Props = {
  games: Game[]
  index: number
  completed: boolean[]
  jump: (i: number) => void
}

export function GameSteps({ games, index, completed, jump }: Props) {
  return (
    <div className="sg-steps" role="group" data-count={games.length} aria-label="Выбор шага">
      {games.map((game, i) => {
        const kind = game.kind === 'pick' ? 'find' : game.kind
        const [name, drawing] = pictures[kind === 'make' && games.length === 4 ? 'postcard' : kind]
        return (
          <button
            key={i}
            title={name + ' · ' + game.prompt}
            aria-current={i === index ? 'step' : undefined}
            aria-label={'Шаг ' + (i + 1)}
            aria-description={completed[i] ? 'Уже выполнено' : undefined}
            onClick={() => jump(i)}
          >
            <span className="sg-step-id">
              {completed[i] && i !== index ? <Check aria-hidden="true" /> : i + 1}
            </span>
            <svg
              viewBox="0 0 48 48"
              stroke="#283d55"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {drawing}
            </svg>
            <span className="sg-step-caption" aria-hidden="true" data-name={name} />
          </button>
        )
      })}
    </div>
  )
}

// The fingertip rests just inside the target. The drawing never captures a touch.
export function PointingHand() {
  return (
    <svg className="sg-hand" viewBox="0 0 64 72" fill="none" aria-hidden="true">
      <g stroke="#263955" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M21 51C15 45 9 39 6 33Q5 27 10 26Q13 25 20 32L17 12C16 4 26 3 28 10L31 24C31 19 40 19 41 25C44 21 51 24 51 29Q60 28 59 39C59 48 55 52 51 57L26 58Z"
          fill="#fff9df"
        />
        <path d="M21 33 25 39M31 24l1 6m9-5 1 6m9-2v5" />
        <path d="M26 50Q42 56 53 47L49 57H28Z" fill="#f4d29e" stroke="none" />
        <rect x="22" y="53" width="33" height="13" rx="5" fill="#28b5a1" />
        <circle cx="46" cy="59.5" r="2.5" fill="#fff191" stroke="none" />
      </g>
    </svg>
  )
}
