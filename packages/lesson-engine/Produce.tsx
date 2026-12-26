import { useId } from 'react'
import type { Item } from './engine'

export const names = {
  red: 'Красное яблоко',
  gold: 'Жёлтое яблоко',
  green: 'Зелёное яблоко',
  pear: 'Груша',
  cucumber: 'Огурец',
  carrot: 'Морковь',
}
const colours = {
  red: ['#ff8473', '#f53a36', '#b91532'],
  gold: ['#fff299', '#ffc625', '#ed8913'],
  green: ['#dbfa78', '#8bcb35', '#478d29'],
  pear: ['#fff2a1', '#ffd244', '#ed9921'],
  cucumber: ['#bbec70', '#5bb33e', '#25763b'],
  carrot: ['#ffbe44', '#ff822d', '#dd4a17'],
}
export function Produce({ item }: { item: Item }) {
  const id = useId()
  const [light, mid, dark] = colours[item]
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className="mm-produce">
      <defs>
        <radialGradient id={id} cx=".32" cy=".24" r=".8">
          <stop stopColor={light} />
          <stop offset=".55" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="109" rx="34" ry="5" fill="#78531b" opacity=".12" />
      {item === 'carrot' ? (
        <g transform="rotate(32,60,65)">
          <path
            d="M57 37Q28 17 42 12Q49 9 54 23Q46 1 59 1Q67 0 65 23Q79 2 83 14Q86 23 62 39"
            fill="#48a644"
          />
          <path d="M34 50C28 22 93 22 86 50Q75 113 60 118Q48 115 34 50" fill={`url(#${id})`} />
          <path
            d="M37 53L51 55M79 66L66 67M49 86L58 87"
            stroke="#c36120"
            strokeWidth="4"
            opacity=".6"
            strokeLinecap="round"
          />
        </g>
      ) : item === 'cucumber' ? (
        <g transform="rotate(33,60,60)">
          <path
            d="M40 26C33 0 79 -2 83 24Q90 80 70 103C53 129 16 105 34 81Q46 60 40 26"
            fill={`url(#${id})`}
          />
          <path
            d="M51 21Q60 62 41 92M68 20Q79 64 56 98"
            stroke="white"
            strokeOpacity=".44"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="1 12"
            fill="none"
          />
        </g>
      ) : (
        <>
          <path
            d="M60 38Q63 20 51 10"
            fill="none"
            stroke="#865335"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path d="M61 22Q67 0 97 6Q87 28 61 22" fill="#50a638" />
          <path d="M61 22Q78 10 95 7" stroke="#317638" strokeWidth="2" fill="none" />
          <path
            fill={`url(#${id})`}
            d={
              item === 'pear'
                ? 'M44 40C50 19 71 23 76 40C84 66 103 65 99 89C94 119 22 119 21 87C19 66 38 62 44 40'
                : 'M60 34C9 11 3 69 29 101C40 114 52 104 60 107C81 114 93 105 104 74C115 34 90 20 60 34'
            }
          />
          <path
            d={item === 'pear' ? 'M35 83Q36 76 43 71' : 'M31 59Q32 46 43 43'}
            stroke="white"
            strokeOpacity=".6"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
    </svg>
  )
}
