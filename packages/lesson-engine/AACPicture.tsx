import type { ReactNode } from 'react'
import type { Picture } from '../contracts/communication'
import {
  type LucideIcon,
  Armchair,
  ArrowDown,
  ArrowRight,
  Backpack,
  Balloon,
  Bath,
  Bell,
  BookOpen,
  BookOpenText,
  BrushCleaning,
  BusFront,
  CalendarDays,
  Clock,
  Cookie,
  CookingPot,
  Dices,
  DoorOpen,
  Droplets,
  Ear,
  Eraser,
  Eye,
  Fish,
  Gamepad2,
  HandHelping,
  Headphones,
  Hourglass,
  House,
  KeyRound,
  LampDesk,
  Lightbulb,
  MapPin,
  MicVocal,
  Monitor,
  Moon,
  Music,
  PackageOpen,
  Palette,
  Pause,
  Pencil,
  PhoneCall,
  Plane,
  Play,
  Plus,
  Puzzle,
  Repeat2,
  Ruler,
  Scissors,
  Search,
  Ship,
  Shirt,
  Snowflake,
  Sofa,
  Sun,
  Ticket,
  TreePine,
  Trees,
  Turtle,
  Undo2,
  Utensils,
  Volume1,
  VolumeX,
  X,
} from 'lucide-react'

// Small original pictograms supplement the licensed Lucide shapes where the
// silhouette alone would not distinguish garments, people or similar drinks.
const ink = '#193f59',
  gold = '#ffc658',
  cream = '#fff7da',
  teal = '#4ec2a6',
  coral = '#ff8464',
  blue = '#70b9ed'
const clothes = [
  <path key="tee" d="M17 6 9 10 2 20 10 25 13 21 13 41H35V21L38 25 46 20 39 10 31 6Q24 17 17 6Z" />,
  <g key="coat">
    <path d="M16 8L8 12 3 35 10 37 14 24 14 43H34V24L38 37 45 35 40 12 32 8Z" />
    <path fill="#fff" d="M17 4H31L24 16Z" />
    <path d="M24 16V43M17 29H21M27 29H31" />
  </g>,
  <path key="pants" d="M12 5H36L40 42H27L24 22 21 42H8ZM12 12H36M28 5V12" />,
  <g key="sock">
    <path d="M9 6H22V27Q34 33 26 40Q13 45 8 35Z" />
    <path fill={cream} d="M9 6H22V13H9Z" />
    <path d="M28 6H39V23L44 27Q47 34 36 35L28 30Z" />
  </g>,
  <g key="boot">
    <path d="M7 8H25V24Q42 26 43 35V41H6Z" />
    <path fill={cream} d="M5 35H43V41H5ZM6 6H26V13H6Z" />
    <path d="M17 18H25M17 23H25" />
  </g>,
  <g key="hat">
    <circle cx="24" cy="7" r="5" fill={cream} />
    <path d="M7 34Q7 11 24 11T41 34Z" />
    <rect x="4" y="30" width="40" height="10" rx="4" fill={gold} />
  </g>,
  <g key="scarf">
    <path d="M17 18L10 37L19 40L26 20Z" />
    <path d="M22 16L28 40L39 37L31 16Z" />
    <rect x="5" y="8" width="38" height="12" rx="6" fill={gold} />
    <path d="M13 39L12 43M18 40L17 44M31 40L32 44M36 39L37 43" />
  </g>,
  <g key="glove">
    <path d="M15 36 5 23Q2 15 11 18L15 22V11Q19 -2 32 6Q41 12 35 36Z" />
    <rect x="13" y="33" width="24" height="10" rx="3" fill={cream} />
  </g>,
  <g key="shoe">
    <path d="M4 22Q11 26 18 17L27 24Q44 24 44 37H4Z" />
    <path d="M4 35H44V40H4ZM19 26L23 22M24 29L28 25" fill={cream} />
    <path d="M10 8H34L29 4M34 8L29 12" />
  </g>,
  <g key="cape">
    <circle cx="24" cy="14" r="11" />
    <path fill={cream} d="M19 16Q24 6 29 16Z" />
    <path d="M16 18H32L43 40H5ZM24 18V40" />
  </g>,
  <g key="zip">
    <path d="M18 42V5H30V42" fill={cream} />
    <path d="M19 10H25M24 16H29M19 22H25M24 27H29" />
    <rect x="20" y="24" width="9" height="16" rx="4" />
    <path d="M8 30V11L4 15M8 11L12 15" />
  </g>,
]
function custom(id: Picture['id']) {
  const [topic, key] = id.split('-')
  const n = Number(key)
  if (topic === 'food' && n === 3)
    return (
      <g>
        <path fill="#aad454" d="M18 13Q24 6 30 13Q31 20 38 26C48 44 8 53 8 33Q8 26 15 21Z" />
        <path d="M24 13Q23 7 30 3M23 9Q13 10 12 4Q21 3 23 9" fill={teal} />
      </g>
    )
  if (topic === 'drink' && n === 11)
    return (
      <g>
        <rect x="12" y="11" width="24" height="33" rx="7" fill={teal} />
        <path fill={gold} d="M17 11V6H21V3H27V6H31V11ZM12 22H36V34H12Z" />
        <path d="M18 17V20M18 37V38" stroke="white" />
        <path fill={blue} d="M24 24Q17 32 24 32T24 24" />
      </g>
    )
  if (topic === 'drink' && n <= 12) {
    const liquid = [
      '#84d9fa',
      '#e99039',
      '#fffde7',
      '#ffa127',
      '#ab6943',
      '#ec5270',
      '#84d9fa',
      '#efb562',
      '#80c7ed',
      '#fc8f59',
      '#88c5ee',
      '#90d5f2',
    ][n - 1]
    const mug = [2, 5, 8, 12].includes(n)
    const top = n === 9 ? 29 : 18
    return (
      <g>
        {mug && <path fill="none" d="M32 19Q48 14 44 27Q42 34 31 32" />}
        <path fill="#f4ffff" d={mug ? 'M6 14H34V34Q34 41 27 41H13Q6 41 6 34Z' : 'M9 11H39L35 41H13Z'} />
        <path
          fill={liquid}
          stroke="none"
          d={mug ? 'M8 18H32V34Q32 39 26 39H14Q8 39 8 34Z' : 'M12 ' + top + 'H36L33 39H15Z'}
        />
        {n === 10 && <path d="M42 3H32L23 26" fill="none" />}
        {n === 7 && <path d="M17 20H26V29H17ZM28 31H33V36H28Z" stroke="white" fill="#b3e5ff" />}
        {[2, 5, 8].includes(n) && <path d="M13 10Q9 8 14 3M22 10Q18 8 23 3" fill="none" />}
        {n === 2 && <path d="M29 14V22L32 25 28 31 23 25 26 22V14Z" fill={teal} />}
        {n === 4 && <circle cx="34" cy="12" r="8" fill={gold} />}
        {n === 6 && (
          <>
            <circle cx="20" cy="26" r="4" fill={coral} />
            <circle cx="28" cy="32" r="4" fill={coral} />
          </>
        )}
      </g>
    )
  }
  if (topic === 'family' && n <= 6) {
    const hair = [coral, '#724836', '#e8e6df', '#d2d6cd', '#724836', gold][n - 1]
    return (
      <g>
        {n === 6 && (
          <>
            <circle cx="8" cy="21" r="6" fill={hair} />
            <circle cx="40" cy="21" r="6" fill={hair} />
          </>
        )}
        {n === 3 && <circle cx="24" cy="8" r="6" fill={hair} />}
        <path d="M7 43Q8 32 24 32T41 43Z" />
        <circle cx="24" cy="22" r="15" fill="#ffd1a2" />
        <path
          d={
            n === 1
              ? 'M9 30Q4 5 24 5T39 30Q38 18 23 13Q12 19 9 30Z'
              : 'M9 20Q9 5 24 6T39 19Q30 19 24 13Q19 17 9 20Z'
          }
          fill={hair}
        />
        <path d="M18 21V23M30 21V23M20 28Q24 32 28 28" fill="none" />
        {n === 4 && <path d="M16 28Q24 20 32 28Q24 32 16 28" fill={hair} />}
        {(n === 3 || n === 4) && (
          <g fill="none">
            <circle cx="18" cy="22" r="4" />
            <circle cx="30" cy="22" r="4" />
            <path d="M22 22H26" />
          </g>
        )}
      </g>
    )
  }
  if (topic === 'toys' && n === 6)
    return (
      <g fill="#d29968">
        <circle cx="10" cy="11" r="7" />
        <circle cx="38" cy="11" r="7" />
        <circle cx="24" cy="24" r="18" />
        <ellipse cx="24" cy="30" rx="10" ry="8" fill={cream} />
        <path d="M17 18V21M31 18V21M22 27H26L24 30Z" />
      </g>
    )
  if (topic === 'health' && n === 4)
    return (
      <path
        fill="white"
        d="M5 16Q6 3 18 7L24 9 30 7Q42 3 43 16Q40 41 33 42Q30 42 28 30Q24 20 20 30Q18 42 15 42Q8 41 5 16Z"
      />
    )
  return null
}
const colors = [teal, blue, coral, gold]

