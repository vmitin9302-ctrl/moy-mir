import { createContext, useContext, useId, useState, useRef } from 'react'
import {
  symbols,
  type Picture,
  type Word,
  type Challenge,
  type Toy,
  type StoryCard,
  type TracksCard,
  type RoadCard,
  type PurchaseCard,
  type Product,
  type Season,
  goods,
  mixtures,
  paintNames,
  type Blend,
  type Paint,
  type ReefCard,
} from '../../content/lessons/adventures'

export const Workshop = createContext(false)
const pictures = import.meta.glob<string>('./workshop/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export const model = (name: string) => pictures['./workshop/' + name + '.webp']
const palette = {
  circle: ['#93efff', '#3abade', '#2374b2'],
  square: ['#ffe797', '#ffbc44', '#d37a19'],
  triangle: ['#ffb69b', '#ff765f', '#cb434d'],
}

export function TileArt({ item }: { item: Picture }) {
  const id = useId()
  const paint = 'url(#' + id + ')'
  const rich = useContext(Workshop)
  if (
    rich &&
    ['square', 'circle', 'triangle', 'bird', 'fish', 'squirrel', 'hollow', 'pond', 'nest'].includes(item)
  )
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <image width="120" height="120" href={model(item)} />
      </svg>
    )
  if (Object.hasOwn(mixtures, item) || ['above', 'below', 'between', 'inside'].includes(item))
    return (
      <>
        <ArtToken item={item} />
        <span className="story-caption">{symbols[item]}</span>
      </>
    )
  if (item.startsWith('price') || isSeason(item))
    return (
      <>
        <QuestToken item={item} />
        <span className="story-caption">{symbols[item]}</span>
      </>
    )
  if (discoveryTokens.has(item))
    return (
      <>
        <DiscoveryIcon item={item} />
        <span className="story-caption">{symbols[item]}</span>
      </>
    )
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
        {rich && (
          <text
            x="60"
            y="99"
            fontWeight="950"
            fontSize="95"
            textAnchor="middle"
            fill={/\d/.test(glyph) ? '#81cbba' : '#c6a6dd'}
          >
            {glyph}
          </text>
        )}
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
              <path fill="#589b35" d="M75 22Q75 -6 109 -5Q102 26 75 22M75 22Q47 16 56 0Q78 -1 75 22" />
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
              <path d="M73 82Q45 75 58 64L69 71Q73 48 78 70Q101 56 90 74Q84 82 73 82" fill="#ff89a9" />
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
              <path d="M50 109h10M80 109h10" stroke="#ef922d" strokeWidth="8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path fill="#d15f2b" d="M75 110Q144 111 136 35Q119 2 101 24Q84 41 110 54Q122 70 82 76" />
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
  if (useContext(Workshop))
    return (
      <svg
        data-figure={'rocket' + parts.length + (launch ? ':launch' : '')}
        className={launch ? 'launch' : ''}
        viewBox="0 0 200 200"
        aria-hidden="true"
      >
        {launch && (
          <g>
            <path d="M69 162Q73 185 100 200Q127 185 131 162" fill="#ff873d" />
            <path d="M80 162Q82 180 100 191Q118 180 120 162" fill="#ffed78" />
          </g>
        )}
        <image key={parts.length} width="200" height="200" href={model('rocket' + parts.length)} />
      </svg>
    )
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
  const names: Record<Word, string> = {
    МАК: 'poppy',
    СОМ: 'catfish',
    ДОМ: 'house',
    СОК: 'juice',
    ДЫМ: 'smoke',
    МОСТ: 'bridge',
    СЫР: 'cheese',
  }
  if (useContext(Workshop))
    return (
      <svg data-figure={names[word]} viewBox="0 0 180 140" aria-hidden="true">
        <image x="20" width="140" height="140" href={model(names[word])} />
      </svg>
    )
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
          <path d="M53 35L61 98" stroke="white" strokeWidth="6" strokeLinecap="round" opacity=".65" />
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
  const rich = useContext(Workshop)
  const [row, reorder] = useState(() => Array.from({ length: amount }, (_, i) => i))
  const drag = useRef<{ start: number; delta: number } | null>(null)
  const shifted = useRef(false)
  function move(i: number, by: number) {
    const target = Math.min(amount - 1, Math.max(0, row.indexOf(i) + by))
    const next = row.filter((item) => item !== i)
    next.splice(target, 0, i)
    reorder(next)
  }
  return (
    <div className="toy-rack">
      {row.map((i, pos) => {
        const order = touched.indexOf(i)
        return (
          <button
            key={i}
            aria-label={names[toy] + ' ' + (i + 1)}
            aria-pressed={order >= 0}
            onPointerDown={(e) => {
              shifted.current = false
              if (!rich || !e.isPrimary) return
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { start: e.clientX, delta: 0 }
            }}
            onPointerMove={(e) => {
              if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
              const w = e.currentTarget.offsetWidth
              const dx = (drag.current.delta = Math.min(
                (amount - pos - 1) * w,
                Math.max(-pos * w, e.clientX - drag.current.start),
              ))
              if (Math.abs(dx) > 7) shifted.current = true
              e.currentTarget.style.transform = 'translateX(' + dx + 'px)'
            }}
            onPointerUp={(e) => {
              const dx = drag.current?.delta
              drag.current = null
              e.currentTarget.style.transform = ''
              if (dx) move(i, Math.round(dx / e.currentTarget.offsetWidth))
            }}
            onLostPointerCapture={(e) => {
              drag.current = null
              e.currentTarget.style.transform = ''
            }}
            onKeyDown={(e) => {
              if (rich && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                e.preventDefault()
                move(i, e.key === 'ArrowLeft' ? -1 : 1)
              }
            }}
            onClick={(event) => {
              if (!event.detail || !shifted.current)
                mark(order < 0 ? [...touched, i] : touched.filter((n) => n !== i))
            }}
            disabled={done}
          >
            <div>
              <svg data-figure={toy} viewBox="0 0 120 120" aria-hidden="true">
                {rich ? (
                  <image width="120" height="120" href={model(toy)} />
                ) : (
                  <>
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
                        <path fill="#ffc442" d="M28 61Q56 41 89 65L111 54Q116 106 63 106Q11 106 28 61" />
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
                  </>
                )}
              </svg>
            </div>
            {(order >= 0 || done) && <b>{done ? pos + 1 : order + 1}</b>}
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
  if ('blend' in prompt || 'position' in prompt)
    return (
      <div className="discovery-task">
        {'blend' in prompt ? (
          <Studio key={prompt.cue} blend={prompt.blend} done={done} />
        ) : (
          <CoralReef key={prompt.cue} position={prompt.position} done={done} />
        )}
        {cards.length > 1 && (
          <div className="story-sequence" aria-label="Порядок ответов">
            {scene.solution.map((item, i) => (
              <span key={i} className={current === i ? 'next' : ''}>
                {i < current ? <ArtToken item={item} /> : i + 1}
              </span>
            ))}
          </div>
        )}
      </div>
    )
  if ('buy' in prompt || 'season' in prompt)
    return (
      <div className="discovery-task">
        {'buy' in prompt ? (
          <Purchase card={prompt} key={prompt.cue} done={done} />
        ) : (
          <ForestScene
            key={prompt.cue}
            season={done && prompt.next ? (scene.solution[current - 1] as Season) : prompt.season}
            done={done}
          />
        )}
        {cards.length > 1 && (
          <div className="story-sequence" aria-label="Ответы по порядку">
            {scene.solution.map((item, i) => (
              <span key={i} className={current === i ? 'next' : ''}>
                {i < current ? <QuestToken item={item} /> : i + 1}
              </span>
            ))}
          </div>
        )}
      </div>
    )
  if ('road' in prompt || 'compare' in prompt)
    return (
      <div className="discovery-task">
        {'road' in prompt ? (
          <Landscape
            key={prompt.road}
            road={prompt.road}
            result={done ? scene.solution[current - 1] : undefined}
          />
        ) : (
          <Footprints card={prompt} key={prompt.cue} done={done} />
        )}
        {cards.length > 1 && (
          <div className="story-sequence" aria-label="Маршрут">
            {scene.solution.map((item, i) => (
              <span key={i} className={current === i ? 'next' : ''}>
                {i < current ? <DiscoveryIcon item={item} /> : i + 1}
              </span>
            ))}
          </div>
        )}
      </div>
    )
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
  if (useContext(Workshop))
    return (
      <image x="1" y="-4" width="118" height="118" href={model(mood === 'help' ? 'asking' : mood)} />
    )
  const happy = mood === 'glad',
    sad = mood === 'sad'
  return (
    <g>
      <path d="M60 27V11" stroke="#285d73" strokeWidth="6" />
      <circle cx="60" cy="11" r="9" fill="#ffa553" />
      <rect x="4" y="45" width="112" height="33" rx="13" fill="#3f8196" />
      <rect x="11" y="21" width="98" height="83" rx="28" fill="#308998" />
      <rect x="11" y="19" width="98" height="80" rx="27" fill="#6bd6c5" />
      <path d="M26 36Q29 27 45 27" fill="none" stroke="#c6ffec" strokeWidth="5" strokeLinecap="round" />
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
  const rich = useContext(Workshop)
  const rabbit = ['rain', 'socks', 'boots', 'pack'].includes(image)
  const weather = image === 'rain'
  const dressed = image === 'pack' || (done && image === 'boots')
  const socks = image === 'boots' || (done && image === 'socks')
  const mood = image === 'help' || image === 'drink' || image === 'quiet' ? 'help' : image
  return (
    <div className="story-task">
      <svg
        data-figure={
          rabbit
            ? 'dress:' +
              (done && image === 'pack' ? 4 : dressed ? 3 : socks ? 2 : !weather || done ? 1 : 0)
            : 'bip:' + image
        }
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
            <path d="M217 9V119M149 118H288" stroke="#ab7549" strokeWidth="8" strokeLinecap="round" />
            {rich ? (
              <image
                x="12"
                y="0"
                width="144"
                height="144"
                href={model(
                  'rabbit' +
                    (done && image === 'pack' ? 4 : dressed ? 3 : socks ? 2 : !weather || done ? 1 : 0),
                )}
              />
            ) : (
              <g transform="translate(24 0)">
                <path d="M48 48Q5 -7 38 5Q51 12 62 40M74 41Q86 -15 103 7Q112 25 82 49" fill="#dbc3af" />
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
            )}
          </g>
        ) : (
          <g transform="translate(71 0) scale(1.28)">
            {!rich && <rect x="31" y="91" width="58" height="15" fill="#317581" rx="7" />}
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
            {image === 'help' && <rect x="112" y="69" width="44" height="35" rx="4" fill="#b67847" />}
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

const discoveryTokens = new Set<Picture>([
  'bus',
  'train',
  'plane',
  'ship',
  'left',
  'right',
  'sameCount',
  'sameSize',
])
function Vehicle({ item }: { item: Picture }) {
  if (useContext(Workshop)) return <image width="120" height="120" href={model(item)} />
  switch (item) {
    case 'bus':
      return (
        <g>
          <rect x="5" y="27" width="110" height="65" rx="13" fill="#f7ae36" />
          <rect x="8" y="62" width="104" height="10" rx="4" fill="#f77e43" />
          {[12, 33, 54, 75].map((x) => (
            <rect key={x} x={x} y="36" width="17" height="22" rx="4" fill="#236082" />
          ))}
          <rect
            x="81"
            y="34"
            width="22"
            height="48"
            rx="6"
            fill="#a9e3ef"
            stroke="#225576"
            strokeWidth="4"
          />
          <path d="M93 36V80" stroke="#225576" strokeWidth="3" />
          <path
            d="M24 40L17 50M45 40L38 50M66 40L59 50"
            stroke="#6eafc7"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="106" y="73" width="7" height="8" rx="3" fill="#fff4be" />
          {[27, 74].map((x) => (
            <g key={x}>
              <circle cx={x} cy="91" r="13" fill="#233b57" />
              <circle cx={x} cy="91" r="6" fill="#bdd5e5" />
            </g>
          ))}
        </g>
      )
    case 'ship':
      return (
        <g>
          <rect x="26" y="20" width="15" height="39" rx="4" fill="#394c6a" />
          <path d="M27 27H40" stroke="#ff7657" strokeWidth="6" />
          <path d="M72 44V10L103 19L75 25" fill="#e86950" stroke="#c94939" strokeWidth="3" />
          <rect
            x="47"
            y="35"
            width="34"
            height="23"
            rx="5"
            fill="#91d9ee"
            stroke="#2c7294"
            strokeWidth="4"
          />
          <rect x="20" y="51" width="72" height="16" rx="5" fill="#f6b544" />
          <path d="M7 62H112L92 94H28" fill="#287898" />
          <path d="M21 83H100L91 96H29Z" fill="#ed7852" />
          {[34, 55, 76].map((x) => (
            <circle key={x} cx={x} cy="72" r="5" fill="#e5fcff" />
          ))}
          <path
            d="M9 99Q20 91 31 99T53 99T75 99T97 99T115 99"
            fill="none"
            stroke="#43b6d4"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      )
    case 'plane':
      return (
        <g transform="rotate(-14,60,64)">
          <path d="M49 54L38 12H52L83 55" fill="#358cb6" />
          <path d="M16 74L4 30H17L35 52H86Q111 52 116 69Q103 80 76 80L22 77" fill="#659ec6" />
          <path d="M15 61H110Q119 70 107 74H22" fill="#c0e9ef" />
          <path d="M2 65L24 67L13 76H3" fill="#ed794f" />
          <path d="M53 67L29 106H46L85 68" fill="#f79934" />
          <path d="M90 55L100 57L106 64H89Z" fill="#184761" />
          {[34, 45, 56, 67, 78].map((x) => (
            <circle key={x} cx={x} cy="62" r="3.5" fill="#20486e" />
          ))}
        </g>
      )
    case 'train':
      return (
        <g>
          <rect x="4" y="49" width="34" height="40" rx="6" fill="#efa341" />
          <rect x="9" y="55" width="24" height="17" rx="3" fill="#addee8" />
          <path d="M46 85V28H76V55H104Q113 60 112 85" fill="#4eaca1" />
          <rect x="41" y="22" width="41" height="11" rx="5" fill="#da6548" />
          <rect x="51" y="38" width="20" height="19" rx="4" fill="#d5f5ff" />
          <path d="M88 55L84 29H107L103 55" fill="#365474" />
          <path d="M34 82H118" stroke="#e45c48" strokeWidth="10" />
          {[14, 31, 62, 89, 105].map((x) => (
            <g key={x}>
              <circle cx={x} cy="90" r={x === 62 ? 16 : 8} fill="#2b4062" />
              <circle cx={x} cy="90" r={x === 62 ? 9 : 4} fill="#e6975a" />
            </g>
          ))}
          <path d="M5 106H116" stroke="#31556b" strokeWidth="4" />
        </g>
      )
    default:
      return null
  }
}

function DiscoveryIcon({ item }: { item: Picture }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      {item === 'left' || item === 'right' ? (
        <path
          d="M8 60L58 15V42H109V78H58V105Z"
          fill={item === 'left' ? '#347cb5' : '#a95a28'}
          transform={item === 'right' ? 'translate(120 0) scale(-1 1)' : undefined}
        />
      ) : item === 'sameSize' || item === 'sameCount' ? (
        <path d="M24 42H96M24 78H96" stroke="#167d73" strokeWidth="18" strokeLinecap="round" />
      ) : (
        <Vehicle item={item} />
      )}
    </svg>
  )
}

function Landscape({ road, result }: { road: RoadCard['road']; result?: Picture }) {
  const clip = useId()
  const sky = road === 'sky',
    sea = road === 'sea'
  const label = {
    street: 'Улица и остановка',
    sky: 'Небо над горами',
    sea: 'Море и остров',
    rails: 'Железная дорога',
  }[road]
  return (
    <svg
      data-figure={['road', road, result || ''].join(':')}
      className="journey-window"
      viewBox="0 0 440 165"
      role="img"
      aria-label={label}
    >
      <defs>
        <clipPath id={clip}>
          <rect width="440" height="165" rx="24" />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + clip + ')'}>
        <path d="M0 0H440V165H0" fill="#aeecf8" />
        <circle cx="372" cy="41" r="25" fill="#ffd15e" />
        {[12, 226].map((x) => (
          <path
            key={x}
            transform={'translate(' + x + ' 8)'}
            fill="#f8fcff"
            d="M8 30Q4 18 18 18Q29 -3 54 14Q77 5 79 23Q98 22 94 35H16Q8 35 8 30"
          />
        ))}
        {sky ? (
          <g>
            <path d="M0 143L76 51L170 142L274 70L330 129L382 88L440 138V165H0" fill="#7094ba" />
            <path
              d="M37 98L76 51L117 91L88 80L72 95L66 82M242 92L274 70L300 97L272 89L262 98"
              fill="#fcfeff"
            />
            <path d="M0 135Q147 91 271 143Q309 163 440 126V166H0" fill="#409b86" />
          </g>
        ) : sea ? (
          <g>
            <path d="M0 82H440V165H0" fill="#40b8d1" />
            <path
              d="M4 107H68M121 89H234M305 132H427M12 149H169"
              stroke="#9defff"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <ellipse cx="349" cy="93" rx="77" ry="14" fill="#fbd686" />
            <path d="M350 88Q358 57 332 35" stroke="#8f5632" fill="none" strokeWidth="10" />
            <path
              d="M335 40Q303 32 295 56Q280 32 324 29Q322 11 340 20L342 26Q383 13 386 56Q357 30 342 43"
              fill="#36895a"
            />
            <path d="M0 67H71V84H0M43 83H55V130H43" fill="#a2653d" />
          </g>
        ) : (
          <>
            <path d="M0 101Q99 53 220 82Q301 98 440 47V165H0" fill="#88c684" />
            {[15, 68, 310].map((x, i) => (
              <g key={x} transform={'translate(' + x + ' ' + (i === 1 ? 0 : 20) + ')'}>
                <rect
                  x="0"
                  y="17"
                  width="50"
                  height="81"
                  rx="5"
                  fill={['#e5946b', '#ffca6d', '#ef8277'][i]}
                />
                {[27, 49, 71].map((y) => (
                  <path key={y} d={`M8 ${y}h12v12h-12ZM29 ${y}h12v12h-12Z`} fill="#fbf8df" />
                ))}
              </g>
            ))}
            {road === 'rails' ? (
              <>
                <path d="M0 110H440V165H0" fill="#c2b2a3" />
                {Array.from({ length: 16 }, (_, i) => (
                  <path key={i} d={`M${i * 30} 111l-9 50`} stroke="#986344" strokeWidth="10" />
                ))}
                <path d="M0 118H440M0 151H440" stroke="#4e5862" strokeWidth="7" />
              </>
            ) : (
              <>
                <path d="M0 112H440V165H0" fill="#627b8e" />
                <path d="M0 139H440" stroke="#f5fbfb" strokeWidth="5" strokeDasharray="30 20" />
                <path d="M390 111V57" stroke="#344d6b" strokeWidth="6" />
                <rect
                  x="371"
                  y="36"
                  width="38"
                  height="34"
                  rx="6"
                  fill="#fff"
                  stroke="#2b7295"
                  strokeWidth="5"
                />
                <rect x="379" y="45" width="22" height="14" rx="3" fill="#287896" />
              </>
            )}
          </>
        )}
        {result && (
          <g transform={'translate(158 ' + (sky ? 0 : sea ? 33 : 27) + ')'}>
            <g className="journey-pass">
              <Vehicle item={result} />
            </g>
          </g>
        )}
      </g>
    </svg>
  )
}

function Foot({ x, y, size, left }: { x: number; y: number; size: number; left: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`} fill={left ? '#276eab' : '#bd632b'}>
      <path d="M-39 16C-40 -8 -21 -10 -15 -15Q0 -24 15 -15C21 -10 40 -8 39 16Q36 47 0 43Q-36 47 -39 16" />
      {[-1, 0, 1].map((i) => (
        <ellipse
          key={i}
          cx={i * 29}
          cy={i ? -25 : -36}
          rx="11"
          ry="14"
          transform={`rotate(${i * 28} ${i * 29} -25)`}
        />
      ))}
    </g>
  )
}
function Dino() {
  if (useContext(Workshop)) return <image x="-12" y="13" width="125" height="125" href={model('dino')} />
  return (
    <g>
      <path d="M8 87L-9 76L7 62L-5 46L21 42L25 25L44 37L61 26L68 44" fill="#ed9960" />
      <path
        d="M6 122Q3 96 6 67Q11 30 49 34Q72 38 74 61Q111 54 110 81Q111 100 77 100L59 99L54 126Z"
        fill="#43ad87"
      />
      <path d="M23 128L29 97Q39 82 63 91L109 81Q105 104 55 100L52 126" fill="#d6ec96" />
      <ellipse cx="43" cy="62" rx="14" ry="16" fill="white" />
      <circle cx="47" cy="62" r="9" fill="#183a49" />
      <circle cx="50" cy="59" r="3" fill="white" />
      <circle cx="95" cy="71" r="3" fill="#236257" />
      <path d="M57 83Q70 94 95 86" fill="none" stroke="#286452" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="78" r="5" fill="#e89064" />
    </g>
  )
}
function Footprints({ card, done }: { card: TracksCard; done: boolean }) {
  const [show, set] = useState(false)
  const { left, right } = card
  const size = card.compare === 'size'
  const n = Math.max(left, right)
  const paired = Math.min(left, right)
  const y = (i: number) => 90 + (i - (n - 1) / 2) * 38
  const explain = size ? 'Наложить следы' : 'Составить пары'
  const label = size
    ? `Ширина следа слева ${left}, справа ${right} условных единиц`
    : `Количество следов слева ${left}, справа ${right}`
  return (
    <div className="footprints">
      <svg
        data-figure={['tracks', card.compare, left, right, show ? 1 : 0].join(':')}
        className="journey-window"
        viewBox="0 0 440 180"
        role="img"
        aria-label={label}
      >
        <rect x="2" width="436" height="180" rx="28" fill="#f5e7c8" />
        <path d="M220 0V180" stroke="#dfceaa" strokeWidth="3" strokeDasharray="7 7" />
        <path
          d="M5 142Q23 130 28 111Q47 122 32 145Q54 133 66 153Q52 166 34 157Q29 166 12 171Z"
          fill="#8ab560"
        />
        <path d="M405 60Q419 27 412 10Q395 18 397 44Q387 29 375 30Q380 48 405 60" fill="#94b856" />
        {size ? (
          show ? (
            <g className="foot-merge">
              <Foot x={220} y={94} size={left * 1.45} left />
              <Foot x={220} y={94} size={right * 1.45} left={false} />
            </g>
          ) : (
            <>
              <Foot x={111} y={94} size={left * 1.45} left />
              <Foot x={329} y={94} size={right * 1.45} left={false} />
            </>
          )
        ) : (
          <>
            {Array.from({ length: n }, (_, i) => (
              <g key={i}>
                {i < left && <Foot x={110} y={y(i)} size={36} left />}
                {i < right && <Foot x={330} y={y(i)} size={36} left={false} />}
                {show && i < paired && (
                  <path
                    className="foot-pair"
                    d={`M135 ${y(i)}H305`}
                    stroke="#367a61"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}
                {show && i >= paired && (
                  <circle
                    cx={i < left ? 110 : 330}
                    cy={y(i)}
                    r="20"
                    fill="none"
                    stroke="#745321"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                )}
              </g>
            ))}
          </>
        )}
        <g transform="translate(9 -11) scale(.62)">
          <Dino />
        </g>
      </svg>
      <button
        className="foot-control"
        type="button"
        aria-pressed={show}
        disabled={done}
        onClick={() => set(!show)}
      >
        {show ? 'Как было' : explain}
      </button>
    </div>
  )
}

function Coin({ value }: { value: number }) {
  return (
    <g>
      <circle cx="50" cy="54" r="44" fill="#c47720" />
      <circle cx="50" cy="48" r="44" fill="#ffd45d" />
      <circle cx="50" cy="48" r="36" fill="#ffe18b" stroke="#eda533" strokeWidth="4" />
      <path d="M15 34Q22 15 43 11" fill="none" stroke="#fff4c1" strokeWidth="5" strokeLinecap="round" />
      <text x="50" y="69" textAnchor="middle" fontSize="59" fontWeight="950" fill="#824411">
        {value}
      </text>
    </g>
  )
}

function Goods({ product }: { product: Product }) {
  if (useContext(Workshop)) return <image width="100" height="100" href={model(product)} />
  if (product === 'honey')
    return (
      <g>
        <rect x="15" y="20" width="70" height="72" rx="21" fill="#d48722" />
        <rect x="21" y="26" width="58" height="60" rx="18" fill="#f4b331" />
        <rect x="15" y="44" width="70" height="26" rx="5" fill="#fff2c3" />
        <path d="M50 65Q29 55 41 49Q46 46 50 53Q55 46 60 50Q70 56 50 65" fill="#da5e39" />
        <rect x="19" y="10" width="62" height="17" rx="6" fill="#91603e" />
        <path d="M32 30L32 40" stroke="#fff6db" strokeWidth="5" strokeLinecap="round" />
      </g>
    )
  if (product === 'bun')
    return (
      <g>
        <path d="M5 55C6 8 88 5 95 52Q100 86 50 87Q5 85 5 55" fill="#c37531" />
        <ellipse cx="50" cy="49" rx="45" ry="31" fill="#eea454" />
        {[25, 45, 65].map((x) => (
          <path
            key={x}
            d={`M${x} 30q-10 10 4 24`}
            fill="none"
            stroke="#ffe19d"
            strokeWidth="8"
            strokeLinecap="round"
          />
        ))}
      </g>
    )
  if (product === 'carrot')
    return (
      <g>
        <path
          fill="#529e49"
          d="M62 33Q48 4 63 2Q72 2 70 21Q84 -4 91 11Q96 16 79 29Q99 19 99 32Q97 42 72 39"
        />
        <path d="M15 91Q8 84 40 34Q56 12 74 32Q92 49 70 65Q26 95 15 91" fill="#f48a2d" />
        <path
          d="M41 37L49 49M54 71L49 64M26 62L32 69"
          stroke="#bf571c"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    )
  return (
    <g>
      <path d="M50 30Q46 16 37 8" fill="none" stroke="#7c5234" strokeWidth="6" strokeLinecap="round" />
      <path d="M48 20Q54 -1 81 5Q78 23 48 20" fill="#529f41" />
      <path
        d={
          product === 'apple'
            ? 'M50 28C-14 3 6 105 50 89C94 105 114 3 50 28'
            : 'M32 40Q37 21 50 21Q63 21 68 40Q73 50 84 63C96 104 4 104 16 63Q27 50 32 40'
        }
        fill={product === 'apple' ? '#e95543' : '#b0c545'}
      />
      <path
        d={product === 'apple' ? 'M24 49Q24 36 34 36' : 'M29 69L36 59'}
        stroke="#ffebba"
        opacity=".85"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
}

function Plush() {
  if (useContext(Workshop)) return <image width="100" height="100" href={model('bear')} />
  return (
    <g>
      {[20, 80].map((x) => (
        <g key={x}>
          <circle cx={x} cy="27" r="17" fill="#ac623f" />
          <circle cx={x} cy="27" r="9" fill="#ffd3a5" />
        </g>
      ))}
      <rect x="8" y="16" width="84" height="72" rx="34" fill="#c88959" />
      {[31, 69].map((x) => (
        <g key={x}>
          <circle cx={x} cy="46" r="6" fill="#2f3241" />
          <circle cx={x - 2} cy="44" r="2" fill="white" />
        </g>
      ))}
      <ellipse cx="50" cy="67" rx="23" ry="16" fill="#ffe2b3" />
      <ellipse cx="50" cy="59" rx="9" ry="6" fill="#4f352f" />
      <path d="M43 69Q50 78 57 69" fill="none" stroke="#4f352f" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}
function Purchase({ card, done }: { card: PurchaseCard; done: boolean }) {
  const [chosen, pick] = useState<number[]>([])
  const [a, b] = card.buy.map((key) => goods[key])
  const sum = a.price + b.price
  return (
    <div className="purchase">
      <svg
        data-figure={['goods', ...card.buy].join(':')}
        viewBox="0 0 360 80"
        aria-label={a.name + ' и ' + b.name}
        role="img"
      >
        <g transform="translate(145 0) scale(.72)">
          <Plush />
        </g>
        <g transform="translate(46 0) scale(.8)">
          <Goods product={card.buy[0]} />
        </g>
        <g transform="translate(230 0) scale(.8)">
          <Goods product={card.buy[1]} />
        </g>
        <path d="M156 76H204" stroke="#865334" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <div className="purchase-coins">
        <div className="purchase-purse" aria-live="polite">
          В кошельке · {done ? sum : chosen.length}
        </div>
        {Array.from({ length: sum }, (_, i) => {
          const paid = done || chosen.includes(i)
          const seat =
            i < a.price ? 25 + 15 * (i - (a.price - 1) / 2) : 75 + 15 * (i - a.price - (b.price - 1) / 2)
          const x = paid
            ? 50 + 16 * ((done ? i : chosen.indexOf(i)) - ((done ? sum : chosen.length) - 1) / 2)
            : seat
          return (
            <button
              key={i}
              aria-label={'Монета ' + (i + 1)}
              aria-pressed={paid}
              disabled={done}
              style={{ left: x + '%' }}
              onClick={() => pick(paid ? chosen.filter((n) => n !== i) : [...chosen, i])}
            >
              <div>
                <svg data-figure="price1" viewBox="0 0 100 100" aria-hidden="true">
                  <Coin value={1} />
                </svg>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function isSeason(item: Picture): item is Season {
  return item === 'spring' || item === 'summer' || item === 'autumn' || item === 'winter'
}

function SeasonSymbol({ season }: { season: Season }) {
  switch (season) {
    case 'winter':
      return (
        <g stroke="#4088bd" strokeWidth="6" strokeLinecap="round" fill="none">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path key={angle} d="M50 50V8M37 14L50 27L63 14" transform={`rotate(${angle} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="8" fill="#afddfc" />
        </g>
      )
    case 'spring':
      return (
        <g>
          <path d="M50 92Q32 50 50 32" stroke="#3b9348" strokeWidth="6" fill="none" />
          <path d="M47 84Q16 84 8 58Q40 60 47 84M47 90Q49 62 86 60Q76 86 47 90" fill="#6eb657" />
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="50"
              cy="16"
              rx="13"
              ry="14"
              transform={`rotate(${angle} 50 34)`}
              fill="#ec849f"
            />
          ))}
          <circle cx="50" cy="34" r="12" fill="#ffc23b" />
        </g>
      )
    case 'summer':
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <path
              key={angle}
              d="M50 4V14"
              transform={`rotate(${angle} 50 50)`}
              stroke="#f5a02f"
              strokeWidth="8"
              strokeLinecap="round"
            />
          ))}
          <circle cx="50" cy="50" r="28" fill="#ffc850" />
          <path
            d="M31 46Q32 35 45 31"
            stroke="#fff1bf"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )
    case 'autumn':
      return (
        <g>
          <path d="M21 76Q-4 39 48 21Q69 17 80 5Q99 81 21 76" fill="#e78430" />
          <path
            d="M9 91L70 27M48 51L69 50M34 65L32 47"
            stroke="#a04c18"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )
  }
}
function QuestToken({ item }: { item: Picture }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {isSeason(item) ? <SeasonSymbol season={item} /> : <Coin value={Number(item.slice(-1))} />}
    </svg>
  )
}
const observations: Record<Season, string> = {
  winter: 'Сугробы и снежные шапки на ветках.',
  spring: 'Проталины, первые цветы и молодые листья.',
  summer: 'Густая зелень, бабочка и спелые ягоды.',
  autumn: 'Рыжие листья и листопад.',
}
function ForestScene({ season, done }: { season: Season; done: boolean }) {
  const id = useId()
  const [look, zoom] = useState(false)
  const cold = season === 'winter',
    spring = season === 'spring',
    summer = season === 'summer',
    fall = season === 'autumn'
  return (
    <div className="forest-scene">
      <svg
        data-figure={'tree:' + season + ':' + Number(look)}
        className="journey-window"
        role="img"
        aria-label={observations[season]}
        viewBox="0 0 420 162"
      >
        <defs>
          <clipPath id={id}>
            <rect x="0" y="0" width="420" height="162" rx="24" />
          </clipPath>
        </defs>
        <g clipPath={'url(#' + id + ')'}>
          <path fill={cold ? '#91bdd9' : fall ? '#ffdfac' : '#abe5fc'} d="M0 0H420V162H0Z" />
          <circle cx="355" cy="34" r={summer ? 24 : 17} fill={cold ? '#fff6d9' : '#ffca53'} />
          <path
            d="M0 111Q80 73 190 106Q344 67 420 100V162H0"
            fill={cold ? '#d5eafa' : spring ? '#abcb77' : summer ? '#81c46c' : '#e4a844'}
          />
          {[0, 55, 238, 325].map((x, i) => (
            <g key={x} transform={`translate(${x} ${i % 2 ? 17 : 38}) scale(${i % 2 ? 0.96 : 0.8})`}>
              <path
                d="M46 0L16 41H28L7 67H19L0 91H91L72 67H84L64 41H75Z"
                fill={cold ? '#4c8c91' : '#409163'}
              />
              {(cold || spring) && <path d="M46 0L16 41L46 30L75 41Z" fill="#edfaff" />}
            </g>
          ))}
          <path
            d="M0 118Q135 95 241 119Q346 102 420 122V162H0"
            fill={cold ? '#f1fbff' : spring ? '#bedf7e' : summer ? '#a3d969' : '#d7bf67'}
          />
          <path d="M136 133Q159 115 151 73L169 64Q158 108 187 134" fill="#8e5838" />
          <path
            d="M155 91L118 58L113 30M121 59L94 55M158 91L199 58L214 33M199 58L230 54M161 79L155 26"
            fill="none"
            stroke="#8e5838"
            strokeWidth="9"
            strokeLinecap="round"
          />
          {cold ? (
            <path
              d="M95 48L120 52M105 31L118 25M146 23L161 19M190 52L229 47"
              stroke="white"
              strokeWidth="12"
              strokeLinecap="round"
            />
          ) : (
            [
              [110, 49],
              [146, 38],
              [176, 32],
              [203, 45],
              [168, 57],
              [217, 58],
              [123, 66],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={spring ? 10 : 26}
                fill={fall ? (i % 2 ? '#f29136' : '#c75a2a') : i % 2 ? '#7cbd42' : '#58a451'}
              />
            ))
          )}
          {spring && (
            <>
              <path
                d="M4 128Q50 110 90 136Q34 152 4 128M271 145Q316 124 400 133Q375 162 271 145"
                fill="#effaff"
              />
              <ellipse cx="130" cy="147" rx="39" ry="8" fill="#69c0dc" />
            </>
          )}
          {cold && (
            <>
              <circle cx="294" cy="119" r="28" fill="white" />
              <circle cx="294" cy="78" r="21" fill="white" />
              <circle cx="287" cy="74" r="3" fill="#384b64" />
              <circle cx="301" cy="74" r="3" fill="#384b64" />
              <path d="M295 78L320 84L295 87Z" fill="#e78a33" />
              <path
                d="M278 97H310M284 99L287 117"
                stroke="#ee7654"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </>
          )}
          {summer && (
            <g transform="translate(280 55)">
              <path d="M0 0Q-37 -32 -26 3Q-26 18 0 6Q28 21 24 -8Q15 -20 0 0" fill="#db6579" />
              <path d="M0 -9V11" stroke="#733e54" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
          <g className={look ? 'focus-clues' : ''}>
            {[0, 1, 2, 3, 4].map((i) => {
              if (cold)
                return (
                  <g key={i} transform={`translate(${20 + i * 76} ${12 + (i % 3) * 11}) scale(.27)`}>
                    <path
                      d="M50 5V95M5 50H95M20 20L80 80M20 80L80 20"
                      stroke="#fff"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </g>
                )
              return (
                <g
                  key={i}
                  transform={`translate(${202 + i * 31} ${(fall && i < 2 ? 76 : 113) + (i % 2) * 12}) scale(.33)`}
                >
                  {summer ? (
                    <>
                      <path d="M3 27Q40 1 90 25Q93 70 50 95Q6 79 3 27" fill="#d84538" />
                      <path d="M49 25L6 0L34 6L57 0L88 6" fill="#338353" />
                      <path d="M30 44h6M56 42h9M49 63h5" stroke="#ffe181" strokeWidth="8" />
                    </>
                  ) : (
                    <SeasonSymbol season={season} />
                  )}
                </g>
              )
            })}
          </g>
        </g>
      </svg>
      <button
        type="button"
        className="foot-control"
        disabled={done}
        aria-pressed={look}
        onClick={() => zoom(!look)}
      >
        {look ? 'Скрыть подсказку' : 'Что заметно?'}
      </button>
      {look && !done && <small role="status">{observations[season]}</small>}
    </div>
  )
}

const pigments: Record<Blend | Paint, string> = {
  red: '#e23e49',
  blue: '#3472d5',
  yellow: '#ffcd21',
  white: '#fff',
  orange: '#f58821',
  green: '#3d9b52',
  violet: '#8948c0',
  pink: '#f192bb',
}

function ArtToken({ item }: { item: Picture }) {
  if (Object.hasOwn(mixtures, item))
    return (
      <svg viewBox="0 0 120 100" aria-hidden="true">
        <path
          d="M5 66Q9 55 25 52Q12 46 27 33Q42 20 60 25Q77 27 84 17Q112 5 102 32Q99 43 113 40Q119 53 99 61Q112 75 90 80L36 90Q21 94 23 78Q1 86 5 66"
          fill={pigments[item as Blend]}
        />
        <path
          d="M29 50L83 29M39 62L90 43"
          fill="none"
          stroke="white"
          strokeOpacity=".28"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    )
  return (
    <svg viewBox="0 0 120 104" aria-hidden="true">
      <g transform="translate(60 52) scale(.55)">
        <ReefPair position={item as ReefCard['position']} guide={false} />
      </g>
    </svg>
  )
}

function Drawing({ blend, done }: { blend: Blend; done: boolean }) {
  const fill = done ? pigments[blend] : '#faf6ef'
  return (
    <svg
      viewBox="0 0 270 148"
      role="img"
      data-figure={'easel:' + blend + ':' + Number(done)}
      aria-label={done ? 'Радуга раскрасил рисунок' : 'Карандашик Радуга и рисунок'}
    >
      <ellipse cx="137" cy="138" rx="122" ry="6" fill="#765537" opacity=".15" />
      <path
        d="M110 136L155 9L202 136M155 12V138"
        stroke="#a56437"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="75" y="11" width="166" height="114" rx="6" fill="#ffe5b0" />
      <rect x="80" y="14" width="156" height="106" rx="4" fill="white" />
      <path d="M69 125H247" stroke="#d89a56" strokeWidth="7" strokeLinecap="round" />
      <g
        fill={fill}
        stroke={done ? '#49342744' : '#869b9e'}
        strokeWidth="3"
        className={done ? 'ink-fill' : ''}
      >
        {blend === 'orange' ? (
          <>
            <circle cx="157" cy="75" r="37" />
            <path d="M155 43Q153 16 193 25Q188 44 155 43" fill="#76b45a" />
            <path
              d="M136 68Q135 59 149 55"
              stroke="#fff"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : blend === 'green' ? (
          <>
            <path d="M120 99Q102 40 191 23Q204 102 120 99" />
            <path
              d="M113 108L173 49M131 90L130 63M142 78L173 78"
              fill="none"
              strokeLinecap="round"
              stroke={done ? '#c0e78d' : '#869b9e'}
            />
          </>
        ) : blend === 'violet' ? (
          <>
            <path d="M157 48Q153 24 137 24" strokeWidth="6" fill="none" />
            <path d="M157 35Q164 11 190 24Q177 41 157 35" fill="#89ba4a" />
            {[
              [131, 52],
              [156, 50],
              [181, 52],
              [143, 73],
              [168, 73],
              [155, 94],
            ].map(([cx, cy]) => (
              <circle key={cx} cx={cx} cy={cy} r="14" />
            ))}
          </>
        ) : (
          <>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse key={deg} transform={`rotate(${deg} 157 66)`} cx="157" cy="39" rx="15" ry="20" />
            ))}
            <circle cx="157" cy="66" r="16" fill="#f7c94d" />
          </>
        )}
      </g>
      <g transform="rotate(-7 36 74)">
        <path d="M16 54L37 5L58 54Z" fill="#f1c585" />
        <path d="M29 25L37 5L46 25Z" fill="#4f6178" />
        <rect x="16" y="49" width="42" height="86" rx="9" fill="#f6ba35" />
        <rect x="16" y="49" width="8" height="73" rx="4" fill="#ff8b62" />
        <rect x="49" y="49" width="9" height="73" rx="4" fill="#58c7b7" />
        <rect x="15" y="115" width="44" height="11" rx="4" fill="#708aab" />
        <rect x="17" y="124" width="40" height="13" rx="5" fill="#ef87a1" />
        {[30, 44].map((x) => (
          <circle key={x} cx={x} cy="71" r="4" fill="#243e50" />
        ))}
        <path
          d="M28 82Q37 94 46 82"
          stroke="#643f26"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}

