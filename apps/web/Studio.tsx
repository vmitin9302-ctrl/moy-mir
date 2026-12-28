import { library } from '../../content/lessons/library'
import { toyPic } from '../../packages/character-system/worlds'
import welcome from '../../art/paper/cover/welcome.webp'
import { useId, useState } from 'react'
import {
  BookOpenText,
  CalendarRange,
  ClipboardCheck,
  ChartNoAxesCombined,
  Images,
  LibraryBig,
  ListChecks,
  MessagesSquare,
  PencilRuler,
  Route,
  Settings2,
  Sparkles,
} from 'lucide-react'
import './studio.css'

const sections: Record<string, typeof ListChecks> = {
  Дневник: BookOpenText,
  Конструктор: PencilRuler,
  'Библиотека школы': LibraryBig,
  'Настройки ребёнка': Settings2,
  'Личные карточки': Images,
  Расписание: CalendarRange,
  Журнал: ListChecks,
  Аналитика: ChartNoAxesCombined,
  Сообщения: MessagesSquare,
  'Индивидуальный маршрут': Route,
  Практика: Sparkles,
  Упражнения: ClipboardCheck,
}
export function SectionGlyph({ name }: { name: string }) {
  const Icon = sections[name]
  return Icon ? <Icon size={18} aria-hidden /> : null
}

const hues = {
  orange: ['#ffdc8a', '#ff9738', '#da5819'],
  peach: ['#fff0aa', '#ffcb44', '#df882d'],
  red: ['#ffb282', '#f46143', '#c63538'],
  teal: ['#85ede5', '#1cb6ab', '#087974'],
  blue: ['#aee8ff', '#5aaee9', '#286ab4'],
  violet: ['#dac6ff', '#a98de3', '#764dad'],
  leaf: ['#e3f290', '#a9d765', '#599839'],
  tree: ['#b9e583', '#69bd77', '#319868'],
  forest: ['#70d6a8', '#2baf91', '#167a70'],
  ivory: ['#ffffff', '#fff6dd', '#edc899'],
  brown: ['#eab781', '#a8684e', '#623c46'],
  ink: ['#476077', '#274261', '#132a42'],
  pink: ['#ffcfcc', '#ff9299', '#dd4e70'],
}
function paints(key: string) {
  const paint = (shade: keyof typeof hues) => 'url(#' + key + shade + ')'
  const definitions = (
    <defs>
      {Object.entries(hues).map(([name, c]) => (
        <radialGradient key={name} id={key + name} cx="30%" cy="12%" r="92%">
          <stop stopColor={c[0]} />
          <stop offset=".52" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </radialGradient>
      ))}
    </defs>
  )
  return { definitions, paint }
}