// One consistent face. Mouth, gaze and brows change together. Pain has its
// own pointed marker so that its position remains readable without colour.
const skin = '#ffca91',
  berry = '#cc2947',
  hair = '#704237'
const expressions = {
  joy: ['M13 22Q16 16 19 22 M29 22Q32 16 35 22', 'M15 28Q24 41 33 28'],
  sad: ['M11 16L18 12M30 12L37 16M16 21v2M32 21v2', 'M17 35Q24 27 31 35'],
  angry: ['M10 14L20 19M28 19L38 14M16 22v1M32 22v1', 'M17 34Q24 26 31 34'],
  fear: ['M11 13Q15 8 19 12M29 12Q33 8 37 13', 'M16 36Q18 23 24 26Q30 23 32 36Z'],
  surprise: ['M12 12Q16 8 20 12M28 12Q32 8 36 12', 'M20 31a4 5 0 1 0 8 0a4 5 0 1 0 -8 0'],
  calm: ['M11 20Q16 26 21 20M27 20Q32 26 37 20', 'M19 30Q24 35 29 30'],
  worry: ['M11 16L18 12M30 12L37 16M15 22v1M31 22v1', 'M16 33q2 -5 5 -2t5 0t6 1'],
  curious: ['M11 13L19 12M29 12Q33 7 37 12', 'M20 30Q24 34 30 28'],
  bored: ['M10 18H20M28 18H38M16 19V21M32 19V21', 'M17 31H31'],
  laugh: ['M11 23L17 19L21 23M27 23L31 19L37 23', 'M14 27H34Q33 38 24 38T14 27Z'],
  proud: ['M11 21Q16 16 21 21M27 21Q32 16 37 21', 'M16 27Q24 37 32 27'],
  unsure: ['M11 13L18 10M30 15L37 14M15 21V23M31 21V23', 'M20 32L29 30'],
  hurt: ['M10 16L19 20L10 24M38 16L29 20L38 24', 'M16 34Q24 24 32 34'],
  tired: [
    'M10 16L19 14M29 14L38 16M11 21Q16 26 21 21M27 21Q32 26 37 21',
    'M20 34Q24 24 28 34Q24 39 20 34',
  ],
  asleep: ['M10 21Q16 26 21 21M27 21Q32 26 38 21', 'M21 31H27'],
  sick: ['M11 17L18 14M30 14L37 17M11 21Q16 26 21 21M27 21Q32 26 37 21', 'M15 32Q19 29 24 32T33 32'],
}
type Mood = keyof typeof expressions
function face(mood: Mood, transform?: string) {
  const [eyes, mouth] = expressions[mood]
  const open = ['fear', 'surprise', 'curious'].includes(mood)
  return (
    <g transform={transform}>
      <circle
        cx="24"
        cy="24"
        r="20.5"
        fill={
          mood === 'angry' ? coral : mood === 'sick' ? '#cdde97' : mood === 'fear' ? '#ffe6aa' : gold
        }
      />
      <path d="M8 16Q12 7 20 7" stroke="#fff5b6" strokeWidth={3.5} fill="none" />
      <path d="M10 27h3M35 27h3" stroke={coral} strokeWidth={4.4} />
      {open && (
        <>
          <g fill="white" strokeWidth={1.8}>
            <circle cx="16" cy="20" r="5" />
            <circle cx="32" cy="20" r="5" />
          </g>
          <path d={mood === 'curious' ? 'M18 19v1M34 19v1' : 'M16 20v1M32 20v1'} strokeWidth={3.5} />
        </>
      )}
      <path fill="none" strokeWidth={3} d={eyes} />
      <path
        d={mouth}
        fill={['fear', 'surprise', 'laugh', 'tired'].includes(mood) ? ink : 'none'}
        strokeWidth={2.8}
      />
      {mood === 'laugh' && <path d="M19 34Q24 29 29 34Q24 39 19 34Z" stroke="none" fill={coral} />}
      {mood === 'sad' && <path d="M11 23Q1 36 11 36Q20 36 11 23" strokeWidth={1.7} fill={blue} />}
      {mood === 'fear' && <path strokeWidth="2.5" d="M8 7 5 3M40 7 43 3M3 13 1 12M45 13 47 12" />}
      {mood === 'worry' && <path fill={blue} d="M39 4C35 11 30 18 39 18Q48 18 39 4Z" />}
    </g>
  )
}

function pain(x = 35, y = 12, size = 1) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        d="M0 -11 3 -5 9 -8 6 -2 12 1 5 4 7 10 1 7 -4 12 -5 5 -12 4 -7 -2 -10 -8 -3 -6Z"
        fill="#ec3f41"
        stroke="#971c36"
        strokeWidth={1.55}
      />
      <circle fill={cream} stroke="none" r="3" />
    </g>
  )
}

function child(shirt = teal, transform?: string, sad = false) {
  return (
    <g transform={transform}>
      <path d="M9 44Q9 29 24 29T39 44Z" fill={shirt} />
      <circle cx="24" cy="18" r="14.4" fill={skin} />
      <path d="M10 19Q6 5 22 3Q38 2 39 17Q30 16 24 10Q21 15 10 19Z" fill={hair} />
      <path
        fill="none"
        strokeWidth="2.7"
        d={'M18 19v1 M30 19v1 ' + (sad ? 'M20 27Q24 22 28 27' : 'M20 25Q24 29 28 25')}
      />
    </g>
  )
}

