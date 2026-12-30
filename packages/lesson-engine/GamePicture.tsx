import {
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  Heart,
  Flower,
  Flower2,
  Star,
} from 'lucide-react'
import { label, phrases } from '../../content/lessons/shortGames'
import { toyPic } from '../character-system/worlds'
import { AACPicture } from './AACPicture'

const icons = {
  star: Star,
  heart: Heart,
  daisy: Flower,
  tulip: Flower2,
  Вверх: ArrowUp,
  Вправо: ArrowRight,
  Вниз: ArrowDown,
  Влево: ArrowLeft,
}
export default function Picture({ name, caption = false }: { name: string; caption?: boolean }) {
  const card = phrases.get(name)
  const Icon = icons[name as keyof typeof icons]
  const src = toyPic(name)
  const image = card ? (
    <AACPicture card={card} />
  ) : src ? (
    <img src={src} alt="" />
  ) : Icon ? (
    <Icon aria-hidden="true" data-icon={name} />
  ) : null
  return (
    <span className="sg-picture">
      {image ?? <b>{name}</b>}
      {image && (caption || card) && <span>{label(name)}</span>}
    </span>
  )
}
