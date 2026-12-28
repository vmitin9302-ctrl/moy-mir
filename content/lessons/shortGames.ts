import type { WorldId, HeroId } from './library.ts'
import { toys, type Toy } from '../../packages/contracts/scenery.ts'
import { vocabulary, type Picture } from '../../packages/contracts/communication.ts'

export const phrases = new Map<string, Picture>(vocabulary.map((card) => [card.text, card]))
export const decorations: Record<string, string> = {
  star: 'Звезда',
  heart: 'Сердце',
  daisy: 'Ромашка',
  tulip: 'Тюльпан',
}
export const label = (key: string) =>
  Object.hasOwn(toys, key) ? toys[key as Toy] : (decorations[key] ?? key)
type Kind = 'pick' | 'group' | 'chain' | 'memory' | 'choice' | 'make' | 'path'
export type Game = {
  kind: Kind
  prompt: string
  hint: string
  cue: string[]
  options: string[]
  target: string[]
  length: number
}
type SetInfo = { name: string; hero: HeroId; topic: string; art: string; games: Game[] }
const words = (s: string) => (s ? s.split('|') : [])
function task(
  kind: Kind,
  prompt: string,
  cue: string,
  answer: string,
  others: string,
  hint: string,
  length?: number,
): Game {
  const target = words(answer)
  return {
    kind,
    prompt,
    hint,
    cue: words(cue),
    target,
    options: [...new Set([...target, ...words(others)])],
    length: length ?? target.length,
  }
}
const pick = (q: string, c: string, a: string, b: string, h: string) => task('pick', q, c, a, b, h)
const group = (q: string, c: string, a: string, b: string, h: string) => task('group', q, c, a, b, h)
const chain = (q: string, c: string, a: string, b: string, h: string) => task('chain', q, c, a, b, h)
const memory = (c: string, b: string) =>
  task(
    'memory',
    'Повтори ряд по порядку.',
    c,
    c,
    b,
    'Начни слева. Образец можно открыть в любой момент.',
  )
const choose = (q: string, c: string, options: string) =>
  task('choice', q, c, '', options, 'Выбери любой ответ или пропусти этот шаг.', 1)
const make = (q: string, options: string, n: number) =>
  task('make', q, '', '', options, 'Можно повторять картинки. Решай сам, что будет дальше.', n)
export const arrows = ['Вверх', 'Влево', 'Вправо', 'Вниз']
export function move(from: number, dir: string) {
  const i = arrows.indexOf(dir)
  if (i < 0 || (i === 1 && from % 3 === 0) || (i === 2 && from % 3 === 2)) return from
  const cell = from + [-3, -1, 1, 3][i]
  return cell < 0 || cell > 8 ? from : cell
}
const route = (start: number, end: number, rock = -1): Game => ({
  kind: 'path',
  prompt: 'Проведи рыбку к звезде.',
  hint: 'Нажимай на стрелки. Обойди камни.',
  cue: [start, end, rock].map(String),
  target: [],
  options: arrows,
  length: 1,
})
export function position(g: Game, picks: string[]) {
  return picks.reduce((p, d) => move(p, d), Number(g.cue[0]))
}
export function completeGame(g: Game, picks: string[]) {
  return g.kind === 'path' ? position(g, picks) === Number(g.cue[1]) : picks.length >= g.length
}
export function nextChoices(g: Game, picks: string[]): string[] {
  if (completeGame(g, picks)) return []
  if (g.kind === 'path') {
    const from = position(g, picks)
    return arrows.filter((d) => move(from, d) !== from && move(from, d) !== Number(g.cue[2]))
  }
  if (g.kind === 'choice' || g.kind === 'make') return g.options
  if (g.kind === 'group') return g.target.filter((k) => !picks.includes(k))
  return [g.target[picks.length]]
}
export function guideSteps(g: Game, picks: string[]) {
  const next = nextChoices(g, picks)
  if (g.kind !== 'path') return next
  const goal = Number(g.cue[1])
  // Walk back from the star to find a short hint even after a detour.
  const cost = new Map([[goal, 0]])
  for (const [cell, n] of cost) {
    for (const dir of arrows) {
      const k = move(cell, dir)
      if (!cost.has(k) && k !== Number(g.cue[2])) cost.set(k, n + 1)
    }
  }
  const from = position(g, picks)
  return next.filter((d) => cost.get(move(from, d))! < cost.get(from)!)
}
export function menu(g: Game, index: number, easy: boolean, picks: string[]) {
  if (g.kind === 'path') return arrows
  const rotate = (items: string[]) => {
    const n = (index * 7 + 1) % items.length
    return [...items.slice(n), ...items.slice(0, n)]
  }
  const all = rotate(g.options)
  if (!easy || g.kind === 'choice' || g.kind === 'make' || completeGame(g, picks)) return all
  const steps = nextChoices(g, picks)
  const other = all.find((k) => !steps.includes(k) && !picks.includes(k))
  return all.filter((k) => k === steps[0] || k === (other ?? steps[1]))
}