function together(embrace = false) {
  return (
    <>
      {child(blue, 'translate(-3 7) scale(.72)')}
      {child(coral, 'translate(17 7) scale(.72)')}
      {embrace && <path d="M7 33Q23 44 41 33L40 39Q23 48 8 39Z" fill={skin} />}
      {heart(24, 10, 0.72)}
    </>
  )
}
function heart(x: number, y: number, size = 1) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0 11C-25 -5 -8 -16 0 -7C8 -16 25 -5 0 11Z"
      fill="#fa5e73"
      stroke="#85203c"
    />
  )
}
function marks(x: number, y: number) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path stroke="#fff" strokeWidth="6" d="M-5 -3Q-5 -10 1 -10T5 -3Q5 -1 0 1V3M0 9v.6" fill="none" />
      <path stroke={ink} strokeWidth="3.2" d="M-5 -3Q-5 -10 1 -10T5 -3Q5 -1 0 1V3M0 9v.6" fill="none" />
    </g>
  )
}
function waveMark(transform?: string) {
  return (
    <path transform={transform} d="M10 9 34 9 38 13 38 26 34 30H22L15 37V30H10L6 26V13Z" fill="white" />
  )
}
function openPalm(x = 0, y = 0, size = 1, shade = skin) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      fill={shade}
      d="M12 28V12Q12 7 18 10V22V7Q21 2 25 6V21V8Q28 4 32 8V22V13Q36 9 39 14V30Q39 43 26 44Q18 44 14 39L4 26Q5 18 12 28Z"
    />
  )
}
function blocked() {
  return (
    <g fill="none">
      <path d="M6 5 42 43" stroke="white" strokeWidth={7.5} />
      <path d="M6 5 42 43" stroke={berry} strokeWidth={4.4} />
    </g>
  )
}
function move(direction: 'walk' | 'dance' | 'up') {
  return (
    <>
      <circle cx="24" cy="8" r="5.5" fill={skin} />
      <path
        fill="none"
        strokeWidth={4}
        d={
          direction === 'dance'
            ? 'M4 12 15 20 33 17 41 5M19 28 11 43M28 27Q35 39 42 30'
            : direction === 'walk'
              ? 'M5 27 16 18 30 19 40 24M18 28 14 40 5 40 M27 28 36 43'
              : 'M9 29 17 18H31L39 29M20 28 17 43M28 28 31 43'
        }
      />
      <path d="M16 18Q24 12 32 18L30 30H18Z" fill={direction === 'dance' ? coral : teal} />
      {direction === 'up' && <path d="M40 18V5L35 10M40 5 45 10" fill="none" strokeWidth={3} />}
      {direction === 'dance' && <path d="M10 39 3 41M10 34 4 32M33 41 43 40" stroke={berry} />}
    </>
  )
}
function cup() {
  return (
    <>
      <path d="M8 7H40L35 42H13Z" fill="#f6ffff" />
      <path d="M10 19Q17 15 24 19T38 19L35 42H13Z" fill="#62c0f0" />
      <path d="M16 23 18 36" stroke="white" strokeWidth="3" />
    </>
  )
}
function bed() {
  return (
    <>
      <rect x="4" y="29" width="40" height="10" rx="3" fill={cream} />
      <path d="M4 15V44M44 24V44" strokeWidth={3.5} />
      {face('asleep', 'translate(3 11) scale(.45)')}
      <path d="M20 32V22Q42 21 44 32Z" fill={teal} />
    </>
  )
}
function car(toy = false) {
  return (
    <>
      <path d="M6 22 13 11Q15 9 18 9H29Q34 10 38 22L44 25V35H4V27Z" fill={toy ? gold : coral} />
      <path d="M11 22 17 13H28L34 22ZM23 13V22" fill="#eaffff" />
      <path d="M5 28h4M39 28h4" stroke={cream} strokeWidth="3" />
      <circle cx="13" cy="35" r="5" fill={teal} />
      <circle cx="34" cy="35" r="5" fill={teal} />
      {toy && <path d="M13 35h.1M34 35h.1M21 28h5" strokeWidth={3} />}
    </>
  )
}
function train(kind: 'bus' | 'train' | 'tram' | 'metro') {
  return (
    <>
      {kind === 'metro' && <path d="M2 40V24Q2 2 24 2T46 24V40" fill="#7099b1" />}
      {kind === 'tram' && <path d="M14 2H37M24 2 33 6 24 10 15 6Z" fill="white" />}
      {kind !== 'bus' && <path d="M17 35L10 45M31 35 38 45M15 41H33" />}
      {kind === 'bus' && <path d="M11 36V41M37 36V41M4 14V21M44 14V21" strokeWidth={4} />}
      <rect
        x={kind === 'metro' ? 10 : 8}
        y={kind === 'tram' || kind === 'metro' ? 10 : 5}
        width={kind === 'metro' ? 28 : 32}
        height={kind === 'tram' || kind === 'metro' ? 26 : 32}
        rx={kind === 'train' ? 10 : 5}
        fill={kind === 'bus' ? gold : kind === 'train' ? teal : kind === 'tram' ? coral : blue}
      />
      <path
        d={kind === 'train' ? 'M13 20Q13 10 22 10H26Q35 10 35 20V23H13Z' : 'M13 14H35V24H13ZM24 14V24'}
        fill="#edffff"
      />
      <path d="M16 30h1M31 30h1" strokeWidth={4} stroke="white" />
      {kind === 'bus' && <path d="M19 9h10" />}
    </>
  )
}
function badge(Icon: LucideIcon, x = 35, y = 12, color = gold, size = 20) {
  return (
    <>
      <circle cx={x} cy={y} r={size / 2 + 1} fill={color} strokeWidth={1.5} />
      <Icon
        x={x - size / 2}
        y={y - size / 2}
        width={size}
        height={size}
        stroke={ink}
        fill="none"
        strokeWidth={2.5}
      />
    </>
  )
}
function glyph(Icon: LucideIcon, fill = 'none', size = 43, x = 2.5, y = 2.5) {
  return <Icon x={x} y={y} width={size} height={size} stroke={ink} fill={fill} strokeWidth={1.75} />
}
function star(x: number, y: number, scale = 1) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0-11L3-4L11-4L5 2L7 10L0 6L-7 10L-5 2L-11-4L-3-4Z"
      fill={gold}
    />
  )
}
function breathe() {
  return <path d="M11 13Q5 7 10 3M21 13Q15 7 20 3M31 13Q25 7 30 3" fill="none" />
}

