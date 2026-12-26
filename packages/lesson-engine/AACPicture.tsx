import {
  Activity,
  Angry,
  Apple,
  Armchair,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Award,
  Baby,
  Backpack,
  Balloon,
  Banana,
  Bath,
  Bed,
  BedDouble,
  BedSingle,
  Bell,
  Bike,
  Blocks,
  BookHeart,
  BookImage,
  BookOpen,
  BookOpenText,
  Brain,
  BrickWall,
  BrushCleaning,
  Bubbles,
  BusFront,
  Calculator,
  CalendarDays,
  Car,
  CarFront,
  Carrot,
  Cherry,
  CircleAlert,
  CircleHelp,
  CircleMinus,
  Citrus,
  Clapperboard,
  ClockAlert,
  CloudMoon,
  CloudSnow,
  Coffee,
  Construction,
  Cookie,
  CookingPot,
  CupSoda,
  Dices,
  DoorClosed,
  DoorOpen,
  Droplet,
  Droplets,
  Ear,
  EarOff,
  Egg,
  Eraser,
  Eye,
  Fan,
  Fish,
  Flower2,
  Footprints,
  Frown,
  Gamepad2,
  GlassWater,
  Glasses,
  Hand,
  HandHeart,
  HandHelping,
  HandMetal,
  HandPlatter,
  Handshake,
  Headphones,
  Heart,
  HeartHandshake,
  HeartPulse,
  Hourglass,
  House,
  HouseHeart,
  Images,
  KeyRound,
  LampDesk,
  Laugh,
  Leaf,
  LibraryBig,
  Lightbulb,
  LightbulbOff,
  ListStart,
  LockKeyhole,
  LogOut,
  MapPin,
  MapPinOff,
  Meh,
  MessageCircleOff,
  MessageCircleQuestion,
  MessagesSquare,
  MicVocal,
  Milk,
  MilkOff,
  MonitorOff,
  Moon,
  Music,
  NotebookPen,
  OctagonX,
  PackageOpen,
  Palette,
  PanelsTopLeft,
  Pause,
  PawPrint,
  PenLine,
  Pencil,
  PersonStanding,
  PhoneCall,
  Plane,
  Play,
  Plus,
  Presentation,
  Puzzle,
  Repeat2,
  Ruler,
  Salad,
  Sandwich,
  School,
  Scissors,
  ScrollText,
  Search,
  Shapes,
  ShieldAlert,
  Ship,
  Shirt,
  Shuffle,
  SkipForward,
  Smile,
  Snowflake,
  Sofa,
  Soup,
  Stethoscope,
  Sun,
  SunDim,
  Thermometer,
  ThermometerSun,
  ThumbsDown,
  Ticket,
  Toilet,
  TrainFront,
  TrainFrontTunnel,
  TramFront,
  TreePine,
  Trees,
  Turtle,
  Umbrella,
  Undo2,
  UserRound,
  UserRoundPlus,
  Users,
  UsersRound,
  Utensils,
  UtensilsCrossed,
  Volleyball,
  Volume1,
  VolumeOff,
  VolumeX,
  Waves,
  Wheat,
  Wind,
  X,
} from 'lucide-react'
import type { Picture } from '../contracts/communication'
const icons = {
  Activity,
  Angry,
  Apple,
  Armchair,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Award,
  Baby,
  Backpack,
  Balloon,
  Banana,
  Bath,
  Bed,
  BedDouble,
  BedSingle,
  Bell,
  Bike,
  Blocks,
  BookHeart,
  BookImage,
  BookOpen,
  BookOpenText,
  Brain,
  BrickWall,
  BrushCleaning,
  Bubbles,
  BusFront,
  Calculator,
  CalendarDays,
  Car,
  CarFront,
  Carrot,
  Cherry,
  CircleAlert,
  CircleHelp,
  CircleMinus,
  Citrus,
  Clapperboard,
  ClockAlert,
  CloudMoon,
  CloudSnow,
  Coffee,
  Construction,
  Cookie,
  CookingPot,
  CupSoda,
  Dices,
  DoorClosed,
  DoorOpen,
  Droplet,
  Droplets,
  Ear,
  EarOff,
  Egg,
  Eraser,
  Eye,
  Fan,
  Fish,
  Flower2,
  Footprints,
  Frown,
  Gamepad2,
  GlassWater,
  Glasses,
  Hand,
  HandHeart,
  HandHelping,
  HandMetal,
  HandPlatter,
  Handshake,
  Headphones,
  Heart,
  HeartHandshake,
  HeartPulse,
  Hourglass,
  House,
  HouseHeart,
  Images,
  KeyRound,
  LampDesk,
  Laugh,
  Leaf,
  LibraryBig,
  Lightbulb,
  LightbulbOff,
  ListStart,
  LockKeyhole,
  LogOut,
  MapPin,
  MapPinOff,
  Meh,
  MessageCircleOff,
  MessageCircleQuestion,
  MessagesSquare,
  MicVocal,
  Milk,
  MilkOff,
  MonitorOff,
  Moon,
  Music,
  NotebookPen,
  OctagonX,
  PackageOpen,
  Palette,
  PanelsTopLeft,
  Pause,
  PawPrint,
  PenLine,
  Pencil,
  PersonStanding,
  PhoneCall,
  Plane,
  Play,
  Plus,
  Presentation,
  Puzzle,
  Repeat2,
  Ruler,
  Salad,
  Sandwich,
  School,
  Scissors,
  ScrollText,
  Search,
  Shapes,
  ShieldAlert,
  Ship,
  Shirt,
  Shuffle,
  SkipForward,
  Smile,
  Snowflake,
  Sofa,
  Soup,
  Stethoscope,
  Sun,
  SunDim,
  Thermometer,
  ThermometerSun,
  ThumbsDown,
  Ticket,
  Toilet,
  TrainFront,
  TrainFrontTunnel,
  TramFront,
  TreePine,
  Trees,
  Turtle,
  Umbrella,
  Undo2,
  UserRound,
  UserRoundPlus,
  Users,
  UsersRound,
  Utensils,
  UtensilsCrossed,
  Volleyball,
  Volume1,
  VolumeOff,
  VolumeX,
  Waves,
  Wheat,
  Wind,
  X,
}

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
function custom(id: string) {
  const [topic, key] = id.split('-')
  const n = Number(key)
  if (topic === 'clothes' && n <= clothes.length) return clothes[n - 1]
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
        <path
          fill="#f4ffff"
          d={mug ? 'M6 14H34V34Q34 41 27 41H13Q6 41 6 34Z' : 'M9 11H39L35 41H13Z'}
        />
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
export function AACPicture({ card }: { card: Picture }) {
  const illustration = custom(card.id)
  const Icon = icons[card.symbol]
  return (
    <span className="aac-picture" aria-hidden="true" data-group={card.id.split('-')[0]}>
      {illustration ? (
        <svg
          viewBox="0 0 48 48"
          fill={colors[Number(card.id.split('-')[1]) % 4]}
          stroke={ink}
          strokeWidth={2.35}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {illustration}
        </svg>
      ) : (
        <Icon strokeWidth={1.85} />
      )}
    </span>
  )
}
