// Walk the real demo UI against a clean synthetic journal, with keyboard controls
// and a local voice spy. It checks what the player submits, not acoustic quality.
import { withDemo } from './demo.mjs'
import { library, heroes, worlds, subjects } from '../../content/lessons/library.ts'
import { stories } from '../../content/lessons/stories.ts'
import { adventures, symbols } from '../../content/lessons/adventures.ts'
import { harvest } from '../../content/lessons/harvest.ts'
import { coaching } from '../../content/lessons/coaching.ts'
import { firstLine, spot } from '../../content/lessons/lessonLines.ts'
import { toys } from '../../packages/contracts/scenery.ts'
import { program } from '../../packages/lesson-engine/pilot.ts'
import { course } from '../../packages/lesson-engine/engine.ts'
import { spokenLine } from '../../packages/lesson-engine/spoken.ts'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const out = resolve(process.env.MM_COURSE_OUT || 'test-results/course11')
const subset = process.env.MM_LESSONS?.split(' ').filter(Boolean)
const changes = new Set([
  'harvest',
  'shapes',
  'letters',
  'counting',
  'reef',
  'jetty',
  'measure',
  'banquet',
  'together',
  'story',
  'vowels',
  'names',
  'dots',
  'trail',
  'both',
  'editor',
  'mosaic',
  'bridges',
  'table',
  'scale',
  'hands',
  'echo',
  'matrix',
])
const list = subset
  ? subset.map((id) => {
      const found = library.find((l) => l.id === id)
      assert(found, id)
      return found
    })
  : library
const results = []
const errors = []

function inspect() {
  const failures = []
  const viewport = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > viewport + 1) failures.push('window overflow')
  for (const e of document.querySelectorAll(
    '.mm-lesson .pi-choices button,.mm-paper .mm-line button,.pi-trail button,.mm-model,.pi-cue,.pi-choices .pi-beads',
  )) {
    const { width, height, left, right } = e.getBoundingClientRect()
    if (width < 1 || height < 1 || left < -1 || right > viewport + 1)
      failures.push('bounds ' + e.tagName)
    // Accepted choices have a tick intentionally hanging over the outside corner.
    // Measure every text run and non-positioned picture independently of that tick.
    for (const child of e.childNodes) {
      if (child.nodeType === 1 && getComputedStyle(child).position === 'absolute') continue
      const range = document.createRange()
      range.selectNode(child)
      if ([...range.getClientRects()].some((r) => r.left < left - 2 || r.right > right + 2))
        failures.push('clipped ' + (e.ariaLabel || e.className))
    }
    if (e.matches('button') && (height < 47 || width < 47)) failures.push('touch ' + e.ariaLabel)
  }
  return failures
}