function Studio({ blend, done }: { blend: Blend; done: boolean }) {
  const [picked, select] = useState<Paint[]>([])
  const mixed = done || picked.length === 2
  const colour = mixed ? pigments[blend] : picked.length ? pigments[picked[0]] : undefined
  return (
    <div className="colour-studio">
      <Drawing blend={blend} done={done} />
      <div className="paint-line">
        {mixtures[blend].map((paint, i) => {
          const chosen = picked.includes(paint)
          return (
            <div key={paint}>
              {i === 1 && <b aria-hidden="true">+</b>}
              <button
                className="pigment"
                aria-pressed={done || chosen}
                disabled={done}
                aria-label={paintNames[paint] + ' краска'}
                onClick={() => select(chosen ? picked.filter((p) => p !== paint) : [...picked, paint])}
              >
                <i data-figure={'paint:' + paint} style={{ background: pigments[paint] }} />
                <span>{paintNames[paint]}</span>
              </button>
            </div>
          )
        })}
        <b aria-hidden="true">=</b>
        <div className="paint-result" aria-live="polite">
          <i
            data-figure={'paint:' + (mixed ? blend : (picked[0] ?? 'blank'))}
            className={mixed ? 'paint-splash' : ''}
            style={{ background: colour }}
          />
          <span>{mixed ? symbols[blend] : picked.length ? paintNames[picked[0]] : '?'}</span>
        </div>
      </div>
    </div>
  )
}

