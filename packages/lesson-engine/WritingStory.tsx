import type { Model } from '../../content/lessons/airWriting'
import { toyPic } from '../character-system/worlds'

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M-34 0C-63 0 -59 -35 -34 -34C-32 -61 6 -63 13 -41Q36 -50 38 -28C59 -28 58 0 36 0Z"
        fill="#d9f3ff"
        stroke="#62aecf"
        strokeWidth="2"
      />
      <path
        d="M-25 -35Q-23 -48 -9 -48"
        stroke="white"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-12 -24v3M12 -24v3M-5 -17Q0 -11 5 -17"
        stroke="#285878"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M-22 -16h5M17 -16h5" stroke="#f9a297" strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Meadow({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M15 0Q5 -35 121 -28S318 -43 304 -1Q293 19 171 13T15 0" fill="#cbe994" />
      {[46, 82, 240, 270].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? -10 : 0})`}>
          <path
            d="M0 0Q-10 -1 -12 -12Q-2 -10 0 0Q3 -12 12 -10Q10 -2 0 0V-16"
            stroke="#44845c"
            strokeWidth="2"
            fill="#7cca68"
          />
          <circle cy="-18" r="8" fill={i % 2 ? 'white' : '#ff8a87'} />
          <circle cy="-18" r="4" fill="#ffbf32" />
        </g>
      ))}
    </g>
  )
}

function Pond({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M14 0Q58 -28 163 -14T306 0Q342 30 215 45T33 31Q-4 19 14 0" fill="#abe5f7" />
      <path
        d="M51 7h60M85 20h46M195 2h62M221 18h42"
        stroke="#f2fcff"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </g>
  )
}

// Under the ink only. The very same line becomes part of the scene.
export default function WritingStory({ model: { name, word, strokes } }: { model: Model }) {
  if (word)
    return (
      <text x="160" y="242" textAnchor="middle" fill="#244960" fontSize="30" fontWeight="900">
        {Array.from(word, (ch, i) => (
          <tspan
            key={i}
            fill={ch === name ? '#ad4317' : undefined}
            textDecoration={ch === name ? 'underline' : undefined}
          >
            {ch}
          </tspan>
        ))}
      </text>
    )
  if (/^\d$/.test(name))
    return (
      <g transform="translate(113 223)">
        {Array.from({ length: 10 }, (_, i) => (
          <circle
            key={i}
            cx={(i % 5) * 24}
            cy={i < 5 ? 0 : 21}
            r="8"
            fill={i < Number(name) ? '#fdad31' : '#fff'}
            stroke={i < Number(name) ? '#ac6324' : '#b5c7ce'}
            strokeWidth="1.6"
          />
        ))}
      </g>
    )
  switch (name) {
    case 'Дождик':
      return (
        <>
          <Cloud x={160} y={41} />
          <path
            d="M98 63q-18 29 0 29t0 -29M222 90q-18 29 0 29t0 -29M81 122q-18 29 0 29t0 -29"
            fill="#64bedd"
          />
          <Meadow y={231} />
          <path
            d="M160 230v-30q-31 -19 -35 3q33 -1 35 27q3 -26 33 -26q-5 23 -33 26"
            fill="#74c969"
            stroke="#40834b"
            strokeWidth="3"
          />
          <g transform="translate(160 198)">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cy="-18" rx="12" ry="14" transform={`rotate(${a})`} fill="#ff8c80" />
            ))}
            <circle r="13" fill="#ffdf66" />
          </g>
        </>
      )
    case 'Мостик':
      return (
        <>
          <Pond y={157} />
          <path
            d="M-6 113Q42 90 77 122L56 164H-6M326 113Q278 90 243 122L264 164H326"
            fill="#9cd477"
          />
          <path d="M62 122Q160 231 258 122" stroke="#c08a56" fill="none" strokeWidth="9" />
          <path
            d="M98 122v31M131 122v48M160 122v53M189 122v48M222 122v31"
            stroke="#d7a172"
            strokeWidth="6"
          />
          <image href={toyPic('duck')} x="118" y="43" width="84" height="82" />
        </>
      )
    case 'Горка':
    case 'Скат':
      return (
        <g transform={name === 'Скат' ? 'translate(320 0) scale(-1 1)' : undefined}>
          <Meadow y={220} />
          <path d="M99 48L221 194H46L60 66Q66 48 99 48" fill="#acdd8e" />
          <image href={toyPic('ball')} x="208" y="139" width="66" height="66" />
        </g>
      )
    case 'Крыша':
      return (
        <>
          <Meadow y={229} />
          <path
            d="M72 178L160 52L248 178V225H72Z"
            fill="#ffda88"
            stroke="#bc7b42"
            strokeWidth="3"
          />
          <circle cx="160" cy="160" r="33" fill="#b6ecff" stroke="#bd774b" strokeWidth="4" />
          <path d="M160 127v66M127 160h66" stroke="white" strokeWidth="5" />
        </>
      )
    case 'Заборчик':
      return (
        <>
          <Meadow y={207} />
          <path d="M30 116H287M30 169H287" stroke="#ebb575" strokeWidth="14" />
          <path d="M65 180L101 79L137 180M183 180L219 79L255 180" fill="#ffe4ac" />
        </>
      )
    case 'Радуга':
      return (
        <>
          {['#68c992', '#ffe278', '#ff9275'].map((color, i) => (
            <path
              key={color}
              d="M50 179C50 7 270 7 270 179"
              transform={`translate(160 179) scale(${0.88 - i * 0.115}) translate(-160 -179)`}
              fill="none"
              stroke={color}
              strokeWidth="14"
            />
          ))}
          <Cloud x={53} y={213} scale={0.78} />
          <Cloud x={267} y={213} scale={0.78} />
        </>
      )
    case 'Волна':
      return (
        <>
          <Pond y={163} />
          <image href={toyPic('ship')} x="97" y="-6" width="110" height="110" />
          <image href={toyPic('fish')} x="179" y="154" width="79" height="65" />
        </>
      )
    case 'Овал':
      return (
        <>
          <image href={toyPic('nest')} x="47" y="114" width="219" height="142" />
          <path d="M186 59C123 14 69 194 151 194C206 194 224 81 186 59" fill="#fff1c1" />
          <path
            d="M126 115L143 125L163 110L184 129L201 114"
            fill="none"
            stroke="#f39f6a"
            strokeWidth="8"
          />
        </>
      )
    case 'Крючок':
      return (
        <g transform="rotate(18 156 48)">
          <path
            d="M59 54C65 -38 243 -38 253 54Q219 33 190 54Q156 32 122 54Q91 33 59 54"
            fill="#ff9084"
            stroke="#ae554b"
            strokeWidth="3"
          />
          <path d="M122 54Q123 4 156 -14Q189 4 190 54Q156 32 122 54" fill="#ffe3a4" />
        </g>
      )
    case 'Петелька':
    case 'Пружинка':
      return (
        <>
          <Meadow y={240} />
          <image
            href={toyPic('bird')}
            x={name === 'Петелька' ? 3 : 238}
            y={name === 'Петелька' ? 111 : 65}
            width="78"
            height="78"
          />
        </>
      )
    case 'Домик':
      return (
        <>
          <path d="M87 93L160 38L233 93V194H87Z" fill="#ffdc94" />
          <rect x="137" y="133" width="44" height="61" fill="#f49465" />
          <circle cx="160" cy="92" r="15" stroke="#4197ab" strokeWidth="4" fill="#abe8fb" />
        </>
      )
    case 'Кораблик':
      return (
        <>
          <Pond y={206} />
          <path d="M45 148H275L232 194H88Z" fill="#fb9667" />
          <path d="M153 36L235 128H153Z" fill="#ffd65d" />
        </>
      )
    case 'Рыбка':
      return (
        <>
          <path d="M65 121Q129 14 222 121Q129 228 65 121" fill="#ffcf5e" />
          <path d="M222 121L272 76V166Z" fill="#ff9776" />
          <circle cx="105" cy="113" r="14" fill="white" />
          <path
            d="M142 80Q165 121 142 162M166 83Q189 121 166 159"
            stroke="#ee8656"
            strokeWidth="11"
            fill="none"
          />
        </>
      )
    case 'Сердечко':
      return <path d="M160 87C108 -6 6 90 160 201C314 90 212 -6 160 87" fill="#ffaba5" />
    case 'Бабочка':
      return (
        <>
          {[1, -1].map((k) => (
            <g key={k} transform={`translate(160 0) scale(${k} 1) translate(-160 0)`}>
              <path d={strokes[1]} fill="#d6b7f8" />
              <circle cx="100" cy="84" r="16" fill="#fff2a2" />
              <circle cx="103" cy="154" r="12" fill="#ff9284" />
              <path
                d="M160 77q-12 -38 -29 -35"
                fill="none"
                stroke="#405076"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          ))}
        </>
      )
    case 'Ёлочка':
      return (
        <>
          <path d={strokes[0]} fill="#85d49a" />
          <path
            d="M155 84h10M139 138h10M178 150h10"
            stroke="#fdeb8a"
            strokeWidth="16"
            strokeLinecap="round"
          />
        </>
      )
    default:
      return null
  }
}
