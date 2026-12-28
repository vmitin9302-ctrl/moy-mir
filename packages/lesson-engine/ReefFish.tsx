// The piece lives in its destination cell. Only the last legal move is illustrated,
// so a reset or a quick second tap never draws a diagonal route across a rock.
export default function ReefFish({ delta }: { delta: number }) {
  const dir =
    delta === -1
      ? 'left'
      : delta === 1
        ? 'right'
        : delta === 3
          ? 'down'
          : delta === -3
            ? 'up'
            : undefined
  return (
    <span className="sg-fish" data-swim={dir} aria-hidden="true">
      <svg
        viewBox="0 0 112 100"
        fill="#ffae38"
        stroke="#91412e"
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform={delta === -1 ? 'translate(112 0) scale(-1 1)' : undefined}>
          <path d="M39 30 Q49 6 75 17 L83 34 M39 69 Q52 94 69 76" fill="#ff9354" />
          <path className="sg-tail" d="M36 46Q-4 7 8 49Q-3 96 36 57Z" />
          <ellipse cx="66" cy="50" rx="41" ry="29" />
          <path d="M31 55Q54 19 93 35 Q65 11 34 35Z" stroke="none" fill="#ffcd76" />
          <path
            d="M43 31Q31 51 43 69 M69 26Q58 48 69 74"
            stroke="#fffbdd"
            fill="none"
            strokeWidth="10"
          />
          <path d="M54 52Q31 47 46 64Q57 69 54 52" fill="#ff7953" strokeWidth="2.6" />
          <circle cx="84" cy="45" r="8" fill="#372b47" stroke="none" />
          <circle cx="87" cy="42" r="3.4" fill="white" stroke="none" />
          <ellipse cx="81" cy="57" rx="6" ry="3.4" fill="#fc795a" stroke="none" />
          <path d="M91 58Q97 64 104 56" fill="none" stroke="#642c36" strokeWidth="3.2" />
        </g>
      </svg>
    </span>
  )
}
