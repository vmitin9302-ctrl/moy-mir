import { useEffect, useId, useState } from 'react'

export function Meadow() {
  const id = useId()
  const [compact, setCompact] = useState(() => matchMedia('(max-aspect-ratio: 4/5)').matches)
  useEffect(() => {
    const query = matchMedia('(max-aspect-ratio: 4/5)')
    const change = () => setCompact(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  // Compensate for the panoramic viewBox on a portrait device.
  const aspect = compact ? 0.34 : 1
  return (
    <svg className="farm-land" aria-hidden="true" viewBox="0 0 1200 600" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#d6ed8d" />
          <stop offset="1" stopColor="#8ed279" />
        </linearGradient>
        <g id={id + 'cloud'} fill="#fff" transform={`scale(1 ${aspect})`}>
          <ellipse rx="87" ry="16" />
          <circle cx="-31" cy="-12" r="23" />
          <circle cy="-22" r="34" />
          <circle cx="36" cy="-10" r="22" />
        </g>
        <g id={id + 'bloom'} transform={`scale(${compact ? 1.8 : 1} ${compact ? 0.56 : 1})`}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} transform={`rotate(${a})`} rx="3.1" ry="5.4" cy="-5" fill="#fffefa" />
          ))}
          <circle r="4.6" fill="#ffc254" />
        </g>
      </defs>
      <g opacity=".76">
        <use href={'#' + id + 'cloud'} x="84" y="104" />
        <use href={'#' + id + 'cloud'} x="923" y="85" />
        <use href={'#' + id + 'cloud'} transform="translate(1120 151) scale(.59)" />
        <use href={'#' + id + 'cloud'} transform="translate(287 159) scale(.62)" />
      </g>
      <path
        fill="#87c8ac"
        d="M0 256 Q125 127 333 251 Q435 142 656 239 Q766 174 927 247 Q1130 173 1200 217 V420 H0Z"
      />
      <path fill="#9cd577" d="M0 222 Q234 207 425 332 Q856 212 1200 260 V420 H0Z" />
      <g
        transform={compact ? 'translate(808 227) scale(1.8 .56)' : 'translate(1005 186)'}
        strokeLinecap="round"
      >
        <path fill="#d37455" d="M0 53L52 6L110 59V116H0Z" />
        <path fill="#ed9963" d="M110 59H204V116H110Z" />
        <path fill="#58788a" d="M52 6H157L210 61H109Z" />
        <path
          fill="#964e41"
          stroke="#fff3cf"
          strokeWidth="6"
          d="M27 118V65H81V118ZM27 65L81 118M81 65L27 118"
        />
        <path fill="none" stroke="#fff3cf" strokeWidth="9" d="M-8 61L52 6L110 61H209" />
        <circle cx="53" cy="42" r="11" fill="#84c1d7" stroke="#fff3cf" strokeWidth="5" />
        {[130, 164].map((x) => (
          <rect
            key={x}
            x={x}
            y="77"
            width="18"
            height="22"
            rx="2"
            stroke="#fff3cf"
            strokeWidth="5"
            fill="#84c1d7"
          />
        ))}
      </g>
      <path fill={`url(#${id})`} d="M0 302 Q184 250 510 305 T1200 278 V600H0Z" />
      <path
        fill="#fbe3a1"
        d="M792 312 Q420 369 602 442 Q666 482 151 600 H1099 Q1043 531 753 452 T804 312Z"
      />
      <g stroke="#fff6d7" strokeWidth="10" strokeLinecap="round">
        <path d="M0 289L318 319 M0 312L318 342 M894 312L1200 283 M894 335L1200 306" />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M${15 + i * 58} ${276 + i * 5.5}v51 M${1185 - i * 54} ${270 + i * 5}v51`} />
        ))}
      </g>
      {Array.from({ length: 29 }, (_, i) => (
        <use
          href={'#' + id + 'bloom'}
          key={i}
          transform={`translate(${(i % 2 ? 842 : 6) + ((i * 121) % 350)} ${365 + ((i * 71) % 229)}) scale(${0.4 + (i % 4) * 0.23})`}
        />
      ))}
    </svg>
  )
}

export function Fox() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 215" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="98" cy="201" rx="86" ry="10" fill="#34513433" />
      <path fill="#fff7df" d="M91 193Q13 212 6 109Q47 117 61 150Z" />
      <path fill="#f67b29" d="M88 190Q34 210 15 151L32 157L31 142L46 148L47 132Q86 143 88 190" />
      <ellipse cx="99" cy="150" rx="42" ry="47" fill="#ee742d" />
      <ellipse cx="99" cy="157" rx="26" ry="29" fill="#fff7df" />
      <path
        stroke="#19aeaa"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
        d="M67 117Q102 136 132 117L141 140"
      />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(99 0) scale(${s} 1)`}>
          <ellipse cx="23" cy="190" rx="21" ry="11" fill="#814433" />
          <path fill="#f67b29" d="M20 34Q57 -6 64 6Q76 24 68 74Z" />
          <path fill="#ffbea5" d="M34 31L59 16L61 50Z" />
        </g>
      ))}
      <path fill="#ff8d36" d="M21 84Q34 25 99 25Q164 25 177 84Q162 120 99 122Q36 120 21 84" />
      <path fill="#fff7df" d="M21 84Q48 73 99 94Q150 73 177 84Q162 120 99 122Q36 120 21 84" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={99 + 30 * s} cy="70" rx="10" ry="13" fill="#402e38" />
          <circle cx={96 + 30 * s} cy="66" r="4" fill="#fff" />
          <ellipse cx={99 + 48 * s} cy="88" rx="10" ry="5" fill="#ffad91" />
        </g>
      ))}
      <path fill="#402e38" d="M88 91Q99 83 110 91Q99 111 88 91" />
      <path
        fill="none"
        stroke="#402e38"
        strokeWidth="3"
        strokeLinecap="round"
        d="M87 103Q99 114 111 103"
      />
    </svg>
  )
}

export function Tractor() {
  return (
    <svg aria-hidden="true" viewBox="0 0 215 180" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="107" cy="169" rx="100" ry="9" fill="#34513433" />
      <rect x="53" y="26" rx="17" width="118" height="120" fill="#138d87" />
      <rect x="63" y="28" rx="14" width="83" height="64" fill="#fffce7" />
      <rect x="44" y="13" width="136" height="22" rx="11" fill="#ffb933" />
      {[86, 121].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="63" rx="8" ry="12" fill="#233849" />
          <circle cx={x - 2} cy="59" r="3.4" fill="white" />
        </g>
      ))}
      <rect x="26" y="87" width="136" height="60" rx="19" fill="#1dbbb1" />
      <path
        d="M60 108Q73 128 89 108"
        fill="none"
        stroke="#233849"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[42, 107].map((x) => (
        <circle key={x} cx={x} cy="104" r="10" fill="#ffe27e" />
      ))}
      {[29, 116, 170].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 2 ? 126 : 142}) scale(${i === 2 ? 1.45 : 1})`}>
          <circle r="28" fill="#2d4657" />
          <circle r="17" fill="#ffbc42" />
          <circle r="8" fill="#ffedbf" />
        </g>
      ))}
    </svg>
  )
}