// Three linked activities per topic. Finish with a personal choice where available.
export const shortRoutes: Record<WorldId, readonly [number, number, number]> = {
  farm: [0, 2, 7],
  forest: [0, 1, 2],
  letters: [0, 3, 4],
  numbers: [0, 3, 4],
  space: [0, 2, 7],
  sea: [0, 1, 2],
  jobs: [0, 1, 7],
  home: [0, 2, 7],
  feelings: [0, 3, 6],
  transport: [0, 2, 7],
  studio: [0, 1, 5],
  calm: [0, 2, 7],
}
export const packs: Record<WorldId, SetInfo> = {
  farm: {
    name: 'Пикник Лучика',
    topic: 'Найди пару и собери набор',
    hero: 'luchik',
    art: 'apple',
    games: [
      pick('Найди такое же яблоко.', 'apple', 'apple', 'pear', 'Сравни форму и листик.'),
      pick('Найди такую же грушу.', 'pear', 'pear', 'apple|carrot', 'У груши узкий верх.'),
      group(
        'Собери два фрукта.',
        'apple|pear',
        'pear|apple',
        'ball',
        'Яблоко и груша растут на деревьях.',
      ),
      pick('Кто любит морковку?', 'carrot', 'rabbit0', 'bus|cap', 'У него длинные уши.'),
      chain(
        'Положи на тарелку по образцу.',
        'bun|cheese',
        'bun|cheese',
        'boots',
        'Сначала булочку, потом сыр.',
      ),
      group('Найди всё, что можно выпить.', 'drink', 'juice|drink', 'cheese|ball', 'Ищи два стакана.'),
      chain('Собери заказ слева направо.', 'pear|bun|juice', 'pear|bun|juice', 'fish', 'Начни с груши.'),
      make('Выбери три угощения для пикника.', 'apple|pear|bun|cheese', 3),
    ],
  },
  forest: {
    name: 'Лесные следопыты',
    topic: 'Запомни и повтори',
    hero: 'shurshik',
    art: 'squirrel',
    games: [
      pick('Кто живёт в дупле?', 'hollow', 'squirrel', 'fish', 'Ищи пушистый хвост.'),
      pick('Где птенец ждёт маму?', 'bird', 'nest', 'pond|bus', 'Птенец сидит в домике из веточек.'),
      memory('poppy|apple', 'honey'),
      memory('bird|nest', 'fish'),
      memory('squirrel|hollow', 'pond'),
      memory('bear|honey|bear', ''),
      memory('fish|duck|pond', ''),
      memory('apple|pear|apple|poppy', ''),
    ],
  },
  letters: {
    name: 'Почта Сони',
    topic: 'Буквы, слоги и первые слова',
    hero: 'sonya',
    art: 'em',
    games: [
      pick('Найди такую же букву.', 'М', 'М', 'С', 'У буквы М две палочки и уголок.'),
      pick(
        'С какой буквы начинается слово «дом»?',
        'house',
        'Д',
        'О|М',
        'Произнеси про себя начало слова «д-д-дом».',
      ),
      pick('Найди первую букву слова «сыр».', 'cheese', 'С', 'Р|Ы', 'Сыр начинается со звука «с».'),
      pick('Что начинается на М?', 'М', 'ball', 'house|cheese', 'Посмотри на мяч.'),
      chain('Собери слово по образцу.', 'house|ДОМ', 'Д|О|М', '', 'Бери буквы слева направо.'),
      chain(
        'Добавь две буквы в слово «ма-ма».',
        'МА|…',
        'М|А',
        'О',
        'Второй слог такой же, как первый.',
      ),
      chain('Собери слово «сок».', 'juice|СОК', 'С|О|К', 'И', 'Начни с буквы С, закончи буквой К.'),
      pick('Где написано «кот»?', 'КОТ', 'КОТ', 'ТОК|КИТ', 'Сначала К, затем О и Т.'),
    ],
  },
  numbers: {
    name: 'Лавка Плюши',
    topic: 'Счёт и сравнение до пяти',
    hero: 'plyusha',
    art: 'three',
    games: [
      pick('Сколько мячей?', 'ball', '1', '2', 'Мяч всего один.'),
      pick('Сколько груш?', 'pear|pear', '2', '1|3', 'Дотронься до каждой груши по очереди.'),
      pick('Сколько птиц?', 'bird|bird|bird', '3', '2|4', 'Считай слева направо.'),
      pick('Чего больше?', 'apple|pear|pear', 'pear', 'apple', 'Сравни одно яблоко и две груши.'),
      pick('Сколько всего яблок?', 'apple|+|apple|apple', '3', '1|2', 'К одному яблоку добавь ещё два.'),
      pick(
        'Было пять. Одно отдали. Сколько осталось?',
        '5|−|1',
        '4',
        '3|5',
        'Назови число перед пятью.',
      ),
      chain('Расставь числа от меньшего к большему.', '1|…|…|…', '2|3|4', '', 'После одного идёт два.'),
      pick(
        'Сколько монет нужно за обе покупки?',
        'price2|+|price3',
        '5',
        '3|4',
        'Начни с двух и досчитай ещё три.',
      ),
    ],
  },
  space: {
    name: 'Код ракеты',
    topic: 'Продолжи узор',
    hero: 'bip',
    art: 'rocket3',
    games: [
      pick(
        'Какая фигура дальше?',
        'circle|square|circle|…',
        'square',
        'triangle|circle',
        'Круг, квадрат. Снова круг.',
      ),
      pick(
        'Что пропустил Бип?',
        'triangle|ball|…|ball',
        'triangle',
        'ball|star',
        'Сравни первую и вторую пару.',
      ),
      chain(
        'Повтори код.',
        'circle|circle|square',
        'circle|circle|square',
        'triangle',
        'Круг можно нажать два раза.',
      ),
      pick(
        'Что будет после двух квадратов?',
        'square|square|circle|square|square|…',
        'circle',
        'square|triangle',
        'Группа состоит из трёх фигур.',
      ),
      chain('Продолжи ряд ещё на два знака.', '1|2|1|2', '1|2', '3', 'После двойки вернись к единице.'),
      chain(
        'Повтори ряд с конца.',
        'circle|triangle|square',
        'square|triangle|circle',
        '',
        'Начни с правой фигуры.',
      ),
      memory('triangle|square|circle|triangle', ''),
      make('Придумай код запуска из четырёх знаков.', 'circle|triangle|square|star', 4),
    ],
  },
  sea: {
    name: 'Рыбка и звезда',
    topic: 'Проложи путь по клеткам',
    hero: 'murchik',
    art: 'fish',
    games: [
      route(3, 4),
      route(7, 4),
      route(2, 0),
      route(1, 7),
      route(6, 2),
      route(0, 2, 1),
      route(5, 3, 4),
      route(8, 0, 5),
    ],
  },
  jobs: {
    name: 'Школьное кафе',
    topic: 'Выбери заказ по картинке',
    hero: 'ponya',
    art: 'bun',
    games: [
      pick(
        'Что просит Поня?',
        'Я хочу яблоко',
        'apple',
        'cheese',
        'На карточке круглый фрукт с листиком.',
      ),
      pick('Как попросить грушу?', 'pear', 'Я хочу грушу', 'Я хочу яблоко', 'Ищи картинку с грушей.'),
      pick('Найди сок.', 'Я хочу сок', 'juice', 'drink|bun', 'На стакане с соком есть долька.'),
      group(
        'Подай фрукты, которые попросили гости.',
        'Я хочу яблоко|Я хочу грушу',
        'apple|pear',
        'carrot|bun',
        'Выбери две картинки по заказу.',
      ),
      chain(
        'Выложи заказ на поднос.',
        'bun|cheese|apple',
        'bun|cheese|apple',
        '',
        'Смотри на образец слева направо.',
      ),
      pick(
        'Поня хочет ещё одну булочку. Что сказать?',
        'bun|bun',
        'Можно ещё?',
        'Хватит|Стоп',
        'Ищи просьбу о добавке.',
      ),
      choose('Что можно ответить на предложение сока?', 'juice', 'Я хочу сок|Я не хочу|Не сейчас'),
      make('Составь свой заказ.', 'apple|cheese|juice|bun', 2),
    ],
  },
  home: {
    name: 'Собираюсь в школу',
    topic: 'Вещи и порядок действий',
    hero: 'pryg',
    art: 'pack',
    games: [
      pick('Найди рюкзак.', 'Где мой рюкзак?', 'pack', 'cap|boots', 'У него есть ручка и карман.'),
      pick(
        'Чем можно рисовать?',
        'Я хочу рисовать',
        'Мне нужен карандаш',
        'Мне нужна шапка',
        'Найди карандаш.',
      ),
      group(
        'Выбери две вещи для письма.',
        'Я хочу писать в тетради',
        'Дай мне тетрадь|Мне нужен карандаш',
        'Я хочу мяч',
        'Нужна тетрадь и то, чем пишут.',
      ),
      pick(
        'Чем можно стереть след карандаша?',
        'Мне нужен карандаш',
        'Дай мне ластик',
        'Дай мне линейку',
        'Ластик стирает след.',
      ),
      chain(
        'Что сначала, что потом?',
        'Собираемся|на прогулку',
        'socks|boots',
        'ball',
        'Под сапоги надевают носки.',
      ),
      group(
        'Найди две вещи для холодной погоды.',
        'Мне холодно',
        'cap|scarf',
        'sandals|juice',
        'Одно для головы, другое для шеи.',
      ),
      chain(
        'Соберись по плану.',
        'coat|cap|pack',
        'coat|cap|pack',
        'ball',
        'Начни с куртки. Рюкзак надевают в конце.',
      ),
      choose(
        'Что взять на перемену?',
        'Я хочу на перемену',
        'Я хочу мяч|Я хочу посмотреть книгу|Мне нужен перерыв',
      ),
    ],
  },
  feelings: {
    name: 'Я могу сказать',
    topic: 'Просьба, согласие и отказ',
    hero: 'ponya',
    art: 'friend',
    games: [
      pick(
        'Плюше нужна помощь. Найди его просьбу.',
        'bear|help',
        'Помоги мне',
        'Я хочу мяч',
        'Найди карточку помощи.',
      ),
      pick(
        'Бип просит говорить тише. Выбери фразу.',
        'quiet',
        'Пожалуйста, потише',
        'Можно ещё?|Я хочу петь',
        'Ищи просьбу сделать звук тише.',
      ),
      pick(
        'Соня хочет узнать первый шаг.',
        'asking',
        'Покажи первый шаг',
        'Я хочу домой|Я хочу пить',
        'Выбери просьбу показать начало.',
      ),
      pick(
        'Лучик хочет на время остановить игру.',
        'ball',
        'Мне нужен перерыв',
        'Я хочу играть',
        'Перерыв — это пауза.',
      ),
      choose(
        'Как можно ответить на приглашение играть?',
        'Я хочу играть',
        'Давай вместе|Не сейчас|Я не хочу',
      ),
      choose(
        'Что можно сказать, если не хочется объятий?',
        'Можно обняться?',
        'Нет|Не трогай меня|Я не хочу',
      ),
      choose(
        'Как можно попросить о помощи с книгой?',
        'Где моя книга?',
        'Прочитай мне|Помоги мне|Покажи первый шаг',
      ),
      choose(
        'Выбери фразу для себя, если хочется.',
        'friend',
        'Мне спокойно|Я радуюсь|Я не знаю, что чувствую|Я не хочу отвечать',
      ),
    ],
  },
  transport: {
    name: 'Билет в путь',
    topic: 'Маршруты и транспорт',
    hero: 'tosha',
    art: 'bus',
    games: [
      pick('Что летит по небу?', 'bird', 'plane', 'bus|ship', 'Выбери транспорт с крыльями.'),
      pick('Что плывёт по воде?', 'pond', 'ship', 'car|train', 'Ищи парус.'),
      group('Что ездит по дороге?', 'car', 'bus|car', 'plane|ship', 'Нужны машина и автобус.'),
      pick(
        'На чём хочет ехать Мурчик?',
        'Я хочу ехать на поезде',
        'train',
        'car|bus',
        'Поезд идёт по рельсам.',
      ),
      pick(
        'Выбери просьбу про автобус.',
        'bus',
        'Я хочу ехать на автобусе',
        'Я хочу плыть на корабле',
        'Посмотри, у кого много окон.',
      ),
      chain(
        'Сначала по воде, потом по дороге.',
        'pond|bridge',
        'ship|car',
        'plane',
        'Сначала выбери кораблик.',
      ),
      memory('car|bus|train', ''),
      make('Придумай поездку из трёх частей.', 'car|plane|ship|train', 3),
    ],
  },
  studio: {
    name: 'Мастерская узоров',
    topic: 'Собери свой рисунок',
    hero: 'iskorka',
    art: 'poppy',
    games: [
      pick('Найди фигуру с тремя углами.', '3', 'triangle', 'circle|square', 'Посчитай уголки.'),
      group(
        'Какие предметы похожи на круг?',
        'circle',
        'ball|price1',
        'square|triangle',
        'Мяч и монета круглые.',
      ),
      chain(
        'Собери домик. Сначала стена, потом крыша.',
        'house',
        'square|triangle',
        'circle',
        'Квадрат внизу, треугольник наверху.',
      ),
      chain(
        'Сделай узор как на картинке.',
        'poppy|star|poppy',
        'poppy|star|poppy',
        'circle',
        'Звезда в середине.',
      ),
      pick(
        'Какой знак восстановит узор?',
        'star|circle|…|circle|star',
        'star',
        'square|triangle',
        'На первом, третьем и пятом месте один знак.',
      ),
      make('Собери букет из трёх цветов.', 'poppy|daisy|tulip', 3),
      make('Укрась открытку четырьмя значками.', 'star|daisy|bird|heart', 4),
      make('Придумай браслет из пяти бусин.', 'circle|square|triangle|heart', 5),
    ],
  },
  calm: {
    name: 'Как мне удобно',
    topic: 'Выбирай без правильных и неправильных ответов',
    hero: 'sonya',
    art: 'quiet',
    games: [
      choose('Как хочется начать?', 'rest', 'Я хочу посмотреть|Можно продолжить|Мне нужен перерыв'),
      choose(
        'Что можно попросить, если шумно?',
        'Мне шумно',
        'Пожалуйста, потише|Мне нужно в тихое место|Помоги мне',
      ),
      choose(
        'Выбери занятие для тихой перемены.',
        'quiet',
        'Я хочу рисовать|Я хочу посмотреть книгу|Я хочу отдохнуть',
      ),
      choose(
        'Как удобнее получить объяснение?',
        'asking',
        'Повтори, пожалуйста|Говори медленнее|Покажи первый шаг',
      ),
      choose(
        'Что хочется сделать во время отдыха?',
        'rest',
        'Я хочу немного подвигаться|Я хочу сесть|Я хочу полежать',
      ),
      choose(
        'Кто может побыть рядом?',
        'friend',
        'Мне нужен учитель|Я хочу к близким|Хочу побыть наедине с собой',
      ),
      choose(
        'Какая игрушка тебе нравится сейчас?',
        'ball',
        'Я хочу мишку|Я хочу кубики|Я хочу мяч|Я не хочу',
      ),
      choose(
        'Как ты хочешь завершить игру?',
        'rest',
        'Я хочу ещё отдохнуть|Можно продолжить|Давай без экрана',
      ),
    ],
  },
}
