import { heroes, worlds } from '../../content/lessons/library.ts'
export { worlds }
// Preserve the first two wire values from existing teacher scripts.
const { luchik, tosha, ...others } = heroes
export const actors = {
  fox: 'Лисёнок ' + luchik,
  tractor: 'Трактор ' + tosha,
  ...others,
  none: 'Без героя',
} as const
export type Actor = keyof typeof actors
export const actorId = (id?: Actor) =>
  id === 'fox' ? 'luchik' : id === 'tractor' ? 'tosha' : (id ?? 'none')
export const actions = {
  still: 'Стоит',
  wave: 'Приветствует',
  jump: 'Прыгает',
  idle: 'Ожидает',
  talk: 'Объясняет',
  point_right: 'Показывает',
  give_hint: 'Подсказывает',
  think: 'Размышляет',
  happy: 'Радуется',
  goodbye: 'Прощается',
}
export const toys = {
  apple: 'Яблоко',
  asking: 'Вопрос',
  ball: 'Мяч',
  bear: 'Мишка',
  bird: 'Птица',
  boots: 'Сапоги',
  bridge: 'Мост',
  bun: 'Булочка',
  bus: 'Автобус',
  cap: 'Шапка',
  car: 'Машина',
  carrot: 'Морковь',
  catfish: 'Сом',
  cheese: 'Сыр',
  circle: 'Круг',
  coat: 'Куртка',
  de: 'Буква Д',
  dino: 'Динозавр',
  drink: 'Напиток',
  duck: 'Утёнок',
  em: 'Буква М',
  es: 'Буква С',
  fish: 'Рыбка',
  five: 'Цифра 5',
  four: 'Цифра 4',
  friend: 'Друг',
  glad: 'Радость',
  help: 'Помощь',
  hollow: 'Дупло',
  honey: 'Мёд',
  house: 'Дом',
  juice: 'Сок',
  nearby: 'Рядом',
  nest: 'Гнездо',
  one: 'Цифра 1',
  pack: 'Рюкзак',
  pear: 'Груша',
  plane: 'Самолёт',
  pond: 'Пруд',
  poppy: 'Мак',
  price1: 'Цена 1',
  price2: 'Цена 2',
  price3: 'Цена 3',
  price4: 'Цена 4',
  price5: 'Цена 5',
  quiet: 'Тишина',
  rabbit0: 'Зайчик',
  rabbit1: 'Зайчик в куртке',
  rabbit2: 'Зайчик в носках',
  rabbit3: 'Зайчик в сапогах',
  rabbit4: 'Зайчик на прогулке',
  rest: 'Отдых',
  rocket0: 'Ракета · начало',
  rocket1: 'Ракета · первый шаг',
  rocket2: 'Ракета · второй шаг',
  rocket3: 'Ракета',
  sad: 'Грусть',
  sandals: 'Сандалии',
  scarf: 'Шарф',
  ship: 'Кораблик',
  shoes: 'Туфли',
  smoke: 'Дым',
  socks: 'Носки',
  square: 'Квадрат',
  squirrel: 'Белка',
  surprised: 'Удивление',
  three: 'Цифра 3',
  train: 'Поезд',
  triangle: 'Треугольник',
  two: 'Цифра 2',
}
export type Toy = keyof typeof toys
export type Placement = { toy: Toy; x: number; y: number; size: number }
export function position(toy: Toy, x = 71, y = 50, size = 90): Placement {
  const clamp = (n: number, margin: number) => Math.round(Math.min(100 - margin, Math.max(margin, n)))
  const bounded = Math.round(Math.max(40, Math.min(120, size)))
  return {
    toy,
    x: clamp(x, Math.ceil(bounded * 0.15)),
    y: clamp(y, Math.ceil(bounded * 0.26) + 2),
    size: bounded,
  }
}
export function validObject(v: unknown): v is Placement {
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length !== 4) return false
  const { toy, x, y, size } = v as Placement
  if (typeof toy !== 'string' || !Object.hasOwn(toys, toy) || ![x, y, size].every(Number.isInteger))
    return false
  const p = position(toy, x, y, size)
  return x === p.x && y === p.y && size === p.size
}
