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
  glad: 'Радость',
  sad: 'Грусть',
  surprised: 'Удивление',
  nearby: 'Побыть рядом',
  rest: 'Отдохнуть',
  friend: 'Позвать друга',
  quiet: 'Потише',
  drink: 'Дай воды',
  help: 'Помоги',
  coat: 'Дождевик',
  cap: 'Кепка',
  scarf: 'Шарф',
  socks: 'Носки',
  boots: 'Сапоги',
  pack: 'Рюкзак',
  shoes: 'Тапочки',
  sandals: 'Сандалии',
  left: 'Слева',
  right: 'Справа',
  sameSize: 'Одинаковые',
  sameCount: 'Поровну',
  bus: 'Автобус',
  train: 'Поезд',
  ship: 'Корабль',
  plane: 'Самолёт',
  winter: 'Зима',
  spring: 'Весна',
  summer: 'Лето',
  autumn: 'Осень',
  price2: '2 монеты',
  price3: '3 монеты',
  price4: '4 монеты',
  price5: '5 монет',
  orange: 'Оранжевый',
  green: 'Зелёный',
  violet: 'Фиолетовый',
  pink: 'Розовый',
  above: 'Над',
  below: 'Под',
  inside: 'Внутри',
  between: 'Между',
}
export type Picture = keyof typeof symbols
export type Word = 'МАК' | 'СОМ' | 'ДОМ' | 'СОК' | 'ДЫМ' | 'МОСТ' | 'СЫР'
export type Toy = 'ball' | 'duck' | 'car'
export type StoryImage =
  | 'glad'
  | 'sad'
  | 'surprised'
  | 'quiet'
  | 'drink'
  | 'help'
  | 'rain'
  | 'socks'
  | 'boots'
  | 'pack'