const scenes: Record<Picture['id'], ReactNode> = {
  'needs-1': (
    <>
      {cup()}
      <path fill="#43b7f8" d="M37 5Q21 25 37 25T37 5Z" />
    </>
  ),
  'needs-2': (
    <>
      <circle cx="24" cy="24" r="12" fill={cream} />
      <circle cx="24" cy="24" r="7" fill={gold} />
      <path d="M6 9V41M2 9V23H10V9M42 23V41" fill="none" strokeWidth="2.8" />
      <ellipse cx="42" cy="16" rx="4" ry="8" fill="white" />
    </>
  ),
  'needs-3': (
    <>
      <rect x="4" y="5" width="13" height="23" rx="2" fill="#fff" />
      <path d="M8 9H13M7 24H44Q44 32 34 35L38 43H15L18 35Q9 33 7 24Z" fill="#fff" />
      <rect x="15" y="19" width="29" height="6" rx="2" fill={blue} />
      <path d="M18 35H33" />
    </>
  ),
  'needs-4': (
    <>
      {face('calm', 'translate(1 2) scale(.86)')}
      {glyph(Droplets, blue, 22, 24, 14)}
      {openPalm(3, 23, 0.48)}
    </>
  ),
  'needs-5': (
    <>
      <path d="M3 5H19Q26 5 26 12V14H18V12H3Z" fill="#b6d7e9" />
      <path d="M19 16V22M24 16V22M29 16V22" stroke="#2089cc" strokeWidth={3} />
      <path
        d="M3 28H11Q15 23 21 26L27 28Q30 32 26 33H18L28 34 40 26Q46 25 44 31L31 42H13L10 39H3Z"
        fill={skin}
      />
      <circle cx="36" cy="20" r="4" fill="white" />
    </>
  ),
  'needs-6': (
    <>
      {face('asleep', 'translate(0 6) scale(.87)')}
      {glyph(Moon, gold, 25, 22, 0)}
    </>
  ),
  'needs-7': (
    <>
      {glyph(Shirt, blue, 33, 0, 4)}
      {glyph(Shirt, coral, 30, 18, 17)}
      <path d="M28 6H43L39 2M43 6 39 10" fill="none" />
    </>
  ),
  'needs-8': (
    <>
      <path d="M4 22L12 15H37L44 22V41H4Z" fill={teal} />
      <path d="M4 22H44M14 19H34M18 19Q18 10 12 8Q20 1 31 6L37 12L30 19Z" fill="#fff" />
      <path d="M14 31H34" stroke={cream} strokeWidth="4" />
    </>
  ),
  'needs-9': (
    <>
      {glyph(Armchair, blue, 38, 2, 8)}
      {badge(ArrowDown, 37, 11, cream, 17)}
    </>
  ),
  'needs-10': move('up'),
  'needs-11': (
    <>
      {glyph(Trees, teal, 40, 0, 4)}
      {glyph(Sun, gold, 21, 26, 0)}
    </>
  ),
  'needs-12': (
    <>
      {glyph(House, cream, 43)}
      {badge(VolumeX, 34, 34, blue, 21)}
    </>
  ),
  'needs-13': (
    <>
      {glyph(Lightbulb, gold, 42, 3, 5)}
      <path d="M4 15l-2 -1M10 6 7 3M24 3V1M38 6 41 3M44 15l2 -1" stroke="#b26912" />
    </>
  ),
  'food-1': (
    <>
      <path d="M24 14C2-1 -3 32 15 42Q20 44 24 41Q31 46 37 39C51 19 39 5 24 14Z" fill="#fb6262" />
      <path d="M24 14Q24 3 17 3M25 9Q37 11 38 2Q26 1 25 9Z" fill={teal} />
      <path d="M11 23Q11 16 16 17" fill="none" stroke="#fff4dd" strokeWidth="3" />
    </>
  ),
  'food-2': (
    <>
      <path d="M6 31Q30 33 31 9L30 4H36L37 10C52 39 17 52 5 36Z" fill="#ffd751" />
      <path d="M13 35Q29 39 36 21" fill="none" stroke="#bd7a26" />
    </>
  ),
  'food-3': custom('food-3'),
  'food-4': (
    <>
      <path d="M3 26Q3 10 24 10T45 26V31Q43 39 31 39H12Q3 38 3 31Z" fill="#eba452" />
      <path d="M4 29Q25 35 44 28" fill="none" />
      <path d="M13 15l4 6M22 12l5 7M31 14l4 6" stroke={cream} strokeWidth="3.5" />
    </>
  ),
  'food-5': (
    <>
      {breathe()}
      <ellipse cx="24" cy="23" rx="20" ry="7" fill="#ffb747" />
      <path d="M4 23Q24 33 44 23Q43 41 24 41T4 23Z" fill={blue} />
      <path d="M12 22h3M27 21h3" stroke="#15804b" strokeWidth="3" />
      <path d="M34 21 44 11" />
    </>
  ),
  'food-6': (
    <>
      <path d="M10 24Q-2 8 13 10Q16 2 23 12Q29 3 35 12Q48 9 38 25" fill="#90ce61" />
      <circle cx="17" cy="20" r="6" fill={coral} />
      <circle cx="33" cy="17" r="5" fill={teal} />
      <path d="M4 22H44Q42 42 24 42T4 22Z" fill={cream} />
    </>
  ),
  'food-7': (
    <>
      <path d="M4 18Q0 6 14 6H34Q48 6 44 18L41 22V40H7V22Z" fill="#db8b37" />
      <rect x="9" y="11" width="30" height="25" rx="4" fill="#ffdf8d" stroke="none" />
      <circle cx="18" cy="20" r="9" fill="#f8775b" />
      <path d="M15 17L17 18M21 21L22 23" stroke={cream} />
      <circle cx="29" cy="26" r="9" fill="#8dcc63" />
      <path d="M27 23v2M31 26v2M26 29h1" stroke={cream} />
    </>
  ),
  'food-8': (
    <>
      <path d="M9 28C10 12 17 4 24 4S39 18 39 28C39 48 9 48 9 28Z" fill="#fff7d9" />
      <path d="M15 24Q15 18 20 14" stroke="white" strokeWidth={4} fill="none" />
    </>
  ),
  'food-9': (
    <>
      <path d="M5 41Q13 13 23 13Q35 12 35 23Q32 35 5 42ZM19 18L24 22M13 28L17 31" fill="#ff9547" />
      <path d="M26 13Q20 0 31 5L33 12Q44 -2 43 10L36 15Q49 13 44 23L35 22Z" fill={teal} />
    </>
  ),
  'food-10': (
    <>
      <path d="M25 31Q19 12 30 7Q45 8 43 25Q38 42 25 31Z" fill="#eb4954" />
      <path d="M18 16L26 4L30 10L37 3L38 15Z" fill={teal} />
      <circle cx="12" cy="31" r="8" fill="#7e83db" />
      <circle cx="24" cy="36" r="7" fill="#8d91ee" />
      <path d="M29 20h.1M37 22h.1M32 28h.1" stroke={cream} />
    </>
  ),
  'food-11': glyph(Fish, blue),
  'food-12': glyph(Cookie, '#edb366'),
  'food-13': (
    <>
      <ellipse cx="24" cy="31" rx="20" ry="11" fill={cream} />
      <g stroke="#bf7c20" fill="none" strokeWidth="3">
        <path d="M10 31Q10 20 24 27T39 28M11 33Q18 28 24 33T37 32M15 25Q19 13 29 24M23 24V11M28 22V11" />
      </g>
      <path d="M20 3V10Q26 16 32 10V3M26 3V9" fill="none" />
    </>
  ),
  'drink-1': custom('drink-1'),
  'drink-2': custom('drink-2'),
  'drink-3': (
    <>
      <path d="M9 12L15 5H30L34 12V42H9Z" fill="#fffdf0" />
      <path d="M9 12H34M15 5V2H30V5M9 20H34V33H9Z" fill={blue} />
      <path d="M21 21Q10 31 21 31T21 21" fill="white" stroke="none" />
      <path d="M28 24H45L42 43H30Z" fill="white" />
      <path d="M28 29H44" stroke="#80a6b5" />
    </>
  ),
  'drink-4': custom('drink-4'),
  'drink-5': (
    <>
      {custom('drink-5')}
      <path d="M13 22Q19 17 25 22" stroke={cream} fill="none" />
    </>
  ),
  'drink-6': custom('drink-6'),
  'drink-7': (
    <>
      {custom('drink-7')}
      {badge(Snowflake, 36, 12, '#e7faff', 18)}
    </>
  ),
  'drink-8': custom('drink-8'),
  'drink-9': (
    <>
      {custom('drink-9')}
      <path d="M2 29H9M39 29H46" stroke={berry} strokeWidth="3" />
    </>
  ),
  'drink-10': custom('drink-10'),
  'drink-11': custom('drink-11'),
  'drink-12': custom('drink-12'),
  'drink-13': (
    <>
      {cup()}
      {blocked()}
    </>
  ),
  'emotion-1': face('joy'),
  'emotion-2': face('sad'),
  'emotion-3': face('angry'),
  'emotion-4': face('fear'),
  'emotion-5': face('surprise'),
  'emotion-6': face('calm'),
  'emotion-7': face('worry'),
  'emotion-8': (
    <>
      {face('curious', 'translate(-2 4) scale(.9) rotate(-10 24 24)')}
      {star(39, 9, 0.6)}
    </>
  ),
  'emotion-9': face('bored'),
  'emotion-10': (
    <>
      {face('sad', 'translate(0 6) scale(.84)')}
      {heart(36, 11, 0.84)}
    </>
  ),
  'emotion-11': face('laugh'),
  'emotion-12': (
    <>
      {face('proud', 'translate(0 -1) scale(.94)')}
      {star(36, 35, 0.9)}
    </>
  ),
  'emotion-13': (
    <>
      {face('unsure', 'translate(0 6) scale(.83)')}
      {marks(39, 13)}
    </>
  ),
  'family-1': custom('family-1'),
  'family-2': (
    <>
      {custom('family-2')}
      <path d="M17 29Q19 23 24 26Q30 23 31 29L24 28Z" fill={hair} strokeWidth="1.6" />
    </>
  ),
  'family-3': custom('family-3'),
  'family-4': custom('family-4'),
  'family-5': (
    <>
      {custom('family-5')}
      <path d="M8 14Q8 3 22 3T38 14Z" fill={blue} />
      <path d="M11 14H44" strokeWidth={3.5} />
    </>
  ),
  'family-6': custom('family-6'),
  'family-7': (
    <>
      {child(blue, 'translate(-4 3) scale(.76)')}
      {child(coral, 'translate(14 2) scale(.82)')}
      {child(teal, 'translate(9 17) scale(.65)')}
    </>
  ),
  'family-8': (
    <>
      {glyph(House, cream)}
      {heart(24, 27, 0.76)}
    </>
  ),
  'family-9': (
    <>
      {glyph(PhoneCall, teal, 36, 1, 8)}
      {heart(35, 11, 0.85)}
    </>
  ),
  'family-10': (
    <>
      <rect x="3" y="6" width="42" height="36" rx="4" fill="#fff" />
      <g transform="translate(5 6) scale(.82)">{together()}</g>
    </>
  ),
  'family-11': together(),
  'family-12': (
    <>
      <g transform="translate(-1 2) scale(.94)">{together(true)}</g>
      {marks(40, 12)}
    </>
  ),
  'family-13': (
    <>
      <path d="M6 23V6L16 13Q24 10 32 13L42 6V23Q45 43 24 43T6 23Z" fill="#e9a659" />
      <path d="M15 22v2M33 22v2M21 27h6l-3 3Z M14 32H3M34 32H45" />
      <path d="M17 33Q20 37 24 32Q28 37 31 33" fill="none" />
    </>
  ),
  'school-1': (
    <>
      <rect x="5" y="4" width="38" height="22" rx="2" fill="#228370" />
      <path d="M11 20L17 10L23 20Z M28 12H37M28 17H34" fill="none" stroke="white" />
      <path d="M5 36V44M19 36V44M29 36V44M43 36V44" />
      <path d="M2 36L5 30H19L22 36Z M26 36L29 30H43L46 36Z" fill={gold} />
    </>
  ),
  'school-2': (
    <>
      <rect x="17" y="5" width="28" height="27" rx="3" fill={teal} />
      <path d="M24 12H39M24 18H35" stroke="white" />
      {child(coral, 'translate(-4 8) scale(.8)')}
      <path d="M23 32L37 21" />
    </>
  ),
  'school-3': (
    <>
      <rect x="7" y="4" width="34" height="40" rx="3" fill={teal} />
      <path d="M12 5V43M17 12H36V28H17Z" fill={cream} />
      <path d="M21 17H32M21 22H29" strokeWidth="1.7" />
    </>
  ),
  'school-4': glyph(Pencil, gold),
  'school-5': (
    <>
      {glyph(BookOpen, 'white', 40, 0, 6)}
      {marks(38, 14)}
    </>
  ),
  'school-6': glyph(Ruler, gold),
  'school-7': glyph(Eraser, coral),
  'school-8': (
    <>
      {glyph(Backpack, blue, 41, 0, 5)}
      {marks(39, 14)}
    </>
  ),
  'school-9': (
    <>
      {glyph(CalendarDays, cream)}
      <path d="M13 23H21M27 23H34M13 32H21" stroke={berry} strokeWidth={3} />
    </>
  ),
  'school-10': (
    <>
      {glyph(Bell, gold, 36, 6, 8)}
      <path d="M9 5Q2 11 3 20 M39 5Q46 11 45 20" fill="none" />
    </>
  ),
  'school-11': (
    <>
      <rect x="3" y="6" width="42" height="36" rx="3" fill={cream} />
      <rect x="7" y="10" width="8" height="27" fill={teal} />
      <rect x="16" y="13" width="8" height="24" fill={blue} />
      <path d="M25 14 33 11 41 34 33 37Z" fill={coral} />
    </>
  ),
  'school-12': (
    <>
      {glyph(House, cream)}
      {glyph(Utensils, teal, 22, 13, 16)}
    </>
  ),
  'school-13': (
    <>
      {child(gold, 'translate(5 5) scale(.9)')}
      <path d="M16 40Q9 36 9 17" strokeWidth="6" fill="none" />
      {openPalm(-1, 1, 0.45)}
    </>
  ),
  'home-1': (
    <>
      {glyph(House, cream)}
      <path d="M5 23L24 5 43 23" fill="none" stroke="#bb3a3d" strokeWidth={4} />
    </>
  ),
  'home-2': (
    <>
      {glyph(DoorOpen, gold, 42, 0, 4)}
      {heart(37, 14, 0.8)}
    </>
  ),
  'home-3': (
    <>
      {glyph(House, cream)}
      {glyph(CookingPot, blue, 25, 12, 13)}
    </>
  ),
  'home-4': glyph(Bath, blue),
  'home-5': glyph(Sofa, teal),
  'home-6': (
    <>
      <path d="M5 15L32 5 44 33 17 43Z" fill={blue} />
      <path d="M7 13L35 6 43 33 15 40Z" fill={teal} />
      <path d="M8 19L36 12M10 27L38 20M12 35L40 28M15 12L22 38M24 10L31 35" stroke={cream} />
      <path d="M15 40L43 33" stroke={ink} />
    </>
  ),
  'home-7': (
    <path
      d="M6 11Q9 8 15 12Q24 15 35 11Q48 5 42 18Q39 25 43 31Q48 43 35 38Q24 34 13 38Q1 43 5 32Q9 24 5 17Q1 12 6 11ZM10 16L15 19M38 32 33 30"
      fill="white"
    />
  ),
  'home-8': (
    <>
      <rect x="6" y="6" width="36" height="34" fill="#9adeff" />
      <path d="M24 6V40M6 6L16 11V34L6 40ZM42 6L32 11V34L42 40Z" fill="white" />
      <path d="M3 42H45" strokeWidth="4" />
    </>
  ),
  'home-9': (
    <>
      <path d="M8 42V6H38V42Z" fill={cream} />
      <path d="M13 41V11H33V41ZM26 27H28" fill="#e9ae76" />
      <path d="M37 42H43M5 42H11" />
      {badge(ArrowRight, 10, 21, blue, 16)}
    </>
  ),
  'home-10': (
    <>
      {glyph(LampDesk, gold)}
      <path d="M11 21L5 27M17 23L14 30" stroke="#a5620f" />
    </>
  ),
  'home-11': (
    <>
      {glyph(Lightbulb, 'white')}
      {blocked()}
    </>
  ),
  'home-12': glyph(KeyRound, gold),
  'home-13': (
    <>
      {glyph(House, cream, 38, 0, 6)}
      {glyph(BrushCleaning, teal, 27, 21, 18)}
    </>
  ),
  'clothes-1': clothes[0],
  'clothes-2': clothes[1],
  'clothes-3': clothes[2],
  'clothes-4': clothes[3],
  'clothes-5': clothes[4],
  'clothes-6': clothes[5],
  'clothes-7': clothes[6],
  'clothes-8': clothes[7],
  'clothes-9': clothes[8],
  'clothes-10': clothes[9],
  'clothes-11': clothes[10],
  'clothes-12': (
    <>
      {clothes[0]}
      {pain(35, 17, 0.85)}
    </>
  ),
  'clothes-13': (
    <>
      <g fill={coral} transform="translate(-1 2) scale(.82)">
        {clothes[1]}
      </g>
      {badge(ArrowDown, 36, 33, cream, 19)}
    </>
  ),

  'toys-1': (
    <>
      <circle cx="24" cy="24" r="20" fill={gold} />
      <path fill={coral} d="M6 15Q28 18 28 44L38 39Q36 11 8 12Z" />
      <path fill={blue} d="M17 6Q42 12 42 33Q51 6 25 4Z" />
    </>
  ),
  'toys-2': (
    <>
      <rect x="5" y="25" width="18" height="18" rx="3" fill={teal} />
      <rect x="25" y="25" width="18" height="18" rx="3" fill={coral} />
      <rect x="15" y="5" width="18" height="18" rx="3" fill={gold} />
    </>
  ),
  'toys-3': glyph(Puzzle, teal),
  'toys-4': car(true),
  'toys-5': (
    <>
      <path d="M13 42L22 35 28 35 35 42M5 29L25 21 43 29" strokeWidth="6" />
      <path d="M17 20L10 39H38L31 20Z" fill={coral} />
      <circle cx="24" cy="13" r="10" fill={skin} />
      <path d="M20 12v1M28 12v1M23 17h2" />
      <path d="M14 12Q12 3 24 3Q34 3 34 13L23 8Z" fill={gold} />
      <circle cx="11" cy="13" r="4" fill={gold} />
      <circle cx="37" cy="13" r="4" fill={gold} />
    </>
  ),
  'toys-6': custom('toys-6'),
  'toys-7': (
    <>
      <path d="M4 18H24V7H41V36H4ZM8 18V9H16V18" fill={coral} />
      <path d="M28 11H36V20H28Z" fill="#e6ffff" />
      <circle cx="12" cy="36" r="6" fill={gold} />
      <circle cx="33" cy="35" r="9" fill={teal} />
    </>
  ),
  'toys-8': (
    <>
      <path d="M23 21V45" strokeWidth="3.4" />
      <path d="M24 21L8 4H24L41 21H24L40 38H24L7 21Z" fill={teal} />
      <path d="M24 21L40 4V21H24L8 38V21Z" fill={coral} />
      <circle cx="24" cy="21" r="4" fill={gold} />
    </>
  ),
  'toys-9': (
    <>
      {glyph(Balloon, coral)}
      <path d="M16 15Q17 11 21 11" fill="none" stroke="white" strokeWidth={3} />
    </>
  ),
  'toys-10': (
    <>
      <path d="M5 28H43V42H5ZM9 28V23H15V28M32 28V23H38V28" fill={teal} />
      <path d="M12 10H37V24H12ZM16 10V5H22V10M27 10V5H33V10" fill={gold} />
    </>
  ),
  'toys-11': (
    <>
      <circle cx="14" cy="14" r="10" fill="#dff6ff" />
      <circle cx="35" cy="9" r="5" fill="#fff4dc" />
      <circle cx="31" cy="26" r="8" fill="none" />
      <path d="M25 32 14 43M9 15Q9 10 14 10" strokeWidth={3} />
    </>
  ),
  'toys-12': (
    <>
      <rect x="5" y="6" width="33" height="33" rx="3" fill={cream} />
      <path d="M6 17H38 M6 28H38 M16 7V38M27 7V38" />
      <circle cx="12" cy="12" r="4" fill={coral} />
      <circle cx="22" cy="22" r="4" fill={teal} />
      {badge(Dices, 36, 35, gold, 19)}
    </>
  ),
  'transport-1': train('bus'),
  'transport-2': (
    <>
      {car()}
      <path d="M3 44H45" strokeDasharray="7 5" />
    </>
  ),
  'transport-3': train('train'),
  'transport-4': train('tram'),
  'transport-5': train('metro'),
  'transport-6': glyph(Plane, 'white'),
  'transport-7': (
    <>
      {glyph(Ship, blue)}
      <path d="M15 12H32M20 7H27M24 21V34" fill="none" strokeWidth={2.5} />
    </>
  ),
  'transport-8': (
    <>
      <circle cx="11" cy="32" r="9" fill="white" />
      <circle cx="37" cy="32" r="9" fill="white" />
      <path
        d="M11 32L19 16 24 32H11M24 32L33 18H19M37 32L31 11H39M15 14H22"
        strokeWidth="2.8"
        fill="none"
      />
    </>
  ),
  'transport-9': move('walk'),
  'transport-10': (
    <>
      <rect x="6" y="4" width="32" height="28" rx="3" fill="#fff" />
      {glyph(BusFront, gold, 25, 10, 5)}
      <path d="M22 32V45" strokeWidth="4" />
      {marks(39, 30)}
    </>
  ),
  'transport-11': glyph(Ticket, gold),
  'transport-12': (
    <>
      <g transform="translate(-3 3) scale(.8)">{train('bus')}</g>
      {badge(ArrowRight, 36, 30, cream, 20)}
    </>
  ),
  'actions-1': (
    <>
      {glyph(BookOpen, cream)}
      <path d="M10 16H19M10 24H19M29 16H38M29 24H38" stroke="#638c92" />
    </>
  ),
  'actions-2': (
    <>
      <rect x="5" y="7" width="32" height="36" rx="3" fill="white" />
      <path d="M11 15H23M11 22H18M11 34H28" stroke={blue} />
      {glyph(Pencil, gold, 33, 14, 0)}
    </>
  ),
  'actions-3': (
    <>
      {glyph(Palette, cream)}
      <path d="M15 16h.1M26 12h.1" stroke={berry} strokeWidth="5" />
      <path d="M35 19h.1M13 27h.1" stroke={teal} strokeWidth="5" />
    </>
  ),
  'actions-4': (
    <>
      <rect x="4" y="5" width="40" height="38" rx="5" fill={cream} />
      <path d="M5 15H44M5 25H44M5 35H44" />
      {[10, 20, 30].map((x, i) => (
        <g key={x} transform={`translate(0 ${10 * i})`}>
          {Array.from({ length: i + 1 }, (_, j) => (
            <circle key={j} cx={11 + 10 * j} cy="15" r="4" fill={[coral, teal, blue][i]} />
          ))}
        </g>
      ))}
    </>
  ),
  'actions-5': (
    <>
      {glyph(Ear, skin, 38, 0, 6)}
      <path d="M34 24Q40 19 34 13M39 29Q49 19 39 8" fill="none" stroke="#187779" strokeWidth="3" />
    </>
  ),
  'actions-6': (
    <>
      {glyph(Gamepad2, teal)}
      <path d="M31 24h.1M35 20h.1M11 23h9M15 19v8" stroke="white" strokeWidth={3} />
    </>
  ),
  'actions-7': (
    <>
      {glyph(MicVocal, blue, 38, 1, 6)}
      {glyph(Music, gold, 19, 28, 3)}
    </>
  ),
  'actions-8': move('dance'),
  'actions-9': (
    <>
      <path d="M4 42V21H44V42Z" fill={teal} />
      <path d="M3 21L24 4 45 21Z" fill={coral} />
      <path d="M4 31H44M15 21V31M33 21V31M24 31V42" fill="none" />
    </>
  ),
  'actions-10': (
    <>
      <ellipse cx="24" cy="37" rx="20" ry="7" fill={blue} />
      <path d="M11 35Q10 26 18 23Q28 17 36 27Q42 34 32 37L19 38Z" fill={teal} />
      <path d="M4 9L14 10L24 5L36 6Q40 10 36 12L27 13L31 18Q31 23 26 21L19 17L13 20H4" fill={skin} />
    </>
  ),
  'actions-11': (
    <>
      <path d="M10 6H44V41H26L17 27Z" fill={cream} />
      {glyph(Scissors, blue, 34, 0, 8)}
    </>
  ),
  'actions-12': (
    <>
      {glyph(Eye, 'white')}
      <circle cx="24" cy="24" r="6" fill={blue} />
      <circle cx="23" cy="23" r="2" fill={ink} />
    </>
  ),
  'requests-1': (
    <>
      {openPalm(5, 11, 0.78)}
      <circle cx="13" cy="11" r="8" fill={coral} />
      <path d="M34 3V18L29 13M34 18 39 13" fill="none" strokeWidth="3" />
    </>
  ),
  'requests-2': (
    <>
      {waveMark()}
      {glyph(Repeat2, teal, 22, 11, 8)}
    </>
  ),
  'requests-3': (
    <>
      {glyph(Eye, 'white', 42, 1, 0)}
      {badge(Repeat2, 31, 35, gold, 19)}
    </>
  ),
  'requests-4': glyph(Hourglass, gold),
  'requests-5': (
    <>
      {waveMark()}
      {glyph(Plus, teal, 21, 12, 9)}
      {marks(39, 34)}
    </>
  ),
  'requests-6': (
    <>
      {child(blue, 'translate(-2 7) scale(.78)')}
      {child(coral, 'translate(14 13) scale(.65)')}
      {marks(40, 13)}
    </>
  ),
  'requests-7': (
    <>
      {child(teal, 'translate(-6 2) scale(.78)')}
      {child(blue, 'translate(16 2) scale(.78)')}
      <path d="M9 36L24 41 39 36" fill="none" strokeWidth={5} />
    </>
  ),
  'requests-8': glyph(PackageOpen, gold),
  'requests-9': (
    <>
      {glyph(Volume1, blue, 39, 2, 4)}
      {badge(ArrowDown, 36, 33, cream, 17)}
    </>
  ),
  'requests-10': (
    <>
      {waveMark('scale(.9)')}
      {glyph(Turtle, teal, 32, 15, 16)}
      <path d="M13 17h.1M19 17h.1M25 17h.1" strokeWidth="3" />
    </>
  ),
  'requests-11': (
    <>
      <circle cx="12" cy="26" r="8" fill={gold} />
      <rect x="27" y="18" width="16" height="16" rx="2" fill={teal} />
      <path d="M12 11Q22 1 35 10L30 12M35 10 33 4" fill="none" strokeWidth={3} />
      {marks(25, 35)}
    </>
  ),
  'requests-12': (
    <>
      {child(coral, 'translate(-3 10) scale(.76)')}
      {waveMark('translate(17 -3) scale(.75)')}
      {marks(34, 12)}
    </>
  ),
  'refuse-1': (
    <>
      <circle cx="24" cy="24" r="20" stroke={berry} fill="#fff" />
      <path d="M14 14 34 34M34 14 14 34" stroke={berry} strokeWidth="6" />
    </>
  ),
  'refuse-2': (
    <>
      {face('bored', 'translate(-3 7) scale(.75)')}
      {openPalm(19, 8, 0.65, cream)}
    </>
  ),
  'refuse-3': openPalm(),
  'refuse-4': (
    <>
      <path d="M15 3H33L45 15V33L33 45H15L3 33V15Z" fill="#cf233f" stroke="#8c1129" />
      {openPalm(9, 7, 0.66, '#fff')}
    </>
  ),
  'refuse-5': (
    <>
      {glyph(Clock, cream)}
      {badge(X, 35, 34, '#ff9ca6', 17)}
    </>
  ),
  'refuse-6': (
    <>
      {child(teal, 'translate(12 1) scale(.91)', true)}
      {openPalm(-1, 12, 0.62)}
      {blocked()}
    </>
  ),
  'refuse-7': (
    <>
      {glyph(Backpack, blue, 38, 0, 8)}
      {openPalm(20, 0, 0.57)}
      {blocked()}
    </>
  ),
  'refuse-8': (
    <>
      {glyph(Puzzle, gold, 37, 0, 2)}
      {badge(X, 35, 35, '#ff9ca6', 19)}
    </>
  ),
  'refuse-9': (
    <>
      {face('unsure', 'translate(0 6) scale(.86)')}
      {badge(Undo2, 36, 12, cream, 17)}
    </>
  ),
  'refuse-10': (
    <>
      {glyph(DoorOpen, gold, 39, 0, 4)}
      {badge(ArrowRight, 36, 26, cream, 19)}
    </>
  ),
  'refuse-11': (
    <>
      <path d="M4 29H14V39H4ZM19 29H29V39H19ZM34 29H44V39H34Z" fill={teal} />
      <path d="M9 23Q23 1 39 23L31 21M39 23 39 15" fill="none" strokeWidth={3} />
      <path d="M20 30L28 38M28 30 20 38" stroke={berry} />
    </>
  ),
  'refuse-12': (
    <>
      {waveMark()}
      {marks(22, 19)}
      {blocked()}
    </>
  ),
  'help-1': (
    <>
      {glyph(HandHelping, skin, 46, 1, 4)}
      {heart(25, 12, 0.8)}
    </>
  ),
  'help-2': (
    <>
      {child(blue, 'translate(0 0) scale(1)')}
      {waveMark('translate(23 -1) scale(.57)')}
      <path d="M35 7V11M35 14V14.2" />
    </>
  ),
  'help-3': (
    <>
      {child(blue, 'translate(-6 0) scale(.92)')}
      {child(teal, 'translate(17 11) scale(.74)')}
    </>
  ),
  'help-4': (
    <>
      {face('tired', 'translate(-1 4) scale(.83)')}
      {badge(Pause, 36, 33, cream, 19)}
    </>
  ),
  'help-5': (
    <>
      {face('unsure', 'translate(4 8) scale(.8)')}
      {marks(10, 13)}
      {marks(38, 13)}
    </>
  ),
  'help-6': (
    <>
      <path
        d="M9 43V22L40 6M8 22L37 42"
        strokeWidth="6"
        stroke={teal}
        fill="none"
        strokeDasharray="4 6"
      />
      {glyph(MapPin, coral, 25, 0, 1)}
      {marks(31, 21)}
    </>
  ),
  'help-7': (
    <>
      {glyph(KeyRound, gold, 35, 0, 7)}
      {glyph(Search, '#eaffffa8', 36, 12, 10)}
    </>
  ),
  'help-8': (
    <>
      {glyph(BookOpenText, 'white', 39, 0, 9)}
      {badge(Volume1, 35, 12, blue, 19)}
    </>
  ),
  'help-9': (
    <>
      <path d="M4 41V32H16V23H29V14H44V41Z" fill={teal} />
      <path d="M10 4V25L5 18M10 25 16 18" fill="none" strokeWidth="4" />
    </>
  ),
  'help-10': (
    <>
      {glyph(PackageOpen, gold, 36, 2, 1)}
      {glyph(HandHelping, skin, 32, 15, 16)}
    </>
  ),
  'help-11': (
    <>
      {clothes[0]}
      {glyph(HandHelping, skin, 28, 19, 18)}
    </>
  ),
  'help-12': (
    <>
      {waveMark()}
      {glyph(HandHelping, skin, 32, 15, 16)}
      <path d="M12 18H25" />
    </>
  ),
  'rest-1': (
    <>
      {face('calm', 'translate(-1 1) scale(.86)')}
      <path d="M4 38Q24 31 44 37L42 44H6Z" fill="#b49aea" />
      {glyph(Moon, cream, 18, 28, 1)}
    </>
  ),
  'rest-2': (
    <>
      {glyph(VolumeX, blue)}
      {blocked()}
    </>
  ),
  'rest-3': (
    <>
      {child(blue, 'translate(6 2) scale(.77)')}
      <path d="M11 7Q-4 23 10 41M37 7Q52 23 38 41" fill="none" strokeDasharray="6 4" />
    </>
  ),
  'rest-4': bed(),
  'rest-5': (
    <>
      {glyph(Headphones, teal)}
      {glyph(Music, gold, 22, 13, 16)}
    </>
  ),
  'rest-6': (
    <>
      {glyph(BookOpen, cream)}
      {glyph(TreePine, teal, 15, 8, 14)}
      {glyph(Sun, gold, 14, 26, 16)}
    </>
  ),
  'rest-7': (
    <>
      {glyph(TreePine, teal, 35, 0, 6)}
      <g transform="translate(19 15) scale(.65)">{move('walk')}</g>
    </>
  ),
  'rest-8': (
    <>
      <circle cx="24" cy="10" r="5.5" fill={skin} />
      <path d="M6 4L13 19 35 19 42 4 M21 29L11 43 M27 29L37 43" strokeWidth="4" fill="none" />
      <path d="M16 19Q24 13 32 19L30 30H18Z" fill={teal} />
      <path d="M8 30 4 24 1 30 M47 30 44 24 40 30" fill="none" />
    </>
  ),
  'rest-9': (
    <>
      {custom('toys-6')}
      {heart(36, 37, 0.7)}
    </>
  ),
  'rest-10': (
    <>
      {glyph(Monitor, blue)}
      {blocked()}
    </>
  ),
  'rest-11': (
    <>
      {bed()}
      {badge(Plus, 34, 11, gold, 17)}
    </>
  ),
  'rest-12': (
    <>
      {face('joy', 'translate(0 4) scale(.8)')}
      {badge(Play, 35, 34, teal, 18)}
    </>
  ),
  'health-1': (
    <>
      {face('hurt', 'translate(-1 6) scale(.86)')}
      {pain(35, 12, 0.97)}
    </>
  ),
  'health-2': (
    <>
      {child(blue, 'translate(0 6) scale(.94)', true)}
      {pain(22, 11, 0.8)}
    </>
  ),
  'health-3': (
    <>
      <path d="M13 44V36L9 37L5 32L14 21L19 20H29L34 21L43 32L39 37L35 36V44Z" fill={teal} />
      {child(teal, 'translate(8 -1) scale(.67)', true)}
      <path d="M15 26H33V34H15Z" stroke="none" fill={teal} />
      <path d="M9 37L16 32M39 37L32 32" />
      {pain(24, 37, 0.74)}
    </>
  ),
  'health-4': (
    <>
      {custom('health-4')}
      {pain(36, 14, 0.88)}
    </>
  ),
  'health-5': face('sick'),
  'health-6': (
    <>
      {face('worry', 'translate(-1 8) scale(.8)')}
      {glyph(Sun, gold, 26, 21, 0)}
    </>
  ),
  'health-7': (
    <>
      {face('worry', 'translate(0 8) scale(.8)')}
      {badge(Snowflake, 36, 12, '#85d3ff', 19)}
      <path d="M4 42 9 45 14 42 19 45 24 42 29 45 34 42 39 45" stroke="#2567ac" fill="none" />
    </>
  ),
  'health-8': (
    <>
      {glyph(Ear, skin, 38, 0, 6)}
      <path d="M32 25Q39 19 32 13M38 30Q51 19 38 8" stroke={berry} fill="none" strokeWidth="3.5" />
      {pain(33, 36, 0.55)}
    </>
  ),
  'health-9': (
    <>
      {face('hurt', 'translate(0 10) scale(.78)')}
      {glyph(Sun, gold, 27, 20, 0)}
      <path d="M9 10 15 4" strokeWidth="3" />
    </>
  ),
  'health-10': (
    <>
      {face('tired', 'rotate(10 24 24)')}
      <path d="M4 9Q4 5 9 3M39 45Q45 44 46 38" fill="none" />
    </>
  ),
  'health-11': (
    <>
      {glyph(Armchair, blue, 37, 1, 9)}
      {face('worry', 'translate(20 0) scale(.56)')}
    </>
  ),
  'health-12': (
    <>
      {child('#fff')}
      <path d="M14 27Q11 39 21 37Q30 35 27 31 M21 37Q25 45 32 39" fill="none" />
      <circle cx="34" cy="37" r="3" fill={blue} />
      <path d="M10 13V8Q24-1 38 8V13Z" fill="white" />
      <path d="M20 8H28M24 4V12" stroke="#147f65" strokeWidth="2.7" />
    </>
  ),
}

export function AACPicture({ card }: { card: Picture }) {
  return (
    <span className="aac-picture" aria-hidden="true" data-group={card.id.split('-')[0]}>
      <svg
        viewBox="0 0 48 48"
        fill={colors[Number(card.id.split('-')[1]) % 4]}
        stroke={ink}
        strokeWidth={2.35}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {scenes[card.id]}
      </svg>
    </span>
  )
}
