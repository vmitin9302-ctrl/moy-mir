import { useId, useState } from 'react'
import {
  symbols,
  type Picture,
  type Word,
  type Challenge,
  type Toy,
  type StoryCard,
} from '../../content/lessons/adventures'

const palette = {
  circle: ['#93efff', '#3abade', '#2374b2'],
  square: ['#ffe797', '#ffbc44', '#d37a19'],
  triangle: ['#ffb69b', '#ff765f', '#cb434d'],
}

export function TileArt({ item }: { item: Picture }) {
  const id = useId()
  const paint = 'url(#' + id + ')'
  if (storyTokens.has(item))
    return (
      <>
        <StoryIcon item={item} />
        <span className="story-caption">{symbols[item]}</span>
      </>
    )
  if (['em', 'es', 'de', 'one', 'two', 'three', 'four', 'five'].includes(item)) {
    const glyph = symbols[item].slice(-1)
    const ink = /\d/.test(glyph) ? '#17686b' : '#644498'
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <text x="60" y="93" fontWeight="950" fontSize="95" textAnchor="middle" fill={ink}>
          {glyph}
        </text>
      </svg>
    )
  }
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

function IllustratedWord({ word }: { word: Word }) {
  return (
    <svg viewBox="0 0 180 140" aria-hidden="true">
      <ellipse cx="90" cy="126" rx="67" ry="7" fill="#9878b7" opacity=".14" />
      {word === 'МАК' && (
        <>
          <path d="M84 127Q100 96 89 54" stroke="#408947" strokeWidth="6" fill="none" />
          <path
            d="M91 121Q90 90 149 82Q140 117 91 121M89 112Q49 111 35 83Q76 78 89 112"
            fill="#7db843"
          />
          {[0, 72, 144, 216, 288].map((deg, i) => (
            <ellipse
              key={deg}
              transform={'rotate(' + deg + ' 90 53)'}
              cx="90"
              cy="32"
              rx="29"
              ry="25"
              fill={['#ff7463', '#ec423d', '#ef5141', '#de3132', '#f95848'][i]}
            />
          ))}
          <circle cx="90" cy="53" r="18" fill="#54263e" />
          <circle cx="90" cy="53" r="9" fill="#ffcf55" />
        </>
      )}
      {word === 'СОМ' && (
        <>
          <path d="M98 80Q140 75 171 34Q178 63 162 73L175 98Q130 104 98 95" fill="#539cad" />
          <path d="M68 66Q82 1 126 51L113 69" fill="#398796" />
          <ellipse cx="77" cy="74" rx="59" ry="37" fill="#6baab2" />
          <path d="M19 80Q70 60 117 99Q57 131 19 80" fill="#d1e9da" />
          <path d="M84 79Q136 70 105 91Q83 100 84 79" fill="#427f98" />
          <circle cx="45" cy="61" r="11" fill="white" />
          <circle cx="42" cy="62" r="6" fill="#143747" />
          <path
            d="M29 82Q39 90 54 79M25 81Q4 78 7 109M55 81Q91 83 71 119"
            stroke="#2a5063"
            strokeLinecap="round"
            strokeWidth="4"
            fill="none"
          />
        </>
      )}
      {(word === 'ДОМ' || word === 'ДЫМ') && (
        <g transform={word === 'ДЫМ' ? 'translate(15 60) scale(.53)' : 'translate(0 0)'}>
          <rect x="112" y="28" width="20" height="46" rx="3" fill="#b55239" />
          <path d="M36 58L90 21L145 58V126H36" fill="#ffcc62" />
          <path
            d="M24 64L90 12L156 64"
            fill="none"
            stroke="#e85a46"
            strokeWidth="17"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <rect x="51" y="75" width="35" height="51" rx="3" fill="#9e5b32" />
          <circle cx="77" cy="104" r="3" fill="white" />
          <rect
            x="99"
            y="76"
            width="31"
            height="31"
            rx="2"
            fill="#80d8fa"
            stroke="white"
            strokeWidth="5"
          />
        </g>
      )}
      {word === 'ДЫМ' && (
        <path
          d="M79 74Q59 54 92 44Q60 15 119 17Q143 -4 163 21Q178 55 129 45Q136 66 99 64Q96 80 79 74"
          fill="#78879a"
        />
      )}
      {word === 'СОК' && (
        <>
          <path
            d="M36 24H123L111 124H49Z"
            fill="#c1ebf5"
            stroke="#67b7c4"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M44 49H115L106 119H53" fill="#ffa32b" />
          <path
            d="M77 82L97 13L135 8"
            stroke="#39ad91"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M53 35L61 98"
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
            opacity=".65"
          />
          <circle cx="128" cy="96" r="32" fill="#ff932e" />
          <circle cx="128" cy="96" r="27" fill="#ffc145" stroke="#fff4d6" strokeWidth="4" />
          <path
            d="M128 68V124M101 96H155M108 76L148 116M108 116L148 76"
            stroke="#fff4d6"
            strokeWidth="3"
          />
        </>
      )}
      {word === 'МОСТ' && (
        <>
          <path d="M6 103Q77 88 174 103L158 124H17" fill="#74cadd" />
          <path d="M14 110V69Q90 39 166 69V110H138Q90 40 42 110" fill="#ca7647" />
          {[23, 56, 90, 124, 157].map((x) => (
            <rect
              key={x}
              x={x - 4}
              y={19 + Math.abs(x - 90) * 0.18}
              width="8"
              height="46"
              rx="4"
              fill="#8e532f"
            />
          ))}
          <path
            d="M12 37Q90 8 168 37M9 70Q90 41 171 70"
            fill="none"
            stroke="#e79b54"
            strokeWidth="11"
            strokeLinecap="round"
          />
        </>
      )}
      {word === 'СЫР' && (
        <>
          <path d="M21 69L112 17L159 50V105L21 126" fill="#ffbc28" />
          <path d="M21 69L112 17Q154 20 159 50" fill="#ffdf73" />
          {[
            [52, 90, 11],
            [88, 104, 6],
            [124, 75, 13],
            [116, 40, 7],
            [151, 96, 7],
          ].map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} fill="#dd861b" />
          ))}
        </>
      )}
    </svg>
  )
}

