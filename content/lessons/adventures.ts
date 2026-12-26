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
  em: 'Буква М',
  es: 'Буква С',
  de: 'Буква Д',
  one: 'Цифра 1',
  two: 'Цифра 2',
  three: 'Цифра 3',
  four: 'Цифра 4',
  five: 'Цифра 5',
}
export type Picture = keyof typeof symbols
export type Word = 'МАК' | 'СОМ' | 'ДОМ' | 'СОК' | 'ДЫМ' | 'МОСТ' | 'СЫР'
export type Toy = 'ball' | 'duck' | 'car'
export type Prompt = { word: Word } | { toy: Toy; amount: 1 | 2 | 3 | 4 | 5 }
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
  prompt?: Prompt[]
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
const letters: Challenge[] = [
  {
    title: 'Красный мак',
    text: 'Скажи «мак». Выбери первую букву.',
    hint: 'Протяни начало слова «м-м-мак». Найди букву М.',
    praise: 'М — первая буква в слове «мак»!',
    prompt: [{ word: 'МАК' }],
    options: ['es', 'em', 'de'],
    solution: ['em'],
  },
  {
    title: 'Кто плывёт?',
    text: 'Это сом. С какой буквы начинается слово «сом»?',
    hint: 'Протяни первый звук в слове «с-с-сом». Выбери С.',
    praise: 'Верно! В слове «сом» первая буква С.',
    prompt: [{ word: 'СОМ' }],
    options: ['es', 'de', 'em'],
    solution: ['es'],
  },
  {
    title: 'Дом с окошком',
    text: 'Скажи «дом». Найди первую букву.',
    hint: 'Повтори «д-д-дом». Найди букву Д.',
    praise: 'Точно! В слове «дом» первая буква Д.',
    prompt: [{ word: 'ДОМ' }],
    options: ['em', 'es', 'de'],
    solution: ['de'],
  },
  {
    title: 'Что в стакане?',
    text: 'Это сок. Выбери первую букву слова «сок».',
    hint: '«Сок» и «сом» начинаются одинаково. Найди С.',
    praise: 'Получилось! Сок и сом начинаются с буквы С.',
    prompt: [{ word: 'СОК' }],
    options: ['em', 'es', 'de'],
    solution: ['es'],
  },
  {
    title: 'Три картинки',
    text: 'Подбери первые буквы по очереди. Дым, мост, сыр.',
    hint: 'Дым начинается с Д, мост — с М, сыр — с С.',
    praise: 'Все три слова собраны!',
    prompt: [{ word: 'ДЫМ' }, { word: 'МОСТ' }, { word: 'СЫР' }],
    options: ['em', 'de', 'es'],
    solution: ['de', 'em', 'es'],
  },
]
const counting: Challenge[] = [
  {
    title: 'Сколько мячей?',
    text: 'Сосчитай мячи и выбери цифру.',
    hint: 'Нажимай на мячи. Один, два. Выбери цифру 2.',
    praise: 'Два мяча! У каждого есть пара.',
    prompt: [{ toy: 'ball', amount: 2 }],
    options: ['one', 'two', 'three'],
    solution: ['two'],
  },
  {
    title: 'Уточки на полке',
    text: 'Сколько здесь уточек?',
    hint: 'Нажимай на уточек по одной. Последнее число — три.',
    praise: 'Верно! На полке три уточки.',
    prompt: [{ toy: 'duck', amount: 3 }],
    options: ['three', 'two', 'four'],
    solution: ['three'],
  },
  {
    title: 'Ещё одна пара',
    text: 'Сколько мячей теперь на полке?',
    hint: 'Сначала два мяча и ещё два. Всего четыре.',
    praise: 'Две пары — это четыре мяча!',
    prompt: [{ toy: 'ball', amount: 4 }],
    options: ['two', 'five', 'four'],
    solution: ['four'],
  },
  {
    title: 'Уточки собрались',
    text: 'Сосчитай всех уточек слева направо.',
    hint: 'Один, два, три, четыре, пять. Выбери цифру 5.',
    praise: 'Пять уточек! Все на месте.',
    prompt: [{ toy: 'duck', amount: 5 }],
    options: ['five', 'four', 'three'],
    solution: ['five'],
  },
  {
    title: 'Три полки',
    text: 'На каждой полке сосчитай игрушки и выбери цифру.',
    hint: 'Одна машинка, две уточки, три машинки.',
    praise: 'Готово! Все игрушки посчитаны.',
    prompt: [
      { toy: 'car', amount: 1 },
      { toy: 'duck', amount: 2 },
      { toy: 'car', amount: 3 },
    ],
    options: ['three', 'one', 'two'],
    solution: ['one', 'two', 'three'],
  },
]
export const adventures = {
  shapes: { version: 1, scenes: shapes, homeCount: 4 },
  habitats: { version: 1, scenes: habitats, homeCount: 3 },
  letters: { version: 1, scenes: letters, homeCount: 4 },
  counting: { version: 1, scenes: counting, homeCount: 4 },
}
