// Only public authoring sources. No input from the journal, builder or user cards.
import { writeFileSync } from 'node:fs'
import { adventures, symbols } from '../../content/lessons/adventures.ts'
import { library } from '../../content/lessons/library.ts'
import { harvest } from '../../content/lessons/harvest.ts'
import { stories } from '../../content/lessons/stories.ts'
import { coaching } from '../../content/lessons/coaching.ts'
import {
  firstLine,
  promptLine,
  classicLine,
  joinSentences,
  sayToken,
  spot,
} from '../../content/lessons/lessonLines.ts'
import { arrangement, fresh } from '../../packages/lesson-engine/pilot.ts'
import { spokenLine, sentences } from '../../packages/lesson-engine/spoken.ts'
import { composedPhrases, vocabulary } from '../../packages/contracts/communication.ts'

import {
  airCue,
  copybooks,
  gardenCue,
  paperCue,
  watchCue,
} from '../../content/lessons/airWriting.ts'
import { moveLine, packs as shortGames, storyRoutes } from '../../content/lessons/shortGames.ts'
import { cartoons } from '../../content/lessons/cartoons.ts'
import { duets, dialogue, secondVoice } from '../../content/lessons/duets.ts'

const lines = new Map()
function take(group, line, voice = 'dmitri') {
  const text = spokenLine(line)
  if (!text || lines.has(text)) return
  lines.set(text, { group, text, voice })
}
for (const text of [
  'Помоги мне',
  'Я хочу пить',
  'Я хочу в туалет',
  'Мне больно',
  'Я устал',
  'Мне страшно',
  'Я хочу отдохнуть',
  'Я не хочу',
  'Стоп',
  'Да',
  'Нет',
  'Ещё',
  'Помоги мне, пожалуйста.',
])
  take('urgent', text)
take('sample', 'Привет! Давай начнём занятие.')
take('sample', 'Привет! Я Тоша. Давай собирать урожай!', 'denis')
for (const { text, id } of vocabulary) take('cards-' + id.split('-')[0], text)
for (const text of composedPhrases) take('cards-builder', text)
for (const text of [
  'Попробуем ещё раз.',
  'Готово!',
  'Спасибо за занятие.',
  'Получилось!',
  'Выбор сделан!',
  'Лучик.',
  'Тоша.',
])
  take('sample', text, text === 'Тоша.' ? 'denis' : 'dmitri')
const produce = { pear: 'Груша', carrot: 'Морковь', red: 'Красное яблоко', cucumber: 'Огурец' }
for (const { id, hero } of library) {
  const add = (line) =>
    take('course-' + id, line, hero === 'tosha' && Object.hasOwn(stories, id) ? 'denis' : 'dmitri')
  const parts = (line) => sentences(spokenLine(line)).forEach(add)
  add(firstLine(id))
  for (const field of Object.values(coaching[id])) parts(joinSentences(field))
  if (Object.hasOwn(stories, id)) {
    for (const [i, s] of stories[id].entries()) {
      const p = fresh(i)
      for (const level of ['normal', 'guided', 'challenge']) {
        const options = arrangement(s, p, level, i)
        const line = promptLine(id, s, p, options, s.hint).line
        parts(line)
        if (s.kind === 'recall')
          parts(promptLine(id, s, { ...p, hidden: true }, options, s.hint).line)
      }
      if (s.kind === 'grid')
        for (let k = 0; k < 9; k++) parts('Сейчас ' + spot(k) + '. Цель — ' + spot(+s.cue[1]) + '.')
      for (const option of s.tiles.concat(...(s.pages ?? [])))
        parts(joinSentences(sayToken(id, option)))
      if (s.kind === 'match' || s.pages)
        for (const option of s.cue) parts(joinSentences('Сейчас — ' + sayToken(id, option, true)))
      parts(s.hint)
      parts(joinSentences(s.hint))
    }
  } else {
    const scenes = id === 'harvest' ? harvest.scenes : adventures[id].scenes
    for (const [i, s] of scenes.entries()) {
      parts(classicLine(id, s.title, s.text, i === 0))
      parts(joinSentences(s.praise))
      parts(s.hint)
      if (id === 'harvest') {
        const reaction = s.kind === 'intro' || s.kind === 'end' ? s.praise : s.hint
        add('Лучик: ' + reaction)
        take('course-' + id, 'Тоша: ' + reaction, 'denis')
        if (s.kind === 'sort') for (const key of s.items) parts(produce[key] + '.')
      } else {
        for (const field of [s.praise, s.hint]) take('course-' + id, 'Тоша. ' + field, 'denis')
        for (const [j, o] of (s.prompt ?? []).entries())
          parts(
            joinSentences(
              'cue' in o
                ? o.cue
                : 'word' in o
                  ? 'Слово «' + o.word.toLowerCase() + '». Выбери первую букву.'
                  : 'Полка ' + (j + 1) + '. Сколько игрушек?',
            ),
          )
        for (const a of s.animals ?? [])
          parts(symbols[a] + '. Где ' + (a === 'bird' ? 'его' : 'её') + ' дом?')
      }
    }
  }
}
// New packs come last so previously recorded offsets remain stable.
for (const { games } of Object.values(shortGames)) {
  for (const game of games) {
    take('steps', game.prompt)
    take('steps', game.hint)
  }
}
for (const line of ['Рыбка у звезды!', 'Готово!', 'Получилось!']) take('steps', line)
for (const { models, prefix } of copybooks)
  for (const model of models) take('writing', watchCue(prefix, model))
for (const line of [airCue, paperCue, gardenCue]) take('writing', line)
for (const { games } of Object.values(storyRoutes)) {
  for (const game of games) {
    take('tales', game.prompt)
    take('tales', game.hint)
  }
}
for (const { games } of [...Object.values(shortGames), ...Object.values(storyRoutes)]) {
  for (const game of games) {
    if (game.kind === 'choice' || game.kind === 'make') continue
    const moves = game.kind === 'path' || game.kind === 'pairs' ? game.options : game.target
    for (const value of moves) take('coach', moveLine(game, value))
  }
}
for (const [world, film] of Object.entries(cartoons))
  for (const line of film.script) take('cartoons', line, world === 'transport' ? 'denis' : 'dmitri')
for (const [world, { first, second }] of Object.entries(duets)) {
  for (const a of Object.keys(first.replies))
    for (const b of Object.keys(second.replies))
      for (const { who, text, request } of dialogue(world, [a, b])) {
        const voice = secondVoice(who) ? 'denis' : 'dmitri'
        take('duets', text, voice)
        if (request?.hint) take('duets', request.hint, voice)
      }
}
const result = [...lines.values()]
writeFileSync(process.argv[2], JSON.stringify(result, null, 2))
console.log(
  result.length,
  'реплик, знаков',
  result.reduce((n, v) => n + v.text.length, 0),
)