const names = { ball: 'Мяч', duck: 'Уточка', car: 'Машинка' }
function Toys({ toy, amount, done }: { toy: Toy; amount: number; done: boolean }) {
  const [touched, mark] = useState<number[]>([])
  return (
    <div className="toy-rack">
      {Array.from({ length: amount }, (_, i) => {
        const order = touched.indexOf(i)
        return (
          <button
            key={i}
            aria-label={names[toy] + ' ' + (i + 1)}
            aria-pressed={order >= 0}
            onClick={() => mark(order < 0 ? [...touched, i] : touched.filter((n) => n !== i))}
            disabled={done}
          >
            <div>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <ellipse cx="60" cy="108" rx="48" ry="6" fill="#8c786e" opacity=".23" />
                {toy === 'car' ? (
                  <>
                    <path
                      d="M8 92V65Q10 54 25 52L40 28Q65 19 86 32L98 54Q113 57 113 67V93Z"
                      fill="#ed6046"
                    />
                    <path d="M35 52L45 34H60V52M67 34H81L90 52H67" fill="#b2eaff" />
                    {[31, 90].map((x) => (
                      <g key={x}>
                        <circle cx={x} cy="92" r="16" fill="#254159" />
                        <circle cx={x} cy="92" r="8" fill="#d5effd" />
                      </g>
                    ))}
                    <circle cx="103" cy="72" r="6" fill="#ffed84" />
                  </>
                ) : toy === 'duck' ? (
                  <>
                    <path
                      fill="#ffc442"
                      d="M28 61Q56 41 89 65L111 54Q116 106 63 106Q11 106 28 61"
                    />
                    <circle cx="41" cy="43" r="30" fill="#ffda56" />
                    <circle cx="34" cy="37" r="6" fill="#312845" />
                    <path fill="#f67534" d="M23 47H3Q1 65 25 59" />
                    <path fill="#ffec8b" d="M48 79Q52 61 91 79Q52 105 48 79" />
                  </>
                ) : (
                  <>
                    <circle cx="60" cy="60" r="49" fill="#60c6db" />
                    <path
                      fill="#f15e54"
                      d="M19 33Q52 10 84 104Q107 90 109 56Q89 70 49 12Q30 18 19 33"
                    />
                    <path
                      d="M30 39Q44 20 66 23"
                      fill="none"
                      stroke="white"
                      strokeOpacity=".65"
                      strokeLinecap="round"
                      strokeWidth="9"
                    />
                  </>
                )}
              </svg>
            </div>
            {(order >= 0 || done) && <b>{done ? i + 1 : order + 1}</b>}
          </button>
        )
      })}
    </div>
  )
}