async function lesson(browser, url, { id, title, label, draft, hero, object }) {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push({ id, error: e.message }))
  page.on('console', (m) => {
    if (m.type() === 'error' || /same key|shader error/i.test(m.text()))
      errors.push({ id, error: m.text() })
  })
  await page.addInitScript(() => {
    // Never use the OS voice, speaker or microphone in this synthetic test.
    for (const context of ['school:demo-board-0', 'home:demo-home-0']) {
      localStorage.setItem(
        'mm:preferences:v1:' + context,
        JSON.stringify({ voice: 'course11', secondVoice: 'course11', narrate: false }),
      )
    }
    window.course11Lines = []
    window.course11Voices = []
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(text) {
          this.text = text
        }
      },
    })
    Object.defineProperties(speechSynthesis, {
      getVoices: {
        value: () =>
          ['course11', 'tosha11'].map((id) => ({
            voiceURI: id,
            name: id,
            lang: 'ru-RU',
            localService: true,
          })),
      },
      speak: {
        value: (s) => {
          window.course11Lines.push(s.text)
          window.course11Voices.push(s.voice.voiceURI)
          s.onstart?.()
          queueMicrotask(() => s.onend?.())
        },
      },
      cancel: { value: () => {} },
    })
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tap = async (...names) => {
    for (const name of names) await button(name).tap()
  }
  const shot = (name) =>
    page.screenshot({ path: resolve(out, id + '-' + name + '.jpg'), quality: 85, fullPage: true })
  const record = { id, school: 0, home: 0, actions: 0, spoken: 0, layouts: 0, rejected: 0 }
  const original = id === 'harvest'
  const play = async (home) => {
    const mode = home ? 'home' : 'school'
    const route = original
      ? course(harvest, home)
      : draft
        ? program(stories[id], home)
        : adventures[id].scenes.slice(0, home ? adventures[id].homeCount : undefined)
    const model = page.locator('[data-example-for="' + id + '"]')
    await model.waitFor()
    assert((await model.textContent()).includes(coaching[id].rule), id)
    assert((await model.textContent()).includes(coaching[id].example), id)
    assert.equal(
      await page.locator('.mm-track').getAttribute('aria-valuemax'),
      String(route.length),
    )
    await page.evaluate(() => document.fonts.ready)
    if (draft) {
      const image = page.locator('.pilot-world img').last()
      const src = await image.getAttribute('src')
      if (src.startsWith('data:')) {
        const data = readFileSync('art/posters/toys/' + object + '.webp').toString('base64')
        assert(src.endsWith(data), id + ' ' + object)
      } else assert(src.includes('/' + object + '-'), id + ' ' + object)
      if (hero === 'tosha') {
        await tap('Пауза и настройки')
        const second = page.getByRole('combobox', { name: 'Голос Тоши', exact: true })
        await second.selectOption('tosha11')
        await tap('Продолжить')
      }
    }
    for (const [i, step] of route.entries()) {
      const last = i === route.length - 1
      const next = last ? 'Завершить' : 'Дальше'
      const take = async (label) => {
        const failures = await page.evaluate(inspect)
        if (failures.length) errors.push({ id, mode, i, label, failures })
        record.layouts++
        if (
          failures.length ||
          (changes.has(id) && (!i || last || ['trail', 'both', 'measure'].includes(id)))
        )
          await shot(mode + '-' + i + '-' + label)
      }
      assert.equal(await page.locator('.mm-track').getAttribute('aria-valuenow'), String(i + 1), id)
      if (original ? 'items' in step : true) assert(await button(next).isDisabled(), id)
      await take('before')
      if (!i) {
        await tap('Помоги мне')
        const feedback = page.locator(
          '.farm-prompt [role=status],.workshop-note [role=status],.pi-feedback',
        )
        assert((await feedback.textContent()).includes(step.hint), id)
        await button('Повторить инструкцию').press('Enter')
        await page.waitForFunction(() => window.course11Lines.length > 0)
        assert.equal(
          await page.evaluate(() => window.course11Lines.at(-1)),
          spokenLine(firstLine(id)),
          id,
        )
        if (!original && !draft)
          assert.equal(await page.locator('.mm-task').textContent(), step.text, id)
        assert.equal(
          await page.evaluate(() => window.course11Voices.at(-1)),
          draft && hero === 'tosha' ? 'tosha11' : 'course11',
          id,
        )
        record.spoken++
      }
      if (original && 'items' in step) {
        const choices =
          step.kind === 'sort'
            ? step.answers.map((index) => step.groups[index])
            : step.kind === 'pair'
              ? ['Груша 3', 'Груша 1']
              : step.kind === 'count'
                ? ['Яблоко 2', 'Яблоко 1', 'Яблоко 3']
                : [step.answer === 'red' ? 'Красное яблоко' : 'Морковь']
        if (step.kind === 'pair') {
          await tap('Красное яблоко')
          assert.equal(await page.locator('[data-fruit][aria-pressed=true]').count(), 0)
          assert(await button(next).isDisabled())
          record.rejected++
        }
        await tap(...choices)
        record.actions += choices.length
      } else if (draft) {
        if (step.kind === 'recall') {
          await tap('Спрятать образец')
          assert.equal(
            await page.locator('.pi-cue [data-token]:not([data-token=""])').count(),
            0,
            id,
          )
          assert.equal(await model.count(), 0, id)
          await take('recall')
        }
        if (!i) {
          const incorrect = step.tiles.find((t) =>
            step.kind === 'set' ? !step.answers.includes(t) : t !== step.answers[0],
          )
          assert(incorrect, id)
          await page.locator('[data-choice=' + JSON.stringify(incorrect) + ']').tap()
          assert(await button(next).isDisabled(), id)
          assert(
            (await page.locator('.pi-feedback').textContent()).includes('Попробуем ещё раз.'),
            id,
          )
          assert.equal(await page.locator('.pi-card h1').textContent(), step.task, id)
          record.rejected++
        }
        const choices = step.answers.length
          ? home && step.kind === 'set'
            ? step.answers.toReversed()
            : step.answers
          : (step.pages?.map((options) => options.at(home ? -1 : 0)) ??
            Array(step.slots).fill(step.tiles.at(home ? -1 : 0)))
        for (const [index, value] of choices.entries()) {
          const target =
            id === 'trail' && step.kind === 'grid' && !home
              ? '[data-marker="' + (index + 1) + '"]'
              : '[data-choice=' + JSON.stringify(value) + ']'
          await page.locator(target).tap()
          record.actions++
        }
      } else if (!original) {
        if (!i) {
          const incorrect = step.options.find((key) => key !== step.solution[0])
          await tap(symbols[incorrect])
          assert(await button(next).isDisabled(), id)
          assert(
            (await page.locator('.workshop-note [role=status]').textContent()).includes(
              'Попробуем ещё раз.',
            ),
            id,
          )
          assert.equal(await page.locator('.mm-task').textContent(), step.text, id)
          record.rejected++
        }
        const choices = step.openChoice ? [step.options[home ? 0 : 2]] : step.solution
        await tap(...choices.map((key) => symbols[key]))
        record.actions += choices.length
      }
      assert(await button(next).isEnabled(), id + ' ' + mode + ' ' + i)
      if (last) {
        const review = page.locator('[data-review="' + mode + '"]')
        await review.waitFor()
        assert(
          (await review.textContent()).includes(home ? coaching[id].home : coaching[id].recap),
          id,
        )
      }
      await take('after')
      await tap(next)
      record[mode]++
    }
  }
  try {
    await page.goto(url)
    await page.getByRole('button', { name: /^Учитель/ }).tap()
    await page.getByRole('searchbox', { name: 'Поиск уроков' }).fill(title)
    await tap(label)
    await page.getByText('Открыть урок').tap()
    await tap('Начать урок')
    await play(false)
    await tap('Открыть кабинет', 'Назначить на дом', 'Сменить роль')
    await page.reload()
    await page.getByRole('button', { name: /^Родитель/ }).tap()
    await page.setViewportSize({ width: 360, height: 800 })
    await page.getByText('Начать дома').tap()
    await play(true)
    await page.getByRole('textbox').fill('42')
    await tap('Вернуться в дневник')
    await page
      .locator('article')
      .filter({ hasText: 'Занятие дома · выполнено' })
      .filter({ hasText: title })
      .waitFor()
    results.push(record)
  } catch (e) {
    await shot('error')
    console.error(id, record, e.message)
    throw e
  } finally {
    await page.close()
  }
}

