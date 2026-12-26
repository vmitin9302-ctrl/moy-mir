import { useId } from 'react'
import type { Picture } from '../../content/lessons/adventures'

const palette = {
  circle: ['#93efff', '#3abade', '#2374b2'],
  square: ['#ffe797', '#ffbc44', '#d37a19'],
  triangle: ['#ffb69b', '#ff765f', '#cb434d'],
}

export function TileArt({ item }: { item: Picture }) {
  const id = useId()
  const paint = 'url(#' + id + ')'
  if (item === 'circle' || item === 'square' || item === 'triangle') {
    const [light, base, edge] = palette[item]
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id={id} x2=".35" y2="1">
            <stop stopColor={light} />
            <stop offset=".72" stopColor={base} />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="41" ry="6" fill="#113264" opacity=".1" />
        {[6, 0].map((y) => (
          <g key={y} transform={'translate(0 ' + y + ')'} fill={y ? edge : paint}>
            {item === 'circle' ? (
              <circle cx="60" cy="56" r="44" />
            ) : item === 'square' ? (
              <rect x="18" y="14" width="84" height="84" rx="9" />
            ) : (
              <path d="M54 14Q60 4 66 14L110 91Q115 101 103 101H17Q5 101 10 91Z" />
            )}
          </g>
        ))}
        <path
          d={
            item === 'circle'
              ? 'M31 43 Q35 30 50 27'
              : item === 'square'
                ? 'M29 43V26H58'
                : 'M36 65L59 27'
          }
          stroke="white"
          strokeOpacity=".6"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    )
  }
  if (item === 'hollow' || item === 'nest' || item === 'pond')
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <clipPath id={id}>
            <circle cx="60" cy="60" r="57" />
          </clipPath>
        </defs>
        <g clipPath={paint}>
          <path fill="#bbecfb" d="M0 0h120v120H0z" />
          <path fill="#b1df78" d="M0 35Q32 4 48 42Q87 16 120 37V120H0" />
          {item === 'hollow' ? (
            <>
              <path fill="#b56839" d="M18 120L27 0H87L90 35L116 22V42L93 58L105 120Z" />
              <ellipse fill="#eeac67" cx="59" cy="58" rx="32" ry="39" />
              <ellipse fill="#593324" cx="59" cy="58" rx="27" ry="33" />
              <path d="M36 76Q51 52 83 68Q63 109 36 76" fill="#7c482b" />
              <path
                d="M62 107l-5 15M8 93L12 71M88 7L90 18M82 91L86 104"
                stroke="#864526"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                fill="#589b35"
                d="M75 22Q75 -6 109 -5Q102 26 75 22M75 22Q47 16 56 0Q78 -1 75 22"
              />
            </>
          ) : item === 'pond' ? (
            <>
              <path fill="#66cddf" d="M0 54Q61 33 120 55V120H0" />
              <path d="M20 52V17M30 50V27M99 54L105 22" stroke="#558438" strokeWidth="4" />
              <path
                d="M20 32V18M30 41V29M103 39L105 22"
                stroke="#975329"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M10 64H38M55 54H74M88 66H117M52 99H78M21 92H31"
                stroke="white"
                strokeWidth="4"
                opacity=".84"
                strokeLinecap="round"
              />
              <ellipse cx="73" cy="82" rx="23" ry="8" fill="#339660" />
              <path
                d="M73 82Q45 75 58 64L69 71Q73 48 78 70Q101 56 90 74Q84 82 73 82"
                fill="#ff89a9"
              />
            </>
          ) : (
            <>
              <path d="M0 99Q30 87 120 87" stroke="#824825" strokeWidth="17" />
              <path fill="#ae6437" d="M12 60Q60 33 108 60Q104 95 60 95Q17 93 12 60" />
              <ellipse fill="#663924" cx="60" cy="58" rx="45" ry="13" />
              {[42, 67].map((x) => (
                <ellipse key={x} fill="#fff8e8" cx={x} cy="48" rx="13" ry="17" />
              ))}
              <path
                d="M9 60L84 76M25 83L100 63M44 91L99 74M18 72L69 90M9 56L58 67M54 69L110 53"
                stroke="#e8a454"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path fill="#33884a" d="M81 38Q82 7 116 6Q112 37 81 38" />
            </>
          )}
        </g>
      </svg>
    )
  return (
    <svg viewBox="0 0 140 120" aria-hidden="true">
      {item === 'fish' ? (
        <>
          <path d="M100 57Q150 1 131 60Q149 120 100 65" fill="#ee7551" />
          <path d="M54 28Q53 2 76 12L97 39" fill="#ff715a" />
          <ellipse fill="#ffa92e" cx="62" cy="60" rx="54" ry="37" />
          <path
            d="M58 27Q80 57 58 93M82 31Q102 58 83 89"
            stroke="#fff2cd"
            strokeWidth="10"
            fill="none"
          />
          <path d="M57 69Q96 48 80 78Q66 90 57 69" fill="#ef6b3e" />
          <circle fill="white" cx="32" cy="49" r="14" />
          <circle fill="#15334b" cx="30" cy="49" r="9" />
          <circle fill="white" cx="27" cy="46" r="3" />
          <path
            d="M21 69Q30 78 39 68"
            stroke="#73311d"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          {item === 'bird' ? (
            <>
              <path d="M72 28Q89 -8 55 13L44 8Q35 13 59 27" fill="#5288c5" />
              <ellipse cx="70" cy="65" rx="47" ry="45" fill="#65aeeb" />
              <ellipse cx="70" cy="83" rx="29" ry="26" fill="#e6f6fd" />
              <path
                fill="#3976ad"
                d="M32 51Q-10 42 14 83Q32 99 32 51M108 51Q150 42 126 83Q108 99 108 51"
              />
              <path d="M57 63Q70 51 83 63L70 73" fill="#ed8c29" />
              <path
                d="M50 109h10M80 109h10"
                stroke="#ef922d"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                fill="#d15f2b"
                d="M75 110Q144 111 136 35Q119 2 101 24Q84 41 110 54Q122 70 82 76"
              />
              <path
                fill="#ff9233"
                d="M65 106Q35 113 39 68L22 44Q15 -9 32 8L49 26L72 25L90 5Q105 10 97 45Q117 73 88 81Q93 108 65 106"
              />
              <ellipse cx="59" cy="54" rx="46" ry="34" fill="#ff9638" />
              <ellipse cx="60" cy="86" rx="18" ry="22" fill="#ffedc9" />
              <ellipse cx="59" cy="70" rx="30" ry="16" fill="#fff4de" />
              <path fill="#51363c" d="M51 64Q60 58 67 64Q60 77 51 64" />
              <path d="M53 73Q59 80 65 73" fill="none" stroke="#51363c" strokeWidth="3" />
            </>
          )}
          {[-18, 18].map((x) => (
            <g key={x} transform={'translate(' + (x + (item === 'bird' ? 70 : 59)) + ' 48)'}>
              <ellipse rx="7.5" ry="10" fill="#193548" />
              <circle cx="-2" cy="-3" r="3" fill="white" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}

export function Rocket({ parts, launch }: { parts: Picture[]; launch: boolean }) {
  const has = (part: Picture) => parts.includes(part)
  return (
    <svg className={launch ? 'launch' : ''} viewBox="0 0 160 200" aria-hidden="true">
      {launch && <path d="M55 144Q56 173 80 198Q103 170 105 144" fill="#ffbc36" />}
      <path d="M60 139H100L108 157H52Z" fill="#526794" />
      <path d="M55 80Q12 72 20 151L58 134M105 80Q148 72 140 151L102 134" fill="#ee6352" />
      <g fill="#e3eaf9" stroke="#8a9bb6" strokeDasharray="5 5" strokeWidth="3">
        <path
          d="M41 64L80 7L119 64Z"
          fill={has('triangle') ? '#ff785e' : undefined}
          stroke={has('triangle') ? 'none' : undefined}
        />
        <rect
          x="40"
          y="65"
          width="80"
          height="80"
          rx="7"
          fill={has('square') ? '#ffcd55' : undefined}
          stroke={has('square') ? 'none' : undefined}
        />
        <circle
          cx="80"
          cy="103"
          r="24"
          fill={has('circle') ? '#58c3eb' : undefined}
          stroke={has('circle') ? 'white' : undefined}
          strokeDasharray={has('circle') ? 'none' : undefined}
        />
      </g>
      {has('circle') && (
        <>
          <circle cx="70" cy="99" r="4" fill="#163047" />
          <circle cx="90" cy="99" r="4" fill="#163047" />
          <path
            d="M74 110Q80 117 86 110"
            stroke="#163047"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}