export function WelcomeArt() {
  const [failed, fallback] = useState(false)
  return failed ? (
    <WelcomeFallback />
  ) : (
    <img src={welcome} className="welcome-art" alt="" onError={() => fallback(true)} />
  )
}
function WelcomeFallback() {
  const { definitions, paint: p } = paints(useId())
  const apple = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <path d="M-1-3q0-11 6-14" fill="none" stroke="#673f28" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M2-12Q7-22 17-18Q12-9 2-12" fill={p('tree')} />
      <path d="M0-9C-20-18-18 14-5 14Q0 12 6 14C19 12 19-18 0-9" fill={p('red')} />
      <ellipse cx="-7" cy="-3" rx="2" ry="4" fill="#fff6c7" opacity=".74" transform="rotate(33 -7 -3)" />
    </g>
  )
  function tree(x: number, y: number, r: number) {
    return (
      <g transform={`translate(${x} ${y}) scale(${r})`}>
        <ellipse rx="45" ry="8" fill="#277d5755" />
        <path d="M-9-3l5-123h11L9-3q-10 7-18 0" fill={p('brown')} />
        <path d="M0-42L-21-75M1-38L28-62" stroke="#a66646" strokeWidth="7" strokeLinecap="round" />
        <path
          d="M0-189C-34-189-58-122-58-88C-58-52-28-61 0-58S58-55 58-88C58-122 37-189 0-189"
          fill={p('tree')}
        />
        <ellipse cx="-23" cy="-146" rx="9" ry="20" transform="rotate(26 -23 -146)" fill="#f6ffbd66" />
        {apple(-24, -95, 0.84)}
        {apple(8, -151, 0.7)}
        {apple(31, -108, 0.78)}
      </g>
    )
  }
  function flower(x: number, y: number, r: number) {
    return (
      <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
        <ellipse rx="16" ry="5" cy="11" fill="#30783a42" />
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <ellipse key={d} transform={'rotate(' + d + ')'} cy="-9" rx="6.5" ry="9" fill={p('ivory')} />
        ))}
        <circle r="7" fill={p('peach')} />
      </g>
    )
  }
  return (
    <svg className="welcome-art" viewBox="0 0 760 400" aria-hidden>
      {definitions}
      <defs>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop stopColor="#98dee9" />
          <stop offset="1" stopColor="#ffeec3" />
        </linearGradient>
      </defs>
      <path
        d="M10 400Q84 368 130 203C169 66 237 78 322 63Q435 47 495 21Q620 -12 760 28V400Z"
        fill="url(#dawn)"
      />
      <circle cx="594" cy="72" r="48" fill="#fff7b944" />
      <circle cx="594" cy="72" r="36" fill={p('peach')} />
      <g fill={p('ivory')}>
        <path d="M133 91q-7-24 26-27q13-46 56-18q38-16 46 25q31 1 26 22z" />
        <path d="M619 101q-6-18 24-20q13-33 42-15q26-5 31 22q21 1 18 13z" />
      </g>
      <path d="M48 400Q163 163 288 165T478 146Q636 85 760 189V400Z" fill={p('tree')} />
      <path d="M30 400Q140 223 333 220Q571 138 760 210V400Z" fill={p('leaf')} />
      {tree(216, 248, 0.62)}
      <g transform="translate(513 119) rotate(4 53 57)">
        <rect x="68" y="29" width="62" height="62" rx="5" fill="#bf533e" />
        <path d="M44 8L102 6L139 42H77Z" fill={p('red')} />
        <path d="M0 42L42 4L83 43V92H0Z" fill={p('red')} />
        <path
          d="M-6 46L41 6L86 46"
          fill="none"
          stroke="#fff6da"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="21"
          y="49"
          height="43"
          width="40"
          rx="3"
          fill="#ba4232"
          stroke="#ffeac3"
          strokeWidth="5"
        />
        <path d="M23 51L59 90M23 90L59 51" stroke="#fff0cd" strokeWidth="5" />
        <circle cx="42" cy="31" r="10" fill="#fff1c9" />
        <circle cx="42" cy="31" r="6" fill="#416579" />
      </g>
      <path
        d="M553 212C559 235 662 218 616 257S433 307 530 400H760C680 340 605 340 661 284S585 226 565 213"
        fill={p('ivory')}
      />
      {tree(695, 262, 0.97)}
      {tree(755, 264, 0.61)}
      <g stroke="#ffe5ad" strokeWidth="8" strokeLinecap="round">
        <path d="M470 241L587 256M647 267L780 289" />
        {[481, 512, 543, 574, 661, 692, 723, 754].map((x) => (
          <path key={x} d={'M' + x + ' ' + (220 + (x - 481) * 0.155) + 'v40'} />
        ))}
      </g>
      <path d="M0 400Q83 289 245 266Q474 224 760 352V400Z" fill={p('leaf')} />
      {[114, 172, 531, 674, 734].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} ${[357, 330, 340, 382, 360][i]}) scale(${i % 2 ? 1 : 0.8})`}
        >
          <ellipse cx="22" cy="-14" rx="51" ry="36" fill={p('forest')} />
          <circle cy="-31" r="31" fill={p('tree')} />
          <circle cx="-20" r="29" fill={p('tree')} />
          <circle cx="42" r="20" fill={p('tree')} />
        </g>
      ))}
      <ellipse cx="368" cy="362" rx="256" ry="31" fill="#155e4933" />
      <ellipse cx="376" cy="359" rx="191" ry="18" fill="#1b543a44" />
      <g transform="translate(358 193)">
        <path d="M-79 144C-214 171-250 82-205 6C-203 96-88 51-55 103Z" fill={p('orange')} />
        <path
          d="M-216 95Q-235 55-205 6Q-202 55-153 62Q-170 71-189 65L-187 80L-200 74Z"
          fill={p('ivory')}
        />
        <path d="M-89 147Q-96 26 0 23Q90 28 88 150Z" fill={p('orange')} />
        <ellipse cx="0" cy="87" rx="54" ry="66" fill={p('ivory')} />
        <path d="M-39 43Q-38 94-103 104L-96 136Q-21 126-12 54Z" fill={p('teal')} />
        <path
          d="M-63 53Q-15 75 54 49"
          stroke="#087569"
          strokeWidth="33"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M-60 46Q0 70 59 44"
          stroke="#19bba8"
          strokeWidth="28"
          fill="none"
          strokeLinecap="round"
        />
        <g transform="rotate(-6) translate(0 -16)">
          {[-1, 1].map((i) => (
            <g transform={`scale(${i} 1)`} key={i}>
              <path d="M40-80Q69-142 102-134Q119-122 105-36Z" fill={p('orange')} />
              <path d="M57-77Q86-128 97-116Q107-100 92-50" fill={p('brown')} />
              <path d="M75-78Q88-102 95-97L95-57Z" fill="#ffad87" />
            </g>
          ))}
          <path
            d="M-119-4C-103-21-112-103-22-105L-32-115Q-16-116-1-106Q4-117 21-117L17-106C103-100 104-32 120-6Q129 20 104 39Q60 73 0 69Q-75 69-111 33Q-125 21-119-4"
            fill={p('orange')}
          />
          <path
            d="M-121-7Q-66-14-30 15Q0 35 30 15Q66-14 121-7Q130 18 107 38Q71 73 0 73Q-68 73-106 39Q-130 18-121-7Z"
            fill={p('ivory')}
          />
          {[-1, 1].map((i) => (
            <g key={i} transform={`scale(${i} 1)`}>
              <ellipse cx="80" cy="16" rx="17" ry="9" fill={p('pink')} opacity=".65" />
              <ellipse cx="47" cy="-18" rx="20" ry="24" fill="#95411a" opacity=".2" />
              <ellipse cx="47" cy="-16" rx="17.8" ry="22" fill={p('ink')} />
              <circle cx={47 - i * 5} cy="-24" r="6.2" fill="white" />
              <circle cx="52" cy="-8" r="2.8" fill="#b4e1ea" />
              <path
                d="M33-54Q47-65 59-54"
                stroke="#8f3d1d"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          ))}
          <path d="M-19 26Q0 37 20 25Q16 51-1 49Q-16 46-19 26" fill="#582833" />
          <path d="M-13 42Q0 33 15 40Q3 56-13 42" fill="#f28578" />
          <ellipse rx="28" ry="17" cy="16" fill="#fff5e7" />
          <path d="M-15 10C-18-2 18-2 15 10Q13 20 0 21Q-13 19-15 10" fill={p('ink')} />
          <ellipse cx="-4" cy="6" rx="6" ry="2.5" fill="#fff" opacity=".64" />
        </g>
        <g transform="rotate(3 0 142)">
          <path
            d="M-131 111Q-40 108 0 129Q42 100 132 106L164 165Q54 159 0 179Q-58 162-157 174Z"
            fill="#086766"
            stroke="#085d60"
            strokeLinejoin="round"
            strokeWidth="13"
          />
          <path
            d="M-119 95Q-54 77 0 118Q61 76 125 92L155 160Q60 150 0 175Q-70 153-147 167Z"
            fill={p('ivory')}
          />
          <path d="M-120 93Q-57 75 0 118L0 164Q-67 139-144 156Z" fill="#fff9de" />
          <path d="M0 118Q57 77 125 92L150 149Q68 133 0 164Z" fill="#fff3cb" />
          <path
            d="M40 112Q70 98 105 105M44 123Q76 112 118 117M48 134Q80 126 109 129"
            stroke="#d1a979"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M-96 111L-81 133L-57 105L-39 136Q-73 138-115 132Z" fill={p('tree')} />
          <circle cx="-77" cy="107" r="8" fill="#ffbb55" />
          <path d="M78 149L93 148L108 193L97 188L88 196Z" fill={p('red')} />
        </g>
        {[-1, 1].map((i) => (
          <g key={i} transform={`scale(${i} 1) translate(105 86) rotate(-12)`}>
            <ellipse rx="35" ry="28" fill={p('orange')} />
            <path d="M-4 26L-4 16M11 22L11 14" stroke="#c8642d" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {apple(558, 326, 2.7)}
      {[
        [88, 365, 1],
        [157, 343, 1.4],
        [191, 371, 0.8],
        [610, 365, 1.2],
        [673, 320, 1],
        [715, 356, 0.65],
        [39, 389, 0.54],
        [480, 389, 0.69],
      ].map(([x, y, r]) => flower(x, y, r))}
    </svg>
  )
}

export function DeskArt({ role }: { role: string }) {
  const id =
    (
      {
        teacher: 'custom',
        parent: 'house',
        expert: 'counting',
        tutor: 'routine',
        speech: 'letters',
        psychologist: 'emotions',
        admin: 'school',
        director: 'school',
      } as Record<string, string>
    )[role] ?? 'custom'
  return (
    <div className="desk-art" data-role={role}>
      <LessonMini id={id} />
    </div>
  )
}

export function LessonMini({ id, large = false }: { id: string; large?: boolean }) {
  const { definitions, paint: p } = paints(useId())
  const item = library.find((l) => l.id === id)
  if (item?.draft)
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 96 96"
        className={large ? 'lesson-art studio-mini' : 'studio-mini'}
      >
        <ellipse cx="48" cy="85" rx="32" ry="6" fill="#10264322" />
        <image x="2" y="1" width="92" height="92" href={toyPic(item.object)} />
      </svg>
    )
  const leaf = <path d="M48 34Q37 11 72 7Q71 30 48 34" fill={p('tree')} />
  const tree = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <rect x="-5" y="-34" width="10" height="34" fill={p('brown')} rx="4" />
      <path d="M0-71C-12-71-25-40-25-25Q-24-16 0-17Q24-16 25-25C25-40 12-71 0-71" fill={p('tree')} />
    </g>
  )
  const smile = (
    <g>
      <circle cx="36" cy="46" r="4" fill="#243753" />
      <circle cx="61" cy="46" r="4" fill="#243753" />
      <path
        d="M35 58Q48 74 62 58"
        stroke="#572f33"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
  function object() {
    switch (id) {
      case 'harvest':
        return (
          <>
            <path
              d="M46 38Q44 15 32 11"
              fill="none"
              stroke="#7a4430"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {leaf}
            <path d="M46 30C6 8 2 74 33 85Q47 81 60 85C92 78 89 8 46 30" fill={p('red')} />
            <ellipse
              transform="rotate(31 26 43)"
              cx="26"
              cy="43"
              rx="5"
              ry="9"
              fill="#fff9cd"
              opacity=".75"
            />
          </>
        )
      case 'shapes':
        return (
          <g transform="rotate(32 48 48)">
            <path d="M40 67Q48 103 57 67" fill={p('orange')} />
            <path d="M33 42Q9 56 19 81L42 65H54L78 81Q90 60 61 42" fill={p('red')} />
            <path d="M29 69Q19 25 48 5Q77 27 66 69Z" fill={p('ivory')} />
            <path d="M31 25Q36 12 48 4Q61 14 65 25" fill={p('red')} />
            <circle cx="48" cy="43" r="13" fill={p('ink')} />
            <circle cx="48" cy="43" r="9" fill={p('blue')} />
          </g>
        )
      case 'habitats':
        return (
          <>
            {tree(67, 76, 0.76)}
            {tree(32, 86, 1.04)}
            <path
              d="M41 35L50 28L59 35L68 28"
              stroke="#40697a"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        )
      case 'letters':
        return (
          <g transform="rotate(-9 48 48)">
            <rect x="14" y="17" width="68" height="70" rx="14" fill="#9f452c" />
            <rect x="14" y="10" width="68" height="70" rx="14" fill={p('red')} />
            <path
              d="M30 65L47 23L65 65M36 51H59"
              stroke="#fff5d9"
              strokeWidth="9"
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )
      case 'counting':
        return (
          <>
            <rect x="42" y="8" width="12" height="70" rx="6" fill={p('brown')} />
            {(['teal', 'orange', 'red'] as const).map((c, i) => (
              <rect
                key={c}
                x={10 + i * 8}
                y={63 - i * 20}
                width={76 - i * 16}
                height="22"
                rx="11"
                fill={p(c)}
              />
            ))}
            <circle cx="48" cy="16" r="10" fill={p('peach')} />
          </>
        )
      case 'emotions':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill={p('peach')} />
            <ellipse cx="23" cy="54" rx="8" ry="5" fill="#fa9676" />
            <ellipse cx="72" cy="54" rx="8" ry="5" fill="#fa9676" />
            {smile}
          </>
        )
      case 'routine':
        return (
          <>
            <rect
              x="35"
              y="6"
              width="26"
              height="22"
              rx="9"
              stroke="#9a5844"
              strokeWidth="7"
              fill="none"
            />
            <rect x="13" y="15" width="70" height="72" rx="23" fill={p('teal')} />
            <rect x="22" y="45" width="52" height="35" rx="12" fill={p('peach')} />
            <path d="M27 54H68" stroke="#b46939" strokeWidth="4" />
            <circle cx="48" cy="31" r="8" fill={p('ivory')} />
          </>
        )
      case 'compare':
        return (
          <>
            {[0, 1].map((i) => (
              <g
                key={i}
                transform={i ? 'translate(17 60) scale(.62) rotate(-28)' : 'translate(60 49) rotate(13)'}
              >
                <ellipse rx="23" ry="18" fill={p('brown')} />
                {[-1, 0, 1].map((s) => (
                  <ellipse key={s} cx={s * 17} cy={s ? -20 : -29} rx="8" ry="11" fill={p('brown')} />
                ))}
              </g>
            ))}
          </>
        )
      case 'market':
        return (
          <>
            <path d="M24 42Q47-23 73 42" fill="none" stroke="#874b32" strokeWidth="7" />
            <path d="M11 34H86L75 80Q46 87 22 80Z" fill={p('orange')} />
            <rect x="6" y="31" width="84" height="14" rx="6" fill={p('peach')} />
            <path
              d="M29 52L34 73M48 52V73M67 52L62 73"
              stroke="#ad572f"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </>
        )
      case 'palette':
        return (
          <>
            <path d="M88 53C91-9 8 0 8 47C8 83 49 100 54 70C58 48 86 83 88 53" fill={p('ivory')} />
            {(['red', 'peach', 'tree', 'blue', 'violet'] as const).map((c, i) => (
              <circle
                key={c}
                cx={[31, 22, 33, 55, 73][i]}
                cy={[69, 47, 27, 22, 39][i]}
                r="9"
                fill={p(c)}
              />
            ))}
          </>
        )
      case 'reef':
        return (
          <>
            <path d="M67 47L91 25V72Z" fill={p('teal')} />
            <path d="M34 37Q42-2 60 33" fill={p('red')} />
            <ellipse cx="41" cy="49" rx="35" ry="26" fill={p('orange')} />
            <path d="M42 23Q60 47 43 75" fill="none" stroke="#fff5d7" strokeWidth="11" />
            <circle cx="24" cy="45" r="6" fill={p('ink')} />
          </>
        )
      case 'seasons':
        return (
          <>
            <circle cx="59" cy="34" r="28" fill={p('peach')} />
            <path d="M20 78Q-4 56 21 47Q39 9 62 46Q97 60 75 78Z" fill={p('blue')} />
          </>
        )
      case 'travel':
        return (
          <>
            <rect x="6" y="20" width="83" height="54" rx="14" fill={p('peach')} />
            {[15, 39, 63].map((x) => (
              <rect key={x} x={x} y="29" width="18" height="21" rx="5" fill={p('blue')} />
            ))}
            {[26, 69].map((x) => (
              <circle key={x} cx={x} cy="74" r="12" fill={p('ink')} />
            ))}
          </>
        )
      case 'school':
      case 'house':
        return (
          <>
            <rect x="17" y="33" width="62" height="49" rx="6" fill={p('peach')} />
            <path d="M9 39L48 6L87 39V45H9Z" fill={p('red')} />
            <rect x="36" y="54" width="24" height="29" rx="5" fill={p('teal')} />
            <circle cx="48" cy="29" r="7" fill={p('ivory')} />
          </>
        )
      default:
        return (
          <g transform="rotate(-8 48 48)">
            <rect x="16" y="9" width="60" height="80" rx="9" fill="#116364" />
            <rect x="20" y="14" width="55" height="70" rx="8" fill={p('ivory')} />
            <rect x="14" y="6" width="63" height="72" rx="8" fill={p('teal')} />
            <rect x="27" y="20" width="38" height="18" rx="4" fill={p('ivory')} />
            <path d="M32 29H58" stroke="#c49b6b" strokeWidth="3" />
            <path d="M66 65L52 82L55 61L73 24L83 29Z" fill={p('peach')} />
          </g>
        )
    }
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      className={large ? 'lesson-art studio-mini' : 'studio-mini'}
    >
      {definitions}
      <ellipse cx="48" cy="86" rx="33" ry="6" fill="#192c561d" />
      {object()}
    </svg>
  )
}
