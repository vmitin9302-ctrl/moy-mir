export type LibraryItem = {
  id: string
  title: string
  world: string
  topic: string
  description: string
  icon: string
}
export const library: LibraryItem[] = [
  {
    id: 'harvest',
    title: 'Поможем Тоше собрать урожай',
    world: 'Весёлая ферма',
    topic: 'Цвет, счёт и сортировка',
    description: 'Попросите детей помочь Тоше выбрать яблоки, разделить урожай и найти пары.',
    icon: '🍎',
  },
  {
    id: 'shapes',
    title: 'Полетим к звёздам',
    world: 'Космическое путешествие',
    topic: 'Фигуры и закономерности',
    description:
      'Соберите ракету Звёздочку из знакомых фигур. Продолжите узор на панели управления и отправьте ракету в полёт.',
    icon: '🚀',
  },
  {
    id: 'habitats',
    title: 'Кто где живёт?',
    world: 'Волшебный лес',
    topic: 'Животные и их дома',
    description:
      'Помогите рыбке, птенцу и белочке найти свои дома. Обсудите, как устроены пруд, гнездо и дупло.',
    icon: '🌳',
  },
]