async function walk() {
  mkdirSync(out, { recursive: true })
  await withDemo(
    async (browser, url) => {
      for (const item of list) {
        await lesson(browser, url, item)
        if (results.length % 10 === 0)
          console.log('Проверено', results.length, 'ошибок', errors.length)
        writeFileSync(
          resolve(out, 'walk.json'),
          JSON.stringify({ browser: browser.version(), results, errors }, null, 2) + '\n',
        )
      }
      console.log(
        JSON.stringify({
          browser: browser.version(),
          lessons: results.length,
          ...Object.fromEntries(
            ['school', 'home', 'actions', 'spoken', 'layouts', 'rejected'].map((key) => [
              key,
              results.reduce((sum, r) => sum + r[key], 0),
            ]),
          ),
          errors: errors.length,
        }),
      )
      assert.deepEqual(errors, [])
    },
    undefined,
    process.env.MM_DIST,
    5235,
  )
}

// Each distinction and each finding is authored individually. The workshop
// inventory and the answer/hint tables are always rebuilt from live sources.
const location = resolve('docs/review11/course')
const mechanics = {
  pick: 'Один ответ',
  match: 'Пары по очереди',
  set: 'Набор в любом порядке',
  sequence: 'По порядку',
  recall: 'По памяти',
  design: 'Своя композиция',
  open: 'Свободный выбор',
  grid: 'Команды на сетке',
  intro: 'Знакомство',
  end: 'Завершение',
  break: 'Отдых по желанию',
  choose: 'Выбор предмета',
  count: 'Сбор по одному',
  sort: 'Сортировка',
  pair: 'Пара картинок',
}
const levels = { 1: 'Базовый', 2: 'Составной', 3: 'С дополнительной опорой' }
const produce = {
  red: 'красное яблоко',
  green: 'зелёное яблоко',
  gold: 'жёлтое яблоко',
  pear: 'груша',
  carrot: 'морковь',
  cucumber: 'огурец',
}
const follow = (arr) => arr.join(' → ')
const variants = (arr) => arr.join(' / ')
const row = (mode, task, cue, answer, hint, slots, choices) => ({
  mechanics: mode,
  task,
  cue,
  answer,
  hint,
  actions: slots,
  options: choices,
})
function harvestRow(s) {
  const fruits = 'items' in s ? s.items.map((item) => produce[item]) : []
  const answer =
    s.kind === 'choose'
      ? produce[s.answer]
      : s.kind === 'sort'
        ? follow(s.answers.map((i) => s.groups[i]))
        : s.kind === 'count'
          ? 'Три разных яблока, по одному в любом порядке'
          : s.kind === 'pair'
            ? 'Две груши на местах 1 и 3 в любом порядке'
            : 'Без проверки ответа'
  const n = s.kind === 'choose' ? 1 : s.kind === 'pair' ? 2 : fruits.length
  return row(
    mechanics[s.kind],
    s.title + ' · ' + s.text,
    variants(fruits),
    answer,
    s.hint,
    n,
    s.kind === 'sort' ? s.groups : fruits,
  )
}
function classicRow(id, s) {
  const kind = {
    shapes: s.part ? 'Сборка ракеты' : 'Продолжение узора',
    habitats: 'Животное и дом',
    letters: 'Начальная буква',
    counting: 'Счёт игрушек',
    emotions: s.openChoice ? 'Свободная поддержка' : 'Чувство или просьба',
    routine: 'Сборы по погоде',
    compare: 'Сравнение следов',
    travel: 'Подбор транспорта',
    market: 'Кошелёк с монетами',
    seasons: 'Приметы и порядок сезонов',
    palette: 'Смешивание красок',
    reef: 'Слова о положении',
  }[id]
  const cue =
    s.pattern || s.animals
      ? follow((s.pattern || s.animals).map((key) => symbols[key]))
      : (s.prompt ?? [])
          .map((item) => {
            if ('word' in item) return item.word
            if ('toy' in item)
              return { ball: 'Мячи', duck: 'Утки', car: 'Машинки' }[item.toy] + ' × ' + item.amount
            if ('compare' in item)
              return (
                (s.prompt.length > 1 ? item.cue + ' ' : '') +
                (item.compare === 'size' ? 'Размеры' : 'Число следов') +
                ' слева и справа — ' +
                item.left +
                ' / ' +
                item.right
              )
            return item.cue
          })
          .join(' · ')
  const options = s.options.map((key) => symbols[key])
  const answer = s.openChoice
    ? 'Любой вариант · ' + variants(options)
    : follow(s.solution.map((key) => symbols[key]))
  return row(
    kind,
    s.title +
      (cue === s.text || (s.prompt?.length > 1 && 'cue' in s.prompt[0]) ? '' : ' · ' + s.text),
    cue,
    answer,
    s.hint,
    s.openChoice ? 1 : s.solution.length,
    options,
  )
}
function pilotRow(id, s) {
  const kind = id === 'trail' && s.kind === 'grid' ? 'Касание меток или стрелки' : mechanics[s.kind]
  const answer =
    s.kind === 'set'
      ? s.answers.join(' + ') + ' (любой порядок)'
      : s.pages
        ? follow(s.pages.map((page) => '(' + variants(page) + ')'))
        : s.answers.length
          ? follow(s.answers)
          : (s.slots === 1
              ? 'Любой вариант'
              : s.slots + (s.slots < 5 ? ' позиции' : ' позиций') + ', повторы допустимы') +
            ' · ' +
            variants(s.tiles)
  const cue = s.kind === 'grid' ? spot(+s.cue[0]) + ' → ' + spot(+s.cue[1]) : variants(s.cue)
  return row(kind, s.task, cue, answer, s.hint, s.slots, s.tiles)
}
const signature = (l) => {
  if (l.draft)
    return stories[l.id].map((s) => [s.kind, s.slots, s.tiles.length].join('.')).join('/')
  if (l.id === 'harvest') return harvest.scenes.map((s) => s.kind).join('/')
  return adventures[l.id].scenes
    .map((s) => [s.openChoice ? 'open' : 'picture', s.solution.length, s.options.length].join('.'))
    .join('/')
}
const teachingMethods = 'С опорой на образец / Обычная / Самостоятельно'
function catalog() {
  const records = new Map(
    readFileSync(resolve(location, 'editorial.tsv'), 'utf8')
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => {
        const [id, ...fields] = line.split('\t')
        return [id, fields]
      }),
  )
  assert.equal(records.size, library.length)
  const result = library.map((l) => {
    const { id, title, subject, hero, worldId, draft } = l
    const [level, closest, distinction, issues, observation, goal] = records.get(id)
    assert(
      levels[level] && closest !== id && records.has(closest) && observation && distinction,
      id,
    )
    const scenes =
      id === 'harvest'
        ? harvest.scenes.map(harvestRow)
        : draft
          ? stories[id].map((s) => pilotRow(id, s))
          : adventures[id].scenes.map((s) => classicRow(id, s))
    const school = scenes.map((_, index) => index + 1)
    const home =
      id === 'harvest'
        ? harvest.home
        : draft
          ? school.slice(0, program(stories[id], true).length)
          : school.slice(0, adventures[id].homeCount)
    const count = (route) => ({
      scenes: route,
      tasks: route.filter((n) => scenes[n - 1].actions > 0).length,
      actions: route.reduce((sum, n) => sum + scenes[n - 1].actions, 0),
    })
    const guide = draft
      ? heroes[hero]
      : ['harvest', 'shapes', 'market', 'travel'].includes(id)
        ? 'Лучик и Тоша'
        : 'Лучик'
    const equivalents = library
      .filter((other) => other.id !== id && signature(l) === signature(other))
      .map((other) => other.id)
    return {
      id,
      title,
      subject,
      goal: goal === '-' ? l.description : goal,
      mechanics: [...new Set(scenes.map((s) => s.mechanics))],
      character: heroes[hero],
      guide,
      environment: worlds[worldId],
      background: l.world,
      object: toys[l.object],
      school: count(school),
      home: count(home),
      difficulty: levels[level],
      modes: teachingMethods,
      narration: {
        language: 'ru-RU',
        voice: draft && hero === 'tosha' ? 'Голос Тоши' : 'Основной голос',
        first: firstLine(id),
      },
      uniqueness: { closest, distinction, equivalents },
      issues: [...issues.split(','), '03', ...(draft ? ['04'] : [])].sort().map((n) => 'LES-' + n),
      observation,
      draft,
      rule: coaching[id].rule,
      example: coaching[id].example,
      recap: coaching[id].recap,
      transfer: coaching[id].home,
      scenes,
    }
  })
  return result
}
function renderLesson(r) {
  const title = library.find((l) => l.id === r.uniqueness.closest).title
  const rows = r.scenes
    .map(
      (s, i) =>
        '| ' +
        (i + 1) +
        ' | ' +
        s.mechanics +
        ' | ' +
        s.task +
        (s.cue ? ' **·** ' + s.cue : '') +
        ' | ' +
        s.answer +
        ' | ' +
        s.hint +
        ' |',
    )
    .join('\n')
  const related = r.uniqueness.equivalents.length
    ? ' Порядок заданий и число вариантов совпадают с уроками ' +
      r.uniqueness.equivalents.join(', ') +
      '.'
    : ''
  const route = (v) =>
    'Сцены ' + v.scenes.join(', ') + '. Заданий — ' + v.tasks + ', действий — ' + v.actions + '.'
  return [
    '## ' + r.id + ' · ' + r.title,
    '',
    '**' +
      r.subject +
      '** · ' +
      (r.draft ? 'Черновик' : 'Исходный курс') +
      ' · ' +
      r.environment +
      (r.environment !== r.background ? ' · ' + r.background : ''),
    '',
    '**Цель.** ' + r.goal,
    '',
    '**Персонаж каталога** — ' +
      r.character +
      '. **Ведущие в 3D** — ' +
      r.guide +
      '. **Предмет каталога** — ' +
      r.object +
      '.',
    '',
    '**Уровень сложности** — ' + r.difficulty.toLocaleLowerCase('ru') + '. ' + r.modes + '.',
    '',
    '**Объяснение и пример.** ' + r.rule + ' ' + r.example,
    '',
    '**Класс.** ' + route(r.school) + ' ' + r.recap,
    '',
    '**Дом.** ' + route(r.home) + ' ' + r.transfer,
    '',
    '| № | Механика | Задание и опора | Верный ответ или допустимый выбор | Подсказка |',
    '| --- | --- | --- | --- | --- |',
    rows,
    '',
    '**Озвучивание** · ' +
      r.narration.language +
      ' · ' +
      r.narration.voice +
      '. Первая реплика до нормализации текста приведена в [реестре](registry.json).',
    '',
    '**Отличие от «' +
      title +
      '»** (' +
      r.uniqueness.closest +
      '). ' +
      r.uniqueness.distinction +
      related,
    '',
    '**Что проверили и изменили** (' + r.issues.join(', ') + '). ' + r.observation,
  ].join('\n')
}
// Report shared evidence separately from equivalent screen structure. Two
// different rules may yield the same ordered answers by coincidence.
function repeatedSteps() {
  const all = Object.entries(stories).flatMap(([id, steps]) =>
    steps.map((step, i) => ({ id, n: i + 1, step })),
  )
  const repeated = (rows, get) =>
    Object.values(Object.groupBy(rows, (r) => JSON.stringify(get(r.step))))
      .filter((group) => new Set(group.map((r) => r.id)).size > 1)
      .map((group) => group.map(({ id, n }) => id + '#' + n))
  return {
    cue: repeated(all, (s) => s.cue),
    task: repeated(all, (s) => s.task),
    choicesAndCue: repeated(all, (s) => [s.cue, s.answers, s.tiles.toSorted()]),
    multiAnswer: repeated(
      all.filter((r) => r.step.answers.length > 1),
      (s) => s.answers,
    ),
  }
}