export function PromptArt({ scene, current }: { scene: Challenge; current: number }) {
  const cards = scene.prompt!
  const done = current === cards.length
  const prompt = cards[Math.min(current, cards.length - 1)]
  if ('cue' in prompt) return <StoryArt card={prompt} current={current} scene={scene} done={done} />
  return (
    <div className="illustrated-task">
      {'word' in prompt ? (
        <div className="word-pair" role="img" aria-label={prompt.word}>
          <IllustratedWord word={prompt.word} />
          <span aria-hidden="true">
            <b>{done ? prompt.word[0] : '?'}</b>
            {prompt.word.slice(1)}
          </span>
        </div>
      ) : (
        <Toys key={scene.title + current} toy={prompt.toy} amount={prompt.amount} done={done} />
      )}
      {cards.length > 1 && (
        <div className="answer-trail" aria-label="Ответы по порядку">
          {scene.solution.map((token, i) => (
            <span key={i} className={i === current ? 'active' : ''}>
              {i < current ? symbols[token].slice(-1) : '·'}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

const storyTokens = new Set<Picture>([
  'glad',
  'sad',
  'surprised',
  'quiet',
  'drink',
  'help',
  'rest',
  'nearby',
  'friend',
  'socks',
  'boots',
  'pack',
  'coat',
  'shoes',
  'sandals',
  'scarf',
  'cap',
])

function Robot({ mood }: { mood: Picture }) {
  const happy = mood === 'glad',
    sad = mood === 'sad'
  return (
    <g>
      <path d="M60 27V11" stroke="#285d73" strokeWidth="6" />
      <circle cx="60" cy="11" r="9" fill="#ffa553" />
      <rect x="4" y="45" width="112" height="33" rx="13" fill="#3f8196" />
      <rect x="11" y="21" width="98" height="83" rx="28" fill="#308998" />
      <rect x="11" y="19" width="98" height="80" rx="27" fill="#6bd6c5" />
      <path
        d="M26 36Q29 27 45 27"
        fill="none"
        stroke="#c6ffec"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="20" y="36" width="80" height="56" rx="19" fill="#1c4057" />
      {[39, 81].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="60" rx={happy ? 6 : 7} ry={happy ? 7 : 10} fill="#d8ffff" />
          <ellipse cx={x} cy="72" rx="8" ry="3" fill="#ff968d" />
        </g>
      ))}
      {sad && (
        <path
          d="M29 49L44 44M76 44L91 49"
          fill="none"
          stroke="#cbffff"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {mood === 'surprised' ? (
        <ellipse cx="60" cy="76" rx="7" ry="9" fill="#cbffff" />
      ) : (
        <path
          d={happy ? 'M48 75Q60 89 72 75' : sad ? 'M49 81Q60 69 71 81' : 'M51 77H69'}
          fill="none"
          stroke="#cbffff"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

function Boot({ short = false, open = false }: { short?: boolean; open?: boolean }) {
  return (
    <g>
      {!short && <path d="M10 14H46V79H10Z" fill="#f7a434" />}
      <path d="M10 66H47Q49 77 65 77Q86 77 86 101H10" fill={short ? '#60b9cb' : '#f7a434'} />
      <path d="M8 101H88" stroke="#2b5561" strokeWidth="8" strokeLinecap="round" />
      {open ? (
        <path d="M36 66L33 92M56 77L54 92" stroke="#d4fff9" strokeWidth="10" />
      ) : short ? (
        <circle cx="45" cy="67" r="12" fill="#ffdf7b" />
      ) : (
        <rect x="6" y="13" width="45" height="12" rx="5" fill="#e67335" />
      )}
    </g>
  )
}

function StoryIcon({ item }: { item: Picture }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      {['glad', 'sad', 'surprised'].includes(item) && <Robot mood={item} />}
      {item === 'quiet' && (
        <>
          <path d="M15 44H37L67 17V103L37 76H15Z" fill="#3c9eae" />
          <path
            d="M80 46Q93 60 80 74M92 31Q117 60 92 89"
            fill="none"
            stroke="#205872"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path d="M24 20L101 99" stroke="#cf5945" strokeWidth="9" strokeLinecap="round" />
        </>
      )}
      {item === 'drink' && (
        <>
          <path
            d="M21 20H99L88 105H32Z"
            fill="#d2edf9"
            stroke="#439abe"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M29 49Q48 60 62 49Q77 42 91 49L84 100H36" fill="#4cb7dc" />
          <path d="M38 32L45 84" stroke="white" strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      {item === 'help' && (
        <>
          <path
            fill="#74cab7"
            d="M14 51Q14 13 64 13Q109 13 109 53Q109 90 59 90L24 110L30 81Q14 71 14 51"
          />
          <path
            d="M46 38Q50 23 69 29Q87 42 65 52Q59 55 59 60"
            stroke="#174b62"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="59" cy="74" r="5" fill="#174b62" />
        </>
      )}
      {item === 'rest' && (
        <>
          <path
            d="M15 29V99M105 49V99M15 80H105"
            stroke="#387485"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <rect x="20" y="46" width="49" height="21" rx="8" fill="#ffc865" />
          <rect x="52" y="30" width="49" height="40" rx="11" fill="#a497eb" />
        </>
      )}
      {(item === 'friend' || item === 'nearby') && (
        <>
          {[38, 80].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 23} 95V76a23 23 0 0 1 46 0v19Z`} fill={i ? '#e6894a' : '#439bad'} />
              <circle cx={x} cy="32" r="18" fill={i ? '#fca55c' : '#74cadd'} />
            </g>
          ))}
          {item === 'nearby' ? (
            <path
              d="M60 100Q21 68 45 62Q55 58 60 69Q65 58 75 62Q99 68 60 100"
              fill="#cc4258"
              stroke="white"
              strokeWidth="4"
            />
          ) : (
            <path
              d="M14 10L23 18M97 18L106 10M57 7V18"
              stroke="#bd6c25"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}
        </>
      )}
      {item === 'coat' && (
        <>
          <path
            d="M34 42Q34 7 60 7Q86 7 86 42L110 71L95 84L81 70L91 108H29L39 70L25 84L10 71Z"
            fill="#f4ad33"
          />
          <path d="M42 40Q45 13 60 15Q75 13 78 40Z" fill="#af5f30" />
          <path d="M60 45V108M30 95H90" stroke="#fff4cc" strokeWidth="6" />
        </>
      )}
      {item === 'cap' && (
        <>
          <path d="M13 74Q7 21 52 21Q93 21 94 74" fill="#e06854" />
          <path d="M12 74Q87 47 114 82Q78 99 12 74" fill="#ac4a38" />
          <circle cx="53" cy="21" r="7" fill="#ac4a38" />
        </>
      )}
      {item === 'scarf' && (
        <>
          <path d="M40 57L32 103M78 57L88 95" stroke="#cf6048" strokeWidth="27" />
          <rect x="11" y="23" width="98" height="42" rx="21" fill="#f6875b" />
          <path
            d="M30 33V54M56 33V54M83 33V54M20 90L47 94M72 84L98 80"
            stroke="#ffde92"
            strokeWidth="8"
          />
        </>
      )}
      {item === 'socks' &&
        [16, 63].map((x) => (
          <g key={x} transform={`translate(${x} 16) scale(.83)`}>
            <path d="M0 0H36V62Q71 60 65 84Q60 99 37 99H16Q0 99 0 81Z" fill="#3ba894" />
            <path d="M0 14H36M0 39H36M0 65H36" stroke="#b7f4bc" strokeWidth="12" />
          </g>
        ))}
      {['boots', 'shoes', 'sandals'].includes(item) &&
        [0, 48].map((x) => (
          <g key={x} transform={`translate(${x} ${item === 'boots' ? 14 : -11}) scale(.78 0.92)`}>
            <Boot short={item !== 'boots'} open={item === 'sandals'} />
          </g>
        ))}
      {item === 'pack' && (
        <>
          <rect
            x="45"
            y="10"
            width="30"
            height="31"
            rx="12"
            fill="none"
            stroke="#285476"
            strokeWidth="9"
          />
          <rect x="9" y="59" width="102" height="44" rx="11" fill="#285476" />
          <rect x="19" y="20" width="82" height="92" rx="22" fill="#4887c5" />
          <rect x="29" y="65" width="62" height="38" rx="12" fill="#ffb845" />
          <path d="M34 76H86" stroke="#8e472a" strokeWidth="5" strokeLinecap="round" />
          <circle cx="60" cy="44" r="11" fill="#d6f2fa" />
        </>
      )}
    </svg>
  )
}

function StoryArt({
  card,
  scene,
  current,
  done,
}: {
  card: StoryCard
  scene: Challenge
  current: number
  done: boolean
}) {
  const { image } = card
  const rabbit = ['rain', 'socks', 'boots', 'pack'].includes(image)
  const weather = image === 'rain'
  const dressed = image === 'pack' || (done && image === 'boots')
  const socks = image === 'boots' || (done && image === 'socks')
  const mood = image === 'help' || image === 'drink' || image === 'quiet' ? 'help' : image
  return (
    <div className="story-task">
      <svg
        viewBox="0 0 300 144"
        role="img"
        aria-label={rabbit ? 'Зайчонок Прыг собирается на прогулку' : 'Робот Бип'}
      >
        <ellipse cx="147" cy="135" rx="104" ry="7" fill="#735b46" opacity=".13" />
        {rabbit ? (
          <g>
            <rect
              x="155"
              y="7"
              width="126"
              height="112"
              rx="14"
              fill="#caeafb"
              stroke="#ab7549"
              strokeWidth="7"
            />
            <path d="M164 42Q155 18 186 25Q204 1 228 28Q260 22 262 47H164Z" fill="#87a5c9" />
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <path
                key={n}
                d={`M${178 + n * 17} 60l-6 11m6 12l-6 11`}
                className="story-rain"
                stroke="#4882ac"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ))}
            <path
              d="M217 9V119M149 118H288"
              stroke="#ab7549"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <g transform="translate(24 0)">
              <path
                d="M48 48Q5 -7 38 5Q51 12 62 40M74 41Q86 -15 103 7Q112 25 82 49"
                fill="#dbc3af"
              />
              <path
                d="M33 13L50 39M93 13L80 39"
                stroke="#e59492"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <ellipse cx="64" cy="101" rx="33" ry="34" fill="#dcc7b5" />
              <ellipse cx="64" cy="61" rx="47" ry="34" fill="#ead6c4" />
              {[45, 83].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="61" r="7" fill="#253b51" />
                  <circle cx={x - 2} cy="59" r="2" fill="white" />
                  <rect
                    x={x - 17}
                    y="119"
                    width="35"
                    height="16"
                    rx="8"
                    fill={dressed ? '#e18a2f' : socks ? '#39ac98' : '#cfad93'}
                  />
                </g>
              ))}
              <path d="M58 71Q64 68 70 71L64 77Z" fill="#ad5960" />
              <path
                d="M55 79Q61 85 64 78Q69 85 75 79"
                stroke="#513935"
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {(!weather || done) && <path d="M30 123L38 89Q64 100 90 89L99 123Z" fill="#ffba32" />}
              {(!weather || done) && <path d="M64 96V122" stroke="white" strokeWidth="4" />}
              {done && image === 'pack' && (
                <path
                  d="M40 94L43 114M88 94L85 114"
                  stroke="#367cbb"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              )}
            </g>
          </g>
        ) : (
          <g transform="translate(71 0) scale(1.28)">
            <rect x="31" y="91" width="58" height="15" fill="#317581" rx="7" />
            <Robot mood={mood as Picture} />
            {image === 'glad' && (
              <path d="M-17 22L-13 10L-8 22L4 27L-8 31L-13 43L-17 31L-30 27Z" fill="#ffc34e" />
            )}
            {image === 'surprised' && (
              <path
                d="M120 26L131 12M127 38L146 32M124 49L135 54"
                stroke="#cf8441"
                strokeWidth="6"
                strokeLinecap="round"
              />
            )}
            {image === 'quiet' && (
              <path
                d="M-14 51V27L3 21V41M-14 51H-22M3 41H-4"
                stroke="#695fb0"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
              />
            )}
            {image === 'help' && (
              <rect x="112" y="69" width="44" height="35" rx="4" fill="#b67847" />
            )}
            {image === 'drink' && <path d="M135 37Q111 65 135 70Q155 65 135 37" fill="#4d9fcb" />}
          </g>
        )}
      </svg>
      {scene.solution.length > 1 && (
        <div className="story-sequence" aria-label="Порядок действий">
          {scene.solution.map((item, i) => (
            <span key={i} className={current === i ? 'next' : ''}>
              {i < current ? <StoryIcon item={item} /> : i + 1}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
