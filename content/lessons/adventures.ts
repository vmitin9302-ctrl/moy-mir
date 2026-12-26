export const symbols = {
  circle: 'Круг',
  square: 'Квадрат',
  triangle: 'Треугольник',
  pond: 'Пруд',
  nest: 'Гнездо',
  hollow: 'Дупло',
  fish: 'Рыбка',
  bird: 'Птенец',
  squirrel: 'Белочка',
}
export type Picture = keyof typeof symbols
export type Challenge = {
  title: string
  text: string
  hint: string
  praise: string
  options: Picture[]
  solution: Picture[]
  pattern?: Picture[]
  animals?: Picture[]
  part?: Picture
}

const shapes: Challenge[] = [
  {
    title: 'Сделаем окошко',
    text: 'Найди круг для ракеты Звёздочки.',
    hint: 'У круга нет углов. Он похож на колесо.',
    praise: 'Круглое окошко на месте!',
    part: 'circle',
    options: ['square', 'circle', 'triangle'],
    solution: ['circle'],
  },
  {
    title: 'Соберём кабину',
    text: 'Найди квадрат.',
    hint: 'У квадрата четыре равные стороны.',
    praise: 'Есть квадратная кабина!',
    part: 'square',
    options: ['triangle', 'circle', 'square'],
    solution: ['square'],
  },
  {
    title: 'Добавим нос ракеты',
    text: 'Выбери треугольник.',
    hint: 'У треугольника три угла.',
    praise: 'Ракета собрана!',
    part: 'triangle',
    options: ['triangle', 'square', 'circle'],
    solution: ['triangle'],
  },
  {
    title: 'Включим огоньки',
    text: 'Продолжи узор слева направо.',
    hint: 'Повторяй пару «круг, квадрат».',
    praise: 'Все огоньки горят!',
    pattern: ['circle', 'square', 'circle', 'square'],
    options: ['square', 'triangle', 'circle'],
    solution: ['circle', 'square'],
  },
  {
    title: 'Запустим двигатель',
    text: 'Добавь ещё две фигуры по порядку.',
    hint: 'Повторяй пару «треугольник, круг».',
    praise: 'Пуск! Хорошего полёта, Звёздочка!',
    pattern: ['triangle', 'circle', 'triangle', 'circle'],
    options: ['square', 'circle', 'triangle'],
    solution: ['triangle', 'circle'],
  },
]
const habitats: Challenge[] = [
  {
    title: 'Где живёт рыбка?',
    text: 'Покажи, где рыбка сможет плавать.',
    hint: 'Рыбке нужна вода.',
    praise: 'Рыбка плывёт в пруду!',
    animals: ['fish'],
    options: ['hollow', 'pond', 'nest'],
    solution: ['pond'],
  },
  {
    title: 'Куда вернётся птенец?',
    text: 'Найди дом из веточек.',
    hint: 'Птицы вьют гнёзда из травы и веточек.',
    praise: 'Птенцу уютно в гнезде!',
    animals: ['bird'],
    options: ['nest', 'hollow', 'pond'],
    solution: ['nest'],
  },
  {
    title: 'Где спрячется белочка?',
    text: 'Найди укрытие внутри дерева.',
    hint: 'Дупло — это углубление в стволе.',
    praise: 'Белочка спряталась в дупле!',
    animals: ['squirrel'],
    options: ['pond', 'nest', 'hollow'],
    solution: ['hollow'],
  },
  {
    title: 'Проводим всех домой',
    text: 'Выбирай дом для каждого по очереди.',
    hint: 'Рыбке — пруд, белочке — дупло, птенцу — гнездо.',
    praise: 'Все дома. Спасибо за помощь!',
    animals: ['fish', 'squirrel', 'bird'],
    options: ['nest', 'pond', 'hollow'],
    solution: ['pond', 'hollow', 'nest'],
  },
]
export const adventures = {
  shapes: { version: 1, scenes: shapes, homeCount: 4 },
  habitats: { version: 1, scenes: habitats, homeCount: 3 },
}