function register(write) {
  const rows = catalog()
  const put = (name, content) => {
    const path = resolve(location, name)
    if (write) writeFileSync(path, content)
    else
      assert.equal(readFileSync(path, 'utf8').replace(/\r\n/g, '\n'), content, 'Обновите ' + name)
  }
  put('registry.json', JSON.stringify(rows, null, 2) + '\n')
  for (const [label, subject] of Object.entries(subjects)) {
    const chapters = rows.filter((r) => r.subject === subject)
    put(
      label + '.md',
      '# ' +
        subject +
        ' · ' +
        chapters.length +
        '\n\n[Реестр и методика](../../LESSONS_11.md) · [Все варианты ответов](registry.json)\n\n' +
        chapters.map(renderLesson).join('\n\n') +
        '\n',
    )
  }
  const totals = (mode) =>
    Object.fromEntries(
      ['scenes', 'tasks', 'actions'].map((key) => [
        key,
        rows.reduce((sum, r) => sum + (key === 'scenes' ? r[mode].scenes.length : r[mode][key]), 0),
      ]),
    )
  console.log(
    JSON.stringify({
      records: rows.length,
      pairs: (rows.length * (rows.length - 1)) / 2,
      matchingPairs: rows.reduce((n, r) => n + r.uniqueness.equivalents.length, 0) / 2,
      repeatedDraftSteps: repeatedSteps(),
      school: totals('school'),
      home: totals('home'),
      sameShape: Object.values(Object.groupBy(library, signature))
        .filter((g) => g.length > 1)
        .map((g) => g.map((l) => l.id)),
    }),
  )
}

if (process.argv.includes('--write')) register(true)
else if (process.argv.includes('--check')) register(false)
else await walk()