type Location = ReefCard['position']
const clue: Record<Location, string> = {
  above: 'Рыбка выше обруча.',
  below: 'Рыбка ниже обруча.',
  inside: 'Обруч окружает рыбку.',
  between: 'Один обруч слева, другой справа от рыбки.',
}
function ReefPair({ position, guide }: { position: Location; guide: boolean }) {
  const rich = useContext(Workshop)
  const above = position === 'above',
    below = position === 'below',
    both = position === 'between'
  const fy = above ? -54 : below ? 54 : 0
  const ry = above ? 27 : below ? -27 : 0
  return (
    <>
      {(both ? [-71, 71] : [0]).map((x) => (
        <g key={x} transform={`translate(${x} ${ry})`}>
          <circle r={both ? 29 : 49} stroke="#443c7b" strokeWidth="14" fill="none" />
          <circle r={both ? 29 : 49} stroke="#9474de" strokeWidth="8" fill="none" />
          <circle
            r={both ? 29 : 49}
            stroke="white"
            strokeWidth="9"
            fill="none"
            strokeDasharray={both ? '11 35' : '17 60'}
          />
        </g>
      ))}
      {guide && (
        <g className="reef-guide">
          <path d={`M-106 ${fy}H106`} stroke="#184e5c" strokeWidth="3" strokeDasharray="7 7" />
          <ellipse cy={fy} rx="38" ry="29" fill="#fff3a4" opacity=".9" />
        </g>
      )}
      <g transform={`translate(0 ${fy})`}>
        <g className="swimmer">
          {rich ? (
            <image x="-39" y="-39" width="78" height="78" href={model('fish')} />
          ) : (
            <>
              <path
                fill="#f6812a"
                d="M14 0Q44 -28 34 -1Q46 24 14 0M-12 -13Q-10 -30 11 -14M-13 13Q-5 28 11 13"
              />
              <ellipse cx="-5" cy="0" rx="26" ry="18" fill="#ff9e31" stroke="#bf5422" strokeWidth="2" />
              <path d="M-5 -16Q3 0 -5 16M9 -13Q17 0 9 13" fill="none" stroke="#fff1cd" strokeWidth="6" />
              <circle cx="-19" cy="-4" r="6" fill="white" />
              <circle cx="-20" cy="-4" r="4" fill="#20334a" />
              <path
                d="M-23 6Q-19 10 -14 5"
                stroke="#863c24"
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}
        </g>
      </g>
    </>
  )
}
function CoralReef({ position, done }: { position: Location; done: boolean }) {
  const [guide, toggle] = useState(false)
  const id = useId()
  return (
    <div className="coral-reef">
      <svg
        data-figure={'ring:' + position + ':' + Number(guide)}
        viewBox="0 0 450 210"
        role="img"
        aria-label={clue[position]}
        className="reef-view"
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="#a2eaf5" />
            <stop offset="1" stopColor="#44acc3" />
          </linearGradient>
          <clipPath id={id + '-frame'}>
            <rect width="450" height="210" rx="23" />
          </clipPath>
        </defs>
        <g clipPath={'url(#' + id + '-frame)'}>
          <rect width="450" height="210" fill={'url(#' + id + ')'} />
          <path d="M52 0L12 120L98 0M356 0L298 146L407 0M132 0L97 87L157 0" fill="#ffffff2b" />
          <path d="M0 174Q73 149 151 186Q222 209 327 177Q399 151 450 182V210H0Z" fill="#f7d69b" />
          <path d="M0 191Q59 161 139 203Q317 201 450 186V210H0Z" fill="#eebb80" />
          <path
            d="M55 176Q4 123 40 54Q43 135 62 133Q35 51 87 24Q56 78 83 144Q81 95 121 80Q87 136 83 175Z"
            fill="#31967b"
          />
          <path
            d="M385 175V85M385 155Q344 151 349 102M386 128Q420 128 412 76M353 130Q330 124 334 107M411 110Q433 106 427 91"
            fill="none"
            stroke="#ef7968"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M373 181Q340 163 365 135Q369 165 384 168Q393 136 424 142Q412 180 373 181"
            fill="#2c876a"
          />
          {[
            [71, 179, 39],
            [98, 187, 19],
            [348, 188, 32],
            [27, 191, 28],
            [433, 181, 26],
          ].map(([cx, cy, r]) => (
            <ellipse key={cx} cx={cx} cy={cy} rx={r} ry={r * 0.45} fill="#8e899c" />
          ))}
          {[
            [108, 29, 9],
            [120, 55, 5],
            [330, 61, 8],
            [352, 24, 6],
            [24, 32, 4],
          ].map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} fill="#fff3" stroke="#faffff" strokeWidth="2" />
          ))}
          <g transform="translate(225 100) scale(1.08)">
            <ReefPair position={position} guide={guide || done} />
          </g>
        </g>
      </svg>
      <button
        type="button"
        aria-pressed={guide}
        disabled={done}
        className="foot-control"
        onClick={() => toggle(!guide)}
      >
        {guide ? 'Скрыть линию' : 'Показать линию'}
      </button>
      {guide && !done && <small role="status">{clue[position]}</small>}
    </div>
  )
}
