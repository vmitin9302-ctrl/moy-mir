import { test, expect, type Page } from '@playwright/test'
import { packs, shortRoutes, guideSteps, completeGame } from '../../content/lessons/shortGames'
const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
test('Без WebGL · все 96 заданий по шагам, завершение серий и возврат', async ({ page }) => {
  test.setTimeout(145000)
  const issues: string[] = []
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('request', (request) => {
    if (/\.(glb|gltf)(?:$|\?)/.test(request.url())) issues.push(request.url())
  })
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, ...args: unknown[]) {
        if (kind.includes('webgl')) {
          document.body.dataset.tried3d = '1'
          throw Error('WebGL')
        }
        return Reflect.apply(get, this, [kind, ...args])
      },
    })
  })
  await page.goto('/')
  await tap(page, 'Игры по шагам')
  await expect(page.locator('.sg-shelf button')).toHaveCount(12)
  for (const [i, set] of Object.values(packs).entries()) {
    await page.setViewportSize(i % 2 ? { width: 390, height: 844 } : { width: 1366, height: 768 })
    await tap(page, set.name)
    for (const [j, g] of set.games.entries()) {
      await expect(page.locator('.sg-work h1')).toHaveText(g.prompt)
      await expect(page.locator('[aria-current=step]')).toHaveText(String(j + 1))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        page.viewportSize()!.width,
      )
      const answers: string[] = []
      if (g.kind === 'memory') {
        await tap(page, 'Закрыть образец')
        await expect(page.locator('.sg-cue')).toHaveAttribute('aria-label', 'Образец закрыт')
      }
      while (!completeGame(g, answers)) {
        const value = guideSteps(g, answers)[0]
        await page.locator('[data-option=' + JSON.stringify(value) + ']').click()
        answers.push(value)
        expect(answers.length).toBeLessThan(10)
      }
      await expect(page.locator('.sg-feedback')).toHaveAttribute('data-done', 'true')
      await tap(page, j === 7 ? 'Завершить' : 'Дальше')
    }
    await expect(page.getByRole('heading', { name: 'Конец игры' })).toBeVisible()
    await tap(page, 'Выбрать игру')
  }
  await tap(page, 'Назад')
  await expect(page.locator('.sg')).toHaveCount(0)
  expect(issues).toEqual([])
  expect(await page.evaluate(() => document.body.dataset.tried3d)).toBeUndefined()
})
test('С карты · помощь, пауза, меньше вариантов, пропуск, нет оценки отказа', async ({ page }) => {
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await tap(page, 'Весёлая ферма')
  await tap(page, 'Игры по шагам · 8 заданий')
  await tap(page, 'Груша')
  await expect(page.getByRole('status')).toContainText('Можно попробовать')
  await tap(page, 'Подсказка')
  await expect(page.locator('[data-hint=true]')).toHaveAttribute('data-option', 'apple')
  await tap(page, 'Пропустить')
  await tap(page, 'Пауза')
  await page.getByLabel('Без анимации').check()
  await page.getByLabel('Два варианта', { exact: false }).check()
  await tap(page, 'Продолжить')
  await expect(page.locator('.sg-card')).toHaveCount(2)
  await expect(page.locator('canvas')).toHaveCount(0)
  await tap(page, 'Карточки общения')
  await tap(page, 'Закрыть карточки')
  await tap(page, 'Продолжить')
  await tap(page, 'Все игры')
  await tap(page, 'Я могу сказать')
  await tap(page, 'Шаг 8')
  await expect(page.locator('.sg-card')).toHaveCount(4)
  await tap(page, 'Я не хочу отвечать')
  await expect(page.locator('.sg-feedback')).toHaveText('Я не хочу отвечать')
  await tap(page, 'Заново')
  await tap(page, 'Я радуюсь')
  await tap(page, 'Завершить')
  await tap(page, 'Выбрать игру')
  await tap(page, 'Назад')
  await expect(page.locator('.arch-place')).toHaveCount(12)
})
test('Игры без сети, отмена хода и режим без движения', async ({ page, context }) => {
  test.skip(!process.env.PREVIEW)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    document.addEventListener(
      'playing',
      () => (document.documentElement.dataset.offlineAudio = '1'),
      true,
    )
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('playing', () => (document.documentElement.dataset.offlineAudio = '1'), {
        once: true,
      })
      return play.call(this)
    }
  })
  await page.reload()
  await tap(page, 'Игры по шагам')
  await tap(page, 'Рыбка и звезда')
  await expect(page.locator('canvas')).toHaveCount(0)
  await tap(page, 'Слушать')
  await expect(page.locator('html')).toHaveAttribute('data-offline-audio', '1')
  await tap(page, 'Вверх')
  await tap(page, 'Подсказка')
  await expect(page.locator('.sg-card[data-hint=true]').first()).toBeVisible()
  await tap(page, 'Отменить шаг')
  await tap(page, 'Вправо')
  await expect(page.getByRole('status')).toHaveText('Рыбка у звезды!')
})

