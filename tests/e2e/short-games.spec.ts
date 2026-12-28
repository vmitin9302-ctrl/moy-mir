import { test, expect, type Page } from '@playwright/test'
import { packs, guideSteps, completeGame } from '../../content/lessons/shortGames'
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
