import { mkdirSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { withDemo } from './demo.mjs'
import { library, worlds } from '../../content/lessons/library.ts'
const rehearsal = process.argv.includes('--rehearse')

// Film the entire application, including accessible DOM controls. Match the
// real-time Chrome frames to their time of display without interpolating poses.
const viewport = { width: 1600, height: 900 }
const directory = 'test-results/showcase'
mkdirSync(directory, { recursive: true })
await withDemo(async (browser, url) => {
  const page = await browser.newPage({ viewport, serviceWorkers: 'block', deviceScaleFactor: 1 })
  page.setDefaultTimeout(12500)
  const session = await page.context().newCDPSession(page)
  const wait = (ms) => page.waitForTimeout(rehearsal ? Math.min(ms, 230) : ms)
  const tap = async (name, ms = 750) => {
    await page.getByRole('button', { name, exact: typeof name === 'string' }).click()
    await page.mouse.move(1, 1)
    await wait(ms)
  }
  const frames = []
  let rolling = false,
    first = 0,
    clock = 0
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    void session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    if (!rolling) return
    const t = performance.now() - first + clock
    const name = String(frames.length).padStart(5, '0') + '.jpg'
    if (frames.length && t - frames.at(-1).t < 27) return
    writeFileSync(directory + '/' + name, Buffer.from(data, 'base64'))
    frames.push({ name, t })
  })
  const take = async (label, action) => {
    console.log((clock / 1000).toFixed(2), label)
    if (rehearsal) {
      await action()
      return
    }
    first = performance.now()
    rolling = true
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 95,
      maxWidth: viewport.width,
      maxHeight: viewport.height,
      everyNthFrame: 1,
    })
    await action()
    rolling = false
    clock += performance.now() - first
    await session.send('Page.stopScreencast')
  }
  const enter = async (place, title, draft = false) => {
    await tap('Пауза и настройки', 100)
    await tap('Выйти из урока', 200)
    await tap(place, 120)
    await tap(title, 100)
    if (title !== 'Театр героев')
      await page.waitForSelector(
        draft ? '.pilot-world[data-live=true]' : '.adventure-stage[data-live=true]',
      )
  }
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await wait(400)
  await take('Знакомство', async () => {
    await wait(1680)
  })
  await tap(/^Учитель/, 300)
  const catalog = page.getByRole('group', { name: 'Выбор урока' })
  await catalog.scrollIntoViewIfNeeded()
  await take('Поиск среди 100 уроков', async () => {
    await wait(1480)
    await catalog.getByLabel('Направление урока').selectOption('Чтение и буквы')
    await wait(1100)
    await catalog.getByRole('searchbox').pressSequentially('Соня', { delay: 105 })
    await wait(1480)
  })
  await tap('Сменить роль', 250)
  await tap('Остров приключений', 700)
  await page.waitForSelector('.arch-place')
  await take('Двенадцать мест', async () => {
    await wait(1300)
    await page.getByRole('button', { name: 'Весёлая ферма', exact: true }).hover()
    await wait(800)
    await tap('Весёлая ферма', 1150)
  })
  await tap('Поможем Тоше собрать урожай', 0)
  await page.waitForSelector('.farm-world[data-live=true]')
  await take('Знакомство с героями', async () => {
    await wait(2600)
    await tap('Лисёнок Лучик', 1650)
    await tap('Дальше', 2100)
    await tap('Красное яблоко', 1750)
    await tap('Дальше', 950)
    for (const i of [1, 3, 2]) await tap('Яблоко ' + i, 920)
    await wait(1100)
  })
  await enter('Космическая станция', 'Полетим к звёздам')
  await take('Сборка ракеты', async () => {
    const speech = await page.evaluate(() => {
      if (!speechSynthesis.getVoices().some((v) => v.localService && /^ru/i.test(v.lang))) return false
      const speak = speechSynthesis.speak.bind(speechSynthesis)
      speechSynthesis.speak = (s) => {
        s.volume = 0
        speak(s)
      }
      return true
    })
    if (speech) {
      await tap('Повторить инструкцию', 830)
      const replay = page.getByRole('button', { name: 'Повторить инструкцию', exact: true })
      await replay.waitFor()
      await tap('Трактор Тоша', 440)
      await tap('Повторить инструкцию', 830)
      await replay.waitFor()
    } else await wait(1140)
    for (const part of ['Круг', 'Квадрат', 'Треугольник']) {
      await tap(part, 1160)
      if (part !== 'Треугольник') await tap('Дальше', 800)
    }
    await wait(660)
  })
  await enter('Страна чисел', 'Сосчитаем игрушки')
  await take('Счёт', async () => {
    await wait(1020)
    await tap('Мяч 1', 680)
    await tap('Мяч 2', 790)
    await tap('Цифра 2', 1200)
  })
  for (const [place, title, choices] of [
    ['Волшебный лес', 'Кто где живёт?', ['Пруд']],
    ['Королевство букв', 'Звуки и буквы', ['Буква М']],
    ['Мир эмоций', 'Как себя чувствует Бип?', ['Радость']],
    ['Дом самостоятельности', 'Собираемся гулять', ['Дождевик', 'Дальше', 'Носки']],
    ['Страна чисел', 'Дино сравнивает следы', ['Наложить следы', 'Как было', 'Слева']],
    ['Город транспорта', 'На чём поедем?', ['Автобус']],
    ['Город профессий', 'Покупки для Плюши', ['Монета 1', 'Монета 2', '2 монеты']],
    ['Волшебный лес', 'Год в Волшебном лесу', ['Зима', 'Дальше', 'Весна']],
  ]) {
    await enter(place, title)
    await take(title, async () => {
      await wait(1150)
      for (const label of choices) await tap(label, 810)
      await wait(740)
    })
  }
  await enter('Мастерская творчества', 'Краски Радуги')
  await take('Мастерская', async () => {
    await wait(1450)
    await tap('Красная краска', 780)
    await tap('Жёлтая краска', 980)
    await tap('Оранжевый', 1400)
  })
  await enter('Подводное царство', 'Где рыбка?')
  await take('Риф', async () => {
    await wait(1250)
    await tap('Показать линию', 980)
    await tap('Над', 1460)
  })
  for (const [id, answers] of [
    ['story', ['Сова']],
    ['matrix', ['1']],
    ['rain', ['Водяной пар']],
    ['echo', ['▲', '●']],
    ['orders', ['→', '→']],
    ['hot', ['Горячий пар']],
    ['hands', ['Открытая ладонь']],
    ['taste', ['Круглое']],
  ]) {
    const lesson = library.find((item) => item.id === id)
    await enter(worlds[lesson.worldId], lesson.title, true)
    await take(lesson.title, async () => {
      await wait(1360)
      if (id === 'story' || id === 'rain') await tap(/^Рассмотреть предмет/, 2140)
      if (id === 'matrix') await tap('Помоги мне', 1470)
      if (id === 'echo') await tap('Спрятать образец', 940)
      for (const a of answers) {
        await page.locator('[data-choice=' + JSON.stringify(a) + ']').click()
        await page.mouse.move(1, 1)
        await wait(790)
      }
      await wait(740)
    })
  }
  await take('Карточки общения', async () => {
    await tap('Пауза и настройки', 830)
    await tap('Карточки общения', 1200)
    await tap('Словарь', 1840)
    await tap('Готовые фразы', 650)
    await tap('Да', 1310)
    await tap('Закрыть карточки', 400)
    await tap('Продолжить', 500)
  })
  await enter('Остров спокойствия', 'Театр героев')
  await page.waitForSelector('.theatre-canvas[data-ready=true]')
  await take('Театр', async () => {
    await tap('Хлопки', 2250)
    await tap('Привет', 2000)
    await tap('Мурчик', 670)
    await page.waitForSelector('.theatre-canvas[data-ready=true]')
    await page.locator('[data-clip]').nth(1).click()
    await wait(1850)
  })
  await tap('Назад', 600)
  await take('Остров приключений', async () => await wait(1850))
  if (rehearsal) return
  const list = frames.map(
    ({ name, t }, i) =>
      "file '" + name + "'\nduration " + (((frames[i + 1]?.t ?? clock) - t) / 1000).toFixed(5),
  )
  list.push("file '" + frames.at(-1).name + "'")
  writeFileSync(directory + '/frames.txt', list.join('\n') + '\n')
  console.log(frames.length, 'frames in', clock / 1000, 'seconds')
  await page.close()
})