export type StoryCard = { image: StoryImage; cue: string }
export type TracksCard = {
  cue: string
  compare: 'size' | 'count'
  seek: 'more' | 'less'
  left: number
  right: number
}
export type RoadCard = { cue: string; road: 'street' | 'sea' | 'sky' | 'rails' }
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type SeasonCard = { cue: string; season: Season; next?: boolean }
export const goods = {
  apple: { name: 'Яблоко', price: 1 },
  pear: { name: 'Груша', price: 1 },
  bun: { name: 'Булочка', price: 2 },
  carrot: { name: 'Морковь', price: 2 },
  honey: { name: 'Мёд', price: 3 },
} as const
export type Product = keyof typeof goods
export type PurchaseCard = { cue: string; buy: [Product, Product] }
export const paintNames = { red: 'Красная', blue: 'Синяя', yellow: 'Жёлтая', white: 'Белая' }
export type Paint = keyof typeof paintNames
export const mixtures = {
  orange: ['red', 'yellow'],
  green: ['yellow', 'blue'],
  violet: ['blue', 'red'],
  pink: ['white', 'red'],
} as const satisfies Record<string, readonly [Paint, Paint]>
export type Blend = keyof typeof mixtures
export type PaletteCard = { cue: string; blend: Blend }
export type ReefCard = { cue: string; position: 'above' | 'below' | 'inside' | 'between' }
export type Prompt =
  | { word: Word }
  | { toy: Toy; amount: 1 | 2 | 3 | 4 | 5 }
  | StoryCard
  | TracksCard
  | RoadCard
  | SeasonCard
  | PurchaseCard
  | PaletteCard
  | ReefCard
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
  openChoice?: boolean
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
    hint: 'У квадрата четыре равные стороны и четыре прямых угла.',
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
    text: 'Узор сменился. Повтори последнюю пару по порядку.',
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
    hint: 'Этот птенец ждёт в гнезде из веточек.',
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
    text: 'Это мак. Какой буквой запишем первый звук?',
    hint: 'У слов «мак» и «мама» одинаковое начало. Найди букву М.',
    praise: 'В начале слова «мак» пишем букву М.',
    prompt: [{ word: 'МАК' }],
    options: ['es', 'em', 'de'],
    solution: ['em'],
  },
  {
    title: 'Кто плывёт?',
    text: 'Это сом. С какой буквы начинается слово «сом»?',
    hint: 'Послушай начало слов «сом» и «сок». Выбери букву С.',
    praise: 'Верно! В слове «сом» первая буква С.',
    prompt: [{ word: 'СОМ' }],
    options: ['es', 'de', 'em'],
    solution: ['es'],
  },
  {
    title: 'Дом с окошком',
    text: 'Это дом. Найди первую букву слова «дом».',
    hint: 'Сравни начало слов «дом» и «дым». Найди букву Д.',
    praise: 'Точно! В слове «дом» первая буква Д.',
    prompt: [{ word: 'ДОМ' }],
    options: ['em', 'es', 'de'],
    solution: ['de'],
  },
  {
    title: 'Что в стакане?',
    text: 'Это сок. Выбери первую букву слова «сок».',
    hint: '«Сок» и «сом» начинаются одинаково. Найди букву С.',
    praise: 'Получилось! Сок и сом начинаются с буквы С.',
    prompt: [{ word: 'СОК' }],
    options: ['em', 'es', 'de'],
    solution: ['es'],
  },
  {
    title: 'Три картинки',
    text: 'Подбери первые буквы по очереди. Дым, мост, сыр.',
    hint: 'Слово «дым» — буква Д, «мост» — буква М, «сыр» — буква С.',
    praise: 'Нашлись первые буквы всех трёх слов!',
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
    praise: 'Два мяча составили одну пару!',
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
function story(
  title: string,
  text: string,
  hint: string,
  praise: string,
  image: StoryImage,
  options: Picture[],
  answer: Picture | null,
): Challenge {
  return {
    title,
    text,
    hint,
    praise,
    prompt: [{ image, cue: text }],
    options,
    solution: answer ? [answer] : [],
    openChoice: answer === null,
  }
}
const emotions: Challenge[] = [
  story(
    'У Бипа праздник',
    '«Я рад встрече!» Какое чувство назвал Бип?',
    'Бип сказал, что он рад. Выбери радость.',
    'Да, Бип радуется встрече!',
    'glad',
    ['sad', 'glad', 'surprised'],
    'glad',
  ),
  story(
    'Потерялась игрушка',
    '«Мне грустно». Покажи, что чувствует Бип.',
    'Бип сам назвал своё чувство. Найди грусть.',
    'Грусть. Хорошо, что Бип рассказал об этом.',
    'sad',
    ['surprised', 'glad', 'sad'],
    'sad',
  ),
  story(
    'Как поддержать Бипа?',
    'Что можно предложить Бипу? Выбери любой вариант.',
    'Можно побыть рядом, предложить отдых или позвать друга.',
    'Спросим у Бипа, хочет ли он этого.',
    'sad',
    ['friend', 'nearby', 'rest'],
    null,
  ),
  story(
    'Игрушка нашлась!',
    '«Вот это да! Я удивлён!» Что чувствует Бип?',
    'Слова «я удивлён» подсказывают ответ.',
    'Верно! Бип рассказал об удивлении.',
    'surprised',
    ['surprised', 'sad', 'glad'],
    'surprised',
  ),
  story(
    'Пора передохнуть',
    'Бип хочет пить. Выбери карточку, чтобы попросить воды.',
    'Найди стакан с водой.',
    'Пожалуйста, Бип! Вот твоя вода.',
    'drink',
    ['help', 'drink', 'quiet'],
    'drink',
  ),
  {
    title: 'Как попросить?',
    text: 'Подбери карточки с просьбами.',
    hint: 'Громко — попросить потише. Хочется пить — попросить воды. Трудно — попросить помощи.',
    praise: 'Бип показал, что ему нужно. Спасибо за помощь!',
    options: ['help', 'quiet', 'drink'],
    solution: ['quiet', 'drink', 'help'],
    prompt: [
      { image: 'quiet', cue: 'Бип хочет, чтобы музыка стала тише. Что он может сказать?' },
      { image: 'drink', cue: 'Бип хочет пить. Выбери просьбу.' },
      { image: 'help', cue: 'Бипу трудно открыть коробку. Как попросить помощи?' },
    ],
  },
]
const routine: Challenge[] = [
  story(
    'Посмотри в окно',
    'Идёт дождь. Какая одежда с капюшоном защитит Прыга?',
    'У дождевика есть капюшон.',
    'Теперь капли будут скатываться с дождевика!',
    'rain',
    ['cap', 'scarf', 'coat'],
    'coat',
  ),
  story(
    'Что сначала?',
    'Прыг хочет надеть сапоги. Что наденем на лапки до сапог?',
    'Сначала наденем мягкие носки.',
    'Правильно! Носки надеваем до сапог.',
    'socks',
    ['socks', 'boots', 'pack'],
    'socks',
  ),
  story(
    'Лужи на дорожке',
    'Носки уже на лапках. В какой обуви можно шагать по лужам?',
    'У резиновых сапог высокие края.',
    'Сапоги помогут сохранить лапки сухими.',
    'boots',
    ['shoes', 'boots', 'sandals'],
    'boots',
  ),
  story(
    'Возьмём воду',
    'Куда положим бутылку, чтобы лапки были свободны?',
    'Найди сумку с двумя лямками.',
    'Вода в рюкзаке. Прыг готов к прогулке!',
    'pack',
    ['boots', 'socks', 'pack'],
    'pack',
  ),
  {
    title: 'Повторим по порядку',
    text: 'Помоги Прыгу собраться самостоятельно.',
    hint: 'У Прыга такой план. Сначала носки, потом сапоги, в конце рюкзак.',
    praise: 'Всё по порядку! Хорошей прогулки, Прыг!',
    options: ['pack', 'boots', 'socks'],
    solution: ['socks', 'boots', 'pack'],
    prompt: [
      { image: 'socks', cue: 'Сначала согреем лапки. Что наденем под сапоги?' },
      { image: 'boots', cue: 'Теперь выбери обувь для дождя.' },
      { image: 'pack', cue: 'Осталось взять сумку с водой. Что наденем на спину?' },
    ],
  },
]
function tracks(title: string, hint: string, praise: string, ...prompt: TracksCard[]): Challenge {
  const size = prompt[0].compare === 'size'
  const equal = size ? 'sameSize' : 'sameCount'
  return {
    title,
    text: prompt[0].cue,
    hint,
    praise,
    prompt,
    options: ['left', equal, 'right'],
    solution: prompt.map((card) =>
      card.left === card.right
        ? equal
        : card.left > card.right === (card.seek === 'more')
          ? 'left'
          : 'right',
    ),
  }
}
const compare: Challenge[] = [
  tracks(
    'Следы у реки',
    'Нажми «Наложить следы». Большой след выступает за края маленького.',
    'Верно! Слева след крупнее.',
    {
      cue: 'Дино ищет большой след. С какой он стороны?',
      compare: 'size',
      seek: 'more',
      left: 90,
      right: 48,
    },
  ),
  tracks('След малыша', 'Маленький след помещается внутри большого.', 'Справа след поменьше!', {
    cue: 'Теперь покажи, где след меньше.',
    compare: 'size',
    seek: 'less',
    left: 76,
    right: 42,
  }),
  tracks(
    'Две дорожки',
    'Соедини следы в пары. Где остался след без пары?',
    'Три больше двух. Справа на один след больше.',
    { cue: 'На какой дорожке больше следов?', compare: 'count', seek: 'more', left: 2, right: 3 },
  ),
  tracks(
    'У каменной арки',
    'Составь пары. Если следы без пары не остались, их поровну.',
    'По три следа с каждой стороны. Поровну!',
    {
      cue: 'Где больше следов? Или их поровну?',
      compare: 'count',
      seek: 'more',
      left: 3,
      right: 3,
    },
  ),
  tracks(
    'Путь домой',
    'Сравни дорожки по парам. Слушай, где нужно найти больше, а где меньше.',
    'Дино нашёл дорогу домой. Спасибо!',
    { cue: 'Где меньше следов?', compare: 'count', seek: 'less', left: 1, right: 3 },
    {
      cue: 'На какой дорожке теперь больше следов?',
      compare: 'count',
      seek: 'more',
      left: 2,
      right: 4,
    },
    {
      cue: 'Это последняя пара дорожек. Где следов больше? Или их поровну?',
      compare: 'count',
      seek: 'more',
      left: 2,
      right: 2,
    },
  ),
]
const vehicle = { street: 'bus', sea: 'ship', sky: 'plane', rails: 'train' } as const
function trip(
  title: string,
  hint: string,
  praise: string,
  options: Picture[],
  ...prompt: RoadCard[]
): Challenge {
  return {
    title,
    text: prompt[0].cue,
    hint,
    praise,
    options,
    prompt,
    solution: prompt.map((card) => vehicle[card.road]),
  }
}
const travel: Challenge[] = [
  trip(
    'На остановке',
    'Ищи городской транспорт, который едет от остановки до остановки.',
    'Автобус едет по улице. Поехали!',
    ['plane', 'bus', 'ship'],
    { cue: 'На чём поедем по дороге к парку?', road: 'street' },
  ),
  trip(
    'На пристани',
    'Найди транспорт, который держится на воде.',
    'Корабль плывёт по морю!',
    ['ship', 'train', 'bus'],
    { cue: 'На чём поплывём по морю?', road: 'sea' },
  ),
  trip(
    'Выше облаков',
    'Лететь помогают крылья.',
    'У самолёта есть крылья. Мы летим!',
    ['train', 'ship', 'plane'],
    { cue: 'На чём полетим над горами?', road: 'sky' },
  ),
  trip(
    'На вокзале',
    'Найди транспорт с вагонами.',
    'Поезд катится по рельсам!',
    ['plane', 'train', 'bus'],
    { cue: 'Что поедет по рельсам?', road: 'rails' },
  ),
  trip(
    'Путешествие на остров',
    'Сначала нужен автобус, потом поезд. Последнюю часть пути плывём на корабле.',
    'Вот и остров! Мы ехали по дороге, по рельсам и плыли по морю.',
    ['ship', 'bus', 'train'],
    { cue: 'От дома до вокзала едем по улице. Выбирай транспорт.', road: 'street' },
    { cue: 'С вокзала до пристани едем по рельсам. На чём?', road: 'rails' },
    { cue: 'Осталось доплыть от пристани до острова. Что выберем?', road: 'sea' },
  ),
]
function shopping(
  title: string,
  hint: string,
  praise: string,
  options: Picture[],
  ...prompt: PurchaseCard[]
): Challenge {
  const solution = prompt.map(({ buy: [a, b] }) => {
    const cost = goods[a].price + goods[b].price
    if (cost < 2 || cost > 5) throw Error('Цена не подходит для урока')
    return ('price' + cost) as Picture
  })
  return { title, text: prompt[0].cue, hint, praise, options, prompt, solution }
}
const market: Challenge[] = [
  shopping(
    'Плюша берёт фрукты',
    'Нажми на каждую монету. Одна и ещё одна — две.',
    'Точно! Две монеты за оба фрукта.',
    ['price4', 'price2', 'price3'],
    { buy: ['apple', 'pear'], cue: 'Яблоко и груша стоят по одной монете. Сколько вместе?' },
  ),
  shopping(
    'Перекус в дорогу',
    'К двум монетам за булочку добавь одну за грушу.',
    'Две и ещё одна — три монеты.',
    ['price3', 'price4', 'price2'],
    { buy: ['bun', 'pear'], cue: 'Булочка стоит две монеты, груша — одну. Сложи цены.' },
  ),
  shopping(
    'Две пары монет',
    'Две монеты и ещё две. Сосчитай все четыре монеты по порядку.',
    'Верно! Два плюс два — четыре.',
    ['price2', 'price5', 'price4'],
    { buy: ['carrot', 'bun'], cue: 'Морковь и булочка стоят по две монеты. Сколько всего?' },
  ),
  shopping(
    'Баночка мёда',
    'К трём монетам добавь две. Четыре, пять!',
    'Пять монет за мёд и булочку!',
    ['price5', 'price4', 'price3'],
    { buy: ['honey', 'bun'], cue: 'Мёд стоит три монеты, булочка — две. Сколько вместе?' },
  ),
  shopping(
    'Проверим покупки',
    'Складывай цены каждой пары отдельно. Один плюс один, три плюс один, два плюс три.',
    'Все покупки посчитаны. Спасибо от Плюши!',
    ['price4', 'price5', 'price2'],
    { buy: ['apple', 'apple'], cue: 'Одно яблоко стоит одну монету. Сколько заплатим за два?' },
    { buy: ['honey', 'pear'], cue: 'Мёд стоит три монеты, груша — одну. Сколько вместе?' },
    { buy: ['bun', 'honey'], cue: 'Булочка стоит две монеты, мёд — три. Сложи цены.' },
  ),
]
const nextSeason: Record<Season, Season> = {
  winter: 'spring',
  spring: 'summer',
  summer: 'autumn',
  autumn: 'winter',
}
function forest(
  title: string,
  hint: string,
  praise: string,
  options: Season[],
  ...prompt: SeasonCard[]
): Challenge {
  return {
    title,
    text: prompt[0].cue,
    hint,
    praise,
    options,
    prompt,
    solution: prompt.map((card) => (card.next ? nextSeason[card.season] : card.season)),
  }
}
const seasons: Challenge[] = [
  forest(
    'Белая поляна',
    'Снег укрыл землю и ветки. Самое холодное время года.',
    'Зима! Слепим снеговика.',
    ['summer', 'autumn', 'winter'],
    { season: 'winter', cue: 'В лесу сугробы. На ветках снег. Какое время года?' },
  ),
  forest(
    'Первые цветы',
    'После зимы приходит весна. На ветках распускаются почки.',
    'Верно! Весной появляются первые цветы.',
    ['spring', 'winter', 'summer'],
    { season: 'spring', cue: 'Снег тает. На дереве первые листочки. Когда это бывает?' },
  ),
  forest(
    'Солнечная поляна',
    'В лесу тепло, много зелени. Это время года после весны.',
    'Лето! На полянке созрела земляника.',
    ['winter', 'summer', 'autumn'],
    {
      season: 'summer',
      cue: 'После весны стало жарко. Созрела земляника. Какое время года?',
    },
  ),
  forest(
    'Золотые листья',
    'Листья желтеют, краснеют и опадают. Это время года перед зимой.',
    'Осенью в лесу листопад!',
    ['spring', 'summer', 'autumn'],
    {
      season: 'autumn',
      cue: 'Дни короче, с деревьев падают жёлтые листья. Какое время года перед зимой?',
    },
  ),
  forest(
    'Лесной календарь',
    'После зимы — весна, потом лето, затем осень.',
    'Год прошёл. После осени снова наступит зима!',
    ['summer', 'spring', 'autumn'],
    { season: 'winter', next: true, cue: 'На картинке зима. Какое время года придёт после неё?' },
    { season: 'spring', next: true, cue: 'После весны наступит…' },
    { season: 'summer', next: true, cue: 'Какое время года сменит лето?' },
  ),
]
function paint(
  title: string,
  hint: string,
  praise: string,
  options: Blend[],
  ...prompt: PaletteCard[]
): Challenge {
  return {
    title,
    text: prompt[0].cue,
    hint,
    praise,
    options,
    prompt,
    solution: prompt.map((p) => p.blend),
  }
}
const palette: Challenge[] = [
  paint(
    'Спелый апельсин',
    'Нажми на красную и жёлтую краски. Получится оранжевый цвет.',
    'Апельсин стал оранжевым!',
    ['green', 'orange', 'violet'],
    { blend: 'orange', cue: 'Какой цвет дадут красная и жёлтая краски? Можешь смешать их.' },
  ),
  paint(
    'Новый листочек',
    'Жёлтая и синяя краски дают зелёный цвет.',
    'Зелёный листочек готов!',
    ['violet', 'pink', 'green'],
    { blend: 'green', cue: 'Соедини жёлтую краску с синей. Выбери цвет листочка.' },
  ),
  paint(
    'Гроздь винограда',
    'На нашей палитре синяя и красная краски дают фиолетовый цвет.',
    'Получился фиолетовый виноград!',
    ['violet', 'green', 'orange'],
    { blend: 'violet', cue: 'Смешай синюю и красную краски. Каким цветом раскрасим виноград?' },
  ),
  paint(
    'Нежный цветок',
    'К белой краске добавим немного красной. Получится розовый цвет.',
    'Цветок стал розовым!',
    ['orange', 'pink', 'violet'],
    { blend: 'pink', cue: 'Добавь к белой краске красную. Выбери получившийся цвет.' },
  ),
  paint(
    'Выставка Радуги',
    'Листок зелёный, виноград фиолетовый, апельсин оранжевый.',
    'Рисунки готовы для выставки!',
    ['orange', 'green', 'violet'],
    { blend: 'green', cue: 'Сначала листочек. Вспомни, какой цвет дают жёлтая и синяя краски.' },
    { blend: 'violet', cue: 'Теперь виноград. Смешай синюю и красную краски.' },
    { blend: 'orange', cue: 'Остался апельсин. Соедини красную краску с жёлтой.' },
  ),
]
function reefGame(
  title: string,
  hint: string,
  praise: string,
  options: ReefCard['position'][],
  ...prompt: ReefCard[]
): Challenge {
  return {
    title,
    text: prompt[0].cue,
    hint,
    praise,
    options,
    prompt,
    solution: prompt.map((p) => p.position),
  }
}
const reef: Challenge[] = [
  reefGame(
    'У поверхности',
    'Рыбка выше обруча. Выбери «Над».',
    'Рыбка плывёт над обручем.',
    ['inside', 'above', 'below'],
    { position: 'above', cue: 'Где рыбка по отношению к обручу? Выбери подходящую карточку.' },
  ),
  reefGame(
    'Ближе ко дну',
    'Обруч выше рыбки. Выбери «Под».',
    'Верно! Рыбка под обручем.',
    ['below', 'inside', 'above'],
    { position: 'below', cue: 'Рыбка нырнула глубже. Где она теперь?' },
  ),
  reefGame(
    'В самом центре',
    'Обруч окружает рыбку со всех сторон. Выбери «Внутри».',
    'Рыбка внутри обруча!',
    ['above', 'below', 'inside'],
    { position: 'inside', cue: 'Посмотри на обруч. Какое слово подходит?' },
  ),
  reefGame(
    'Два обруча',
    'Один обруч слева, другой справа. Рыбка между ними.',
    'Да! Рыбка между двумя обручами.',
    ['inside', 'between', 'above'],
    { position: 'between', cue: 'Где рыбка по отношению к двум обручам?' },
  ),
  reefGame(
    'Игра в прятки',
    'Рыбка сначала под обручем, затем над ним, а в конце внутри.',
    'Нашли рыбку во всех трёх местах!',
    ['above', 'inside', 'below'],
    { position: 'below', cue: 'Выбери, где рыбка спряталась сначала.' },
    { position: 'above', cue: 'Рыбка переплыла. Где она сейчас?' },
    { position: 'inside', cue: 'Последнее укрытие. Где рыбка?' },
  ),
]
export const adventures = {
  shapes: { version: 1, scenes: shapes, homeCount: 4 },
  habitats: { version: 1, scenes: habitats, homeCount: 3 },
  letters: { version: 1, scenes: letters, homeCount: 4 },
  counting: { version: 1, scenes: counting, homeCount: 4 },
  emotions: { version: 1, scenes: emotions, homeCount: 5 },
  routine: { version: 1, scenes: routine, homeCount: 4 },
  compare: { version: 1, scenes: compare, homeCount: 4 },
  travel: { version: 1, scenes: travel, homeCount: 4 },
  market: { version: 1, scenes: market, homeCount: 4 },
  seasons: { version: 1, scenes: seasons, homeCount: 4 },
  palette: { version: 1, scenes: palette, homeCount: 4 },
  reef: { version: 1, scenes: reef, homeCount: 4 },
}