test('По три шага во всех 12 мирах, без движения и с работой ребёнка в конце', async ({ page }) => {
  test.setTimeout(95000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await tap(page, 'Игры по шагам')
  const length = page.getByLabel('Длина игры')
  await expect(length).toHaveValue('8')
  await length.selectOption('3')
  for (const topic of Object.keys(shortRoutes) as (keyof typeof shortRoutes)[]) {
    const pack = packs[topic]
    await tap(page, pack.name)
    await expect(page.locator('.sg-steps button')).toHaveCount(3)
    for (const [step, i] of shortRoutes[topic].entries()) {
      const g = pack.games[i]
      await expect(page.locator('.sg-work h1')).toHaveText(g.prompt)
      await expect(page.locator('.sg-steps [aria-description]')).toHaveCount(step)
      const answers: string[] = []
      while (!completeGame(g, answers)) {
        const value = guideSteps(g, answers)[0]
        await page.locator('[data-option=' + JSON.stringify(value) + ']').click()
        answers.push(value)
        expect(answers.length).toBeLessThan(10)
      }
      await tap(page, step === 2 ? 'Завершить' : 'Дальше')
    }
    await expect(page.locator('.sg-finish h1')).toHaveText('Конец игры')
    await expect(page.locator('canvas')).toHaveCount(0)
    const last = pack.games[shortRoutes[topic][2]]
    await expect(page.locator('.sg-creation .sg-picture')).toHaveCount(
      last.kind === 'make' ? last.length : 0,
    )
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await tap(page, 'Выбрать игру')
    await expect(length).toHaveValue('3')
  }
})
test('Остров · один жест, пропуск без отметки и чистый повтор игры', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'mm:preferences:v1:school:demo-island',
      JSON.stringify({ quality: 'high', effects: true }),
    ),
  )
  await page.goto('/')
  await tap(page, 'Остров приключений')
  await tap(page, 'Весёлая ферма')
  const animation = page.locator('.arch-welcome canvas')
  await expect(animation).toBeVisible()
  await expect(animation).toHaveCount(0)
  await expect(page.locator('.arch-welcome img')).toBeVisible()
  await page.getByLabel('Длина игры').selectOption('3')
  await tap(page, 'Игры по шагам · 3 задания')
  await tap(page, 'Пропустить')
  await expect(page.locator('.sg-steps [aria-description]')).toHaveCount(0)
  await tap(page, 'Шаг 1')
  await tap(page, 'Яблоко')
  await tap(page, 'Дальше')
  await expect(page.locator('.sg-steps [aria-description]')).toHaveCount(1)
  await tap(page, 'Пропустить')
  await tap(page, 'Пропустить')
  await expect(page.locator('.sg-creation')).toHaveCount(0)
  await tap(page, 'Сыграть ещё')
  await expect(page.locator('[aria-current=step]')).toHaveText('1')
  await expect(page.locator('.sg-steps [aria-description]')).toHaveCount(0)
  await tap(page, 'Все игры')
  await page.getByLabel('Длина игры').selectOption('8')
  await tap(page, 'Пикник Лучика')
  await expect(page.locator('.sg-steps button')).toHaveCount(8)
})
test('Рыбка · направление, быстрый ход, отмена, сброс и остановка движения', async ({ page }) => {
  await page.goto('/')
  await tap(page, 'Игры по шагам')
  await tap(page, 'Рыбка и звезда')
  const fish = page.locator('.sg-fish')
  await expect(fish).toHaveCSS('animation-name', 'none')
  await tap(page, 'Вверх')
  await expect(fish).toHaveAttribute('data-swim', 'up')
  await expect(fish).toHaveCSS('animation-name', 'sg-glide')
  await tap(page, 'Вправо')
  await expect(fish).toHaveAttribute('data-swim', 'right')
  await tap(page, 'Отменить шаг')
  await expect(fish).toHaveAttribute('data-swim', 'left')
  await tap(page, 'Заново')
  await expect(fish).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap(page, 'Вправо')
  await expect(fish).toHaveCSS('animation-name', 'none')
  await expect(page.getByRole('status')).toHaveText('Рыбка у звезды!')
})
