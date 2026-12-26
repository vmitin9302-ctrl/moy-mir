import { expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { harvest } from '../../content/lessons/harvest'
import { stories } from '../../content/lessons/stories'
import { coaching } from '../../content/lessons/coaching'
import { library } from '../../content/lessons/library'
import { firstLine, lessonNote, promptLine, sayToken } from '../../content/lessons/lessonLines'
import { fresh, arrangement, complete, tap, trailCells, restore } from './pilot'
import { start, answer, course, restore as resumeFarm } from './engine'

it('у каждой темы есть отдельный пример, вывод, домашний перенос и явное сравнение целей', () => {
  const ids = library.map((l) => l.id)
  expect(Object.keys(coaching).sort()).toEqual(ids.toSorted())
  const rows = readFileSync('docs/review11/course/editorial.tsv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((r) => r.split('\t'))
  expect(rows.map(([id]) => id)).toEqual(ids)
  const goals = new Set()
  for (const [id, level, closest, why, issues, observation, goal] of rows) {
    expect(ids).toContain(closest)
    expect(closest).not.toBe(id)
    expect(why.length).toBeGreaterThan(35)
    expect(observation.length).toBeGreaterThan(35)
    expect(issues).toMatch(/^\d\d(,\d\d)*$/)
    expect(['1', '2', '3']).toContain(level)
    const item = library.find((l) => l.id === id)!
    goals.add(goal === '-' ? item.description : goal)
    const content = coaching[id]
    expect(new Set(Object.values(content)).size).toBe(4)
    expect(Object.values(content).every((s) => s.length > 10)).toBe(true)
    const line = firstLine(id)
    expect(line).toContain(content.rule)
    expect(line).toContain(content.example)
    expect(lessonNote(id, false, true, false)).toBe(content.recap)
    expect(lessonNote(id, false, true, true)).toBe(content.home)
    expect(lessonNote(id, false, false, false)).toBe('')
  }
  expect(goals.size).toBe(100)
})

it('на ферме одиночный предмет недопустим даже первым ходом и при восстановлении', () => {
  for (const home of [false, true]) {
    const route = course(harvest, home)
    const index = route.findIndex((s) => s.kind === 'pair')
    const scene = route[index]
    const state = start(index)
    expect(answer(scene, state, 1)).toBe(state)
    expect(resumeFarm(route, JSON.stringify({ index, picked: [1] }))).toEqual(state)
    for (const first of [0, 2]) {
      const one = answer(scene, state, first)
      expect(one.picked).toEqual([first])
      expect(answer(scene, one, first)).toBe(one)
      expect(answer(scene, one, 1)).toBe(one)
      expect(answer(scene, one, 2 - first).picked).toEqual([first, 2 - first])
    }
  }
})

it('после повтора и перезагрузки сохраняются позиции карточек, в том числе старые записи без номера повтора', () => {
  const route = stories.banquet
  const step = route[1]
  const old = tap(step, fresh(1), 'Поня')
  const state = { ...old, round: 5 }
  const resumed = restore(route, JSON.stringify(state))
  expect(resumed).toEqual(state)
  expect(arrangement(step, resumed, 'normal', 0)).toEqual(arrangement(step, old, 'normal', 5))
  expect(restore(route, JSON.stringify(old))).toEqual(old)
  for (const round of ['6', -1, 2 ** 32, 1.5, null])
    expect(restore(route, JSON.stringify({ ...old, round }))).toEqual(old)
})

it('после скрытия образца повтор озвучивает задание и выбор, а секретный образец и пример убраны', () => {
  let n = 0
  for (const [id, route] of Object.entries(stories))
    for (const [index, s] of route.entries()) {
      if (s.kind !== 'recall') continue
      const preview = fresh(index)
      const p = { ...preview, hidden: true }
      const options = arrangement(s, p, 'normal', 0)
      const before = promptLine(id, s, preview, options)
      const after = promptLine(id, s, p, options)
      expect(before.line).toContain('Запомни образец')
      expect(after.task).toBe(s.task)
      expect(after.example).toBe('')
      expect(after.line).not.toContain(coaching[id].rule)
      // A hidden cue and its length must not affect the spoken line.
      expect(promptLine(id, { ...s, cue: ['Секретный знак'] }, p, options).line).toEqual(after.line)
      n++
    }
  expect(n).toBe(20)
})

it('различает буквы и слова, границы пробелов, регистр, условные знаки и пунктуацию', () => {
  expect(sayToken('tail', 'ДУБ', true)).toContain('буква Б')
  expect(sayToken('tail', 'ЁЖ', true)).toContain('буква Ж')
  expect(sayToken('names', 'Л')).toBe('заглавная буква Л')
  expect(sayToken('names', 'л')).toBe('строчная буква л')
  expect(sayToken('spaceword', 'Я')).toBe('я')
  expect(sayToken('spaceword', 'МЫДОМА', true)).toContain('Без пробелов')
  expect(sayToken('spaceword', 'МЫ ДОМА')).toContain('после второй')
  expect(sayToken('vowels', 'С_К', true)).toBe('буква С, пропуск, буква К')
  expect(sayToken('lift', '?', true)).toBe('пропуск')
  expect(sayToken('dots', '?')).toBe('Вопросительный знак')
  expect(sayToken('measure', '■■ □□')).toContain('зазор')
  expect(sayToken('matrix', '1 ? 3', true)).toBe('1, пропуск, 3')
  expect(sayToken('switch', 'В1')).toBe('буква В, номер 1')
  for (const [id, route] of Object.entries(stories))
    for (const s of route) {
      const names = s.tiles.map((t) => sayToken(id, t).toLocaleLowerCase('ru'))
      expect(new Set(names).size, id + ' — ' + s.task).toBe(names.length)
      const prompt = promptLine(id, s, fresh(1), s.tiles)
      expect(prompt.line).not.toMatch(/[_●■★▲○□△→←↔↑↓]|undefined/u)
    }
})

it('видимый ответ целиком копируется лишь в задачах на точность и ритм', () => {
  const copies = []
  for (const [id, steps] of Object.entries(stories)) {
    for (const [n, s] of steps.entries())
      if (s.kind !== 'recall' && s.answers.join('|') === s.cue.join('|'))
        copies.push(id + '-' + (n + 1))
  }
  expect(copies.sort()).toEqual(['beat-2', 'dance-2', 'hands-2', 'search-1'])
  const sharing = stories.banquet[1]
  expect(sharing.cue).toEqual(['4 печенья', 'Начни с Пони'])
  expect(sharing.answers).toEqual(['Поня', 'Лучик', 'Поня', 'Лучик'])
  expect(sharing.tiles).toEqual(['Поня', 'Лучик'])
  expect(stories.cargo[2].answers.map(Number).reduce((n, a) => n + a)).toBe(4)
  for (const step of stories.jetty.slice(-2)) {
    expect(new Set(step.answers).size).toBe(2)
    expect(step.answers.map(Number).reduce((n, a) => n + a)).toBe(5)
  }
  expect(stories.ducklings[3].answers).toEqual(['0', '4', '1'])
})

it('ключи различают близкие задания о словах и предложениях', () => {
  expect(stories.tail[0].answers).toEqual(['Б'])
  expect(stories.tail[2].answers).toEqual(['Ж', 'Л', 'Р'])
  expect(stories.rhymes[2].answers).toEqual(['Кошка', 'Ложка'])
  expect(stories.rhymes[3].hint).not.toContain('звонк')
  expect(stories.sign[1].cue).toContain('А́тлас мира')
  expect(stories.dots[3].answers).toEqual(['?', '.', '!'])
  expect(stories.verbs[0].cue.join(' ')).toMatch(/летит/i)
  expect(stories.verbs[0].answers).toEqual(['Летит'])
  expect(stories.many[3].answers.join(' ')).toBe('Нашлись два носка')
  expect(stories.question[2].answers.join(' ')).toBe('Где живёт дельфин?')
  expect(stories.retell[3].answers).toEqual([
    'Сначала посев',
    'Потом сбор зерна',
    'В конце выпечка хлеба',
  ])
})

it('развилки, исполнение программы и следование меткам требуют разных операций', () => {
  expect(stories.bridges.map((s) => s.kind)).toEqual(['pick', 'sequence', 'set', 'sequence'])
  expect(stories.bridges[3].answers).toEqual(['Дом', 'Дуб', 'Парк'])
  expect(stories.orders[2].answers).toEqual(['←', '↑', '←', '↑'])
  expect(stories.trail.slice(0, 3).map(trailCells)).toEqual([
    [3, 0],
    [1, 2, 5, 8],
    [3, 4, 1, 2],
  ])
  expect(stories.locker[1].cue).toContain('Первый пуст')
  expect(stories.why[3].answers).toEqual(['Сигнал и тишина', 'Нет сигнала, а звонит'])
  expect(stories.machine[2].answers).toEqual(['■', '●', '■'])
  expect(stories.matrix[2].answers).toEqual(['3', '1', '2'])
})

it('соседи на полке, исчезнувшие предметы и повтор сигналов не дублируют друг друга', () => {
  expect(stories.stash[3].answers).toEqual(['Ягода', 'Гриб'])
  expect(stories.places[3].answers).toEqual(['Кубик', 'Кукла'])
  for (const step of stories.echo) expect(step.answers).toEqual(step.cue)
  for (const step of stories.reversecode) expect(step.answers).toEqual(step.cue.toReversed())
})

it('в социальном и бытовом контексте проверяется действие из заданной ситуации', () => {
  expect(stories.together[1].answers).toEqual(['Уже всё посчитал?'])
  expect(stories.queue[3].answers).toEqual(['Соня', 'Саша', 'Прыг'])
  expect(stories.listen[2].answers).toEqual(['В парк', 'Утром', 'На автобусе'])
  expect(stories.laundry[0].answers).toEqual(['Белый в полоску'])
  expect(stories.packing[3].answers).toEqual(['Мяч', 'Книга'])
  expect(stories.clean[3].answers).toEqual(['Убрать игрушку'])
  expect(stories.street[0].answers).toEqual(['Стоим со взрослым'])
  expect(stories.water[1].answers).toEqual(['Взрослый рядом'])
  expect(stories.secret[1].answers).toEqual(['Близкому взрослому'])
  expect(stories.mystery[3].answers).toEqual(['Не подходить', 'Не трогать'])
})

it('свободный выбор принимает все комбинации без оценки, набор допускает все перестановки', () => {
  let scenes = 0
  for (const route of Object.values(stories))
    for (const s of route) {
      if (!['set', 'open', 'design'].includes(s.kind)) continue
      scenes++
      function check(prefix: string[]) {
        const state = prefix.reduce((p, tile) => tap(s, p, tile), fresh())
        expect(state.picks).toEqual(prefix)
        expect(complete(s, state)).toBe(prefix.length === s.slots)
        if (prefix.length === s.slots) return
        const next =
          s.kind === 'set'
            ? s.answers.filter((a) => !prefix.includes(a))
            : (s.pages?.[prefix.length] ?? s.tiles)
        expect(next.length).toBeGreaterThan(0)
        for (const tile of next) check([...prefix, tile])
      }
      check([])
    }
  expect(scenes).toBe(71)
})

it('предметы совпадают с темой и имеют локальные изображения для режима без анимации', () => {
  const changes = {
    cargo: 'honey',
    wagon: 'train',
    sign: 'bun',
    names: 'em',
    note: 'apple',
    helpers: 'bun',
    matrix: 'square',
    places: 'bear',
    spark: 'glad',
    ask: 'asking',
    stop: 'quiet',
    repair: 'square',
    together: 'carrot',
    desk: 'bus',
    shopping: 'pear',
    dots: 'asking',
    errands: 'ball',
  }
  for (const [id, name] of Object.entries(changes)) {
    expect(library.find((l) => l.id === id)?.object).toBe(name)
    expect(existsSync('art/posters/toys/' + name + '.webp')).toBe(true)
  }
})
