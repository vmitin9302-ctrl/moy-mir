import { toyPic } from '../character-system/worlds'
import { useId } from 'react'

const icons: Record<string, string> = {
  '↑': 'Вверх',
  '↓': 'Вниз',
  '←': 'Влево',
  '→': 'Вправо',
  '●': 'Круг',
  '■': 'Квадрат',
  '▲': 'Треугольник',
  '★': 'Звезда',
  '◆': 'Ромб',
  '?': 'Вопросительный знак',
  '!': 'Восклицательный знак',
  '.': 'Точка',
  '○': 'Пустой круг',
  '□': 'Пустой квадрат',
  '△': 'Пустой треугольник',
  '+': 'Плюс',
  '−': 'Минус',
  '=': 'Равно',
  '<': 'Меньше',
  '>': 'Больше',
}
const toys: Record<string, string> = {
  мяч: 'ball',
  мишка: 'bear',
  груша: 'pear',
  груши: 'pear',
  яблоко: 'apple',
  яблоки: 'apple',
  яблоку: 'apple',
  морковь: 'carrot',
  мёд: 'honey',
  хлеб: 'bun',
  сыр: 'cheese',
  сок: 'juice',
  сом: 'catfish',
  сон: 'rest',
  мост: 'bridge',
  дом: 'house',
  пруд: 'pond',
  шарф: 'scarf',
  носки: 'socks',
  сапоги: 'boots',
  дождевик: 'coat',
  шапка: 'cap',
  гнездо: 'nest',
  рыбка: 'fish',
  автобус: 'bus',
  мячик: 'ball',
  машина: 'car',
  вода: 'drink',
  ракета: 'rocket3',
  грусть: 'sad',
  радость: 'glad',
  улыбкой: 'glad',
  удивление: 'surprised',
  пауза: 'rest',
  отдых: 'rest',
  квадрат: 'square',
  круг: 'circle',
  треугольник: 'triangle',
}
const paths: Record<string, string> = {
  '●': 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84',
  '■': 'M20 8h60q12 0 12 12v60q0 12-12 12H20Q8 92 8 80V20Q8 8 20 8',
  '▲': 'M44 11Q50 0 56 11L94 80Q99 91 87 91H13Q1 91 6 80Z',
  '◆': 'M45 7Q50 2 55 7L93 45Q98 50 93 55L55 93Q50 98 45 93L7 55Q2 50 7 45Z',
  '★': 'M47 8Q50 1 54 8L67 33L93 37Q100 38 94 44L75 63L79 89Q79 96 72 92L50 80L26 92Q19 96 20 89L25 63L5 44Q0 39 7 37L33 33Z',
}
const empty: Record<string, string> = { '○': '●', '□': '■', '△': '▲' }
const colors: Record<string, string[]> = {
  '●': ['#fc9675', '#cf4931', '#a63520'],
  '■': ['#91dbff', '#258acd', '#11689d'],
  '▲': ['#7ce4c1', '#189885', '#157469'],
  '◆': ['#d9a2fa', '#9054cb', '#6332ac'],
  '★': ['#fff5ac', '#f8b133', '#bd6c13'],
}
const symbol = /^[●■▲★◆○□△ ]+$/u
export function pron(text: string) {
  if (icons[text]) return icons[text]
  if (symbol.test(text))
    return [...text]
      .filter((t) => t !== ' ')
      .map((t) => icons[t])
      .join(', ')
  return text.replace(/[●■▲★◆○□△←↑↓→]/gu, (c) => ' ' + icons[c] + ' ')
}
function Bead({ code }: { code: string }) {
  const id = useId()
  const shape = empty[code] ?? code
  const [a, b, c] = colors[shape]
  return (
    <svg aria-hidden viewBox="0 0 100 106" focusable="false">
      <defs>
        <linearGradient id={id} x1=".15" y1="0" x2=".76" y2="1">
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      {!empty[code] && <path d={paths[shape]} fill={c} transform="translate(0 5)" />}
      <path
        d={paths[shape]}
        fill={empty[code] ? 'none' : 'url(#' + id + ')'}
        stroke={empty[code] ? 'currentColor' : c}
        strokeWidth={empty[code] ? 7 : 3}
      />
    </svg>
  )
}
function Hand({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 100 108" aria-hidden>
      <g stroke="#813f2d" strokeWidth="2.8" strokeLinejoin="round" fill="#ffcf99">
        <rect x="29" y="82" width="50" height="20" rx="6" fill="#64c9bd" />
        {open ? (
          <path d="M32 89Q22 84 8 56C4 48 14 43 19 49L28 60 22 23Q22 12 34 16L40 42 38 12Q38 0 51 9L55 41 57 16Q61 5 70 16L69 45 76 29Q84 20 89 32L83 65Q81 84 72 89Z" />
        ) : (
          <>
            <rect x="19" y="34" width="67" height="55" rx="17" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={21 + i * 16} y={i === 1 ? 22 : 26} width="16" height="33" rx="8" />
            ))}
            <path d="M24 78Q4 63 16 46Q23 40 47 44Q60 49 49 59L34 62" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
}
function Pizza({ piece }: { piece: string }) {
  const half = piece === 'Половина',
    quarter = piece === 'Четверть'
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <path
        fill="#ffce62"
        stroke="#b65f29"
        strokeWidth="7"
        strokeLinejoin="round"
        d={
          half
            ? 'M50 7A43 43 0 0 1 50 93Z'
            : quarter
              ? 'M50 7A43 43 0 0 1 93 50H50Z'
              : 'M50 7A43 43 0 1 1 50 93A43 43 0 1 1 50 7'
        }
      />
      <circle cx="65" cy="34" r="8" fill="#cf5536" />
      {!quarter && <circle cx="65" cy="64" r="8" fill="#cf5536" />}
      {!half && !quarter && (
        <>
          <circle cx="35" cy="64" r="8" fill="#cf5536" />
          <circle cx="35" cy="34" r="8" fill="#cf5536" />
        </>
      )}
    </svg>
  )
}
const pizzaPieces = ['Половина', 'Четверть', 'Целая', 'Целая пицца', 'Целое']
const hands = ['Ладонь', 'Ладонь открыта', 'Открытая ладонь', 'Кулак']
export function illustrated(text: string) {
  return !!toys[text.toLocaleLowerCase('ru')] || pizzaPieces.includes(text) || hands.includes(text)
}
export function Token({ text, showArt = true }: { text: string; showArt?: boolean }) {
  if (symbol.test(text))
    return (
      <span className="pi-beads" role="img" aria-label={pron(text)}>
        {[...text].map((c, i) => (c === ' ' ? <i key={i} /> : <Bead key={i} code={c} />))}
      </span>
    )
  if (icons[text])
    return (
      <span className="pi-token" role="img" aria-label={icons[text]}>
        {text}
      </span>
    )
  if (!showArt) return <>{text}</>
  const toy = toys[text.toLocaleLowerCase('ru')]
  const src = toy && toyPic(toy)
  const art = src ? (
    <img src={src} alt="" />
  ) : hands.includes(text) ? (
    <Hand open={text !== 'Кулак'} />
  ) : pizzaPieces.includes(text) ? (
    <Pizza piece={text} />
  ) : null
  if (art)
    return (
      <span className="pi-illustrated">
        {art}
        {text}
      </span>
    )
  return <>{text}</>
}
