export const guideNames = {
  luchik: 'Лучик',
  tosha: 'Тоша',
  sonya: 'Соня',
  plyusha: 'Плюша',
  pryg: 'Прыг',
  bip: 'Бип',
  murchik: 'Мурчик',
  shurshik: 'Шуршик',
  iskorka: 'Искорка',
  ponya: 'Поня',
} as const
export type GuideId = keyof typeof guideNames
export const guideIds = Object.keys(guideNames) as GuideId[]
export const gestureNames = {
  idle: 'Ожидание',
  wave: 'Приветствие',
  talk: 'Объяснение',
  point_right: 'Показать вправо',
  give_hint: 'Подсказка',
  think: 'Размышление',
  happy: 'Одобрение',
  goodbye: 'Прощание',
} as const
export type GuideGesture = keyof typeof gestureNames
const images = import.meta.glob<string>('../../art/characters/*/quiet.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export const guidePics = Object.fromEntries(
  guideIds.map((id) => [id, images['../../art/characters/' + id + '/quiet.webp']]),
) as Record<GuideId, string>
