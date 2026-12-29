import type { WorldId } from './library.ts'
import { storyRoutes } from './shortGames.ts'

// The movie and the child's board use the very same story task.
function episode(
  world: WorldId,
  step: number,
  title: string,
  opening: string,
  lines: string[],
  example?: string[],
) {
  const game = storyRoutes[world].games[step - 1]
  const turn = game.kind === 'choice' ? 'А ты можешь выбрать по-своему.' : 'Теперь твой ход!'
  return { step, title, game, moves: example ?? game.target, script: [opening, ...lines, turn] }
}

export const cartoons = {
  farm: episode('farm', 3, 'Пикник Лучика', 'Соберу бутерброд.', [
    'Сначала булочка.',
    'Сверху положу сыр.',
    'И ещё булочка. Готово!',
  ]),
  forest: episode('forest', 2, 'Кто где живёт?', 'Покажу два домика.', [
    'В гнезде живёт птичка.',
    'А в дупле живёт белочка.',
  ]),
  letters: episode('letters', 3, 'Слово из реки', 'Сложу слово «сом».', [
    'Сначала буква «С».',
    'Потом буква «О».',
    'В конце буква «М». Сом!',
  ]),
  numbers: episode('numbers', 3, 'Груша для каждого', 'Угощу трёх друзей.', [
    'Одну грушу птичке.',
    'Одну грушу белочке.',
    'И одну грушу утёнку.',
  ]),
  space: episode('space', 2, 'Ракета Бипа', 'Раскрашу ракету.', [
    'Окошко будет голубым.',
    'Корпус будет жёлтым.',
    'Нос будет красным. Взлетаем!',
  ]),
  sea: episode(
    'sea',
    3,
    'Путь к звезде',
    'Помогу рыбке обойти камень.',
    ['Нажимаю вверх.', 'Ещё раз вверх.', 'Теперь вправо.', 'И ещё вправо. Вот звезда!'],
    ['Вверх', 'Вверх', 'Вправо', 'Вправо'],
  ),
  jobs: episode('jobs', 3, 'Завтрак утёнка', 'Соберу заказ для утёнка.', [
    'На поднос кладу булочку.',
    'Рядом кладу яблоко.',
    'И ставлю сок.',
  ]),
  home: episode('home', 3, 'Прыг и лужи', 'Собираюсь на прогулку.', [
    'Сначала надену носки.',
    'Теперь надену сапоги.',
  ]),
  feelings: episode(
    'feelings',
    2,
    'Башня для двоих',
    'Мне нужна помощь.',
    ['Я скажу другу. Помоги мне!'],
    ['Помоги мне'],
  ),
  transport: episode('transport', 3, 'Путешествие Тоши', 'Покажу, как я путешествую.', [
    'По дороге еду на автобусе.',
    'По воде плыву на кораблике.',
    'По небу лечу на самолёте.',
  ]),
  studio: episode('studio', 2, 'Дорожка из цветов', 'Мак, ромашка, мак.', [
    'Сажаю ромашку.',
    'А потом снова мак.',
  ]),
  calm: episode(
    'calm',
    3,
    'Книжка у моря',
    'Я выбираю тихий отдых.',
    ['Я хочу посмотреть книгу.'],
    ['Я хочу посмотреть книгу'],
  ),
} satisfies Record<WorldId, ReturnType<typeof episode>>

export const shotSeconds = 3.4
