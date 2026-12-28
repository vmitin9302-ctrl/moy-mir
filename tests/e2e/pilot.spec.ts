import { expect, test } from '@playwright/test'
import { library } from '../../content/lessons/library'
import { stories } from '../../content/lessons/stories'
import { program } from '../../packages/lesson-engine/pilot'

const sizes = [
  [1366, 768],
  [360, 800],
  [390, 844],
  [768, 1024],
  [1920, 1080],
  [3840, 2160],
]
for (const [idx, l] of library.filter((item) => item.draft).entries()) {
  test('Пилот · ' + l.id + ' · ' + l.title, async ({ page }, info) => {
    test.setTimeout(150_000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (/Shader Error|WebGL: INVALID|two children with the same key/.test(m.text()))
        errors.push(m.text())
    })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    async function click(...names: string[]) {
      for (const name of names) await button(name).click()
    }
    async function play(home: boolean) {
      const lessons = program(stories[l.id], home)
      const player = page.locator('.pilot')
      await expect(player).toHaveAttribute('data-id', l.id)
      const world = player.locator('.pilot-world')
      await expect(world).toHaveAttribute('data-world', l.worldId)
      await expect(world).toHaveAttribute('data-live', String(!home), { timeout: 30000 })
      if (home) await expect(player).toHaveClass(/mm-quiet/)
      const option = (tile: string) => player.locator('[data-choice=' + JSON.stringify(tile) + ']')
      for (const [i, s] of lessons.entries()) {
        const last = i === lessons.length - 1
        const next = last ? 'Завершить' : 'Дальше'
        await expect(player.locator('.pi-stage')).toHaveAttribute('data-step', String(i))
        await expect(button(next)).toBeDisabled()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          page.viewportSize()!.width,
        )
        if (i === 0) {
          await click('Помоги мне')
          await expect(player.getByRole('status')).toContainText(s.hint)
          if (s.kind === 'recall') await click('Спрятать образец')
          await option(
            s.tiles.find((t) => t !== s.answers[0] && (s.kind !== 'set' || !s.answers.includes(t)))!,
          ).click()
          await expect(player.getByRole('status')).toContainText('Попробуем ещё раз')
          await expect(button(next)).toBeDisabled()
          await click('Повторить задание')
          await expect(player.getByRole('status')).not.toContainText('Попробуем ещё раз')
          if (!home && idx === 0) {
            await click('Пауза и настройки')
            await page.getByLabel('Сложность').selectOption('guided')
            await click('Продолжить')
            await expect(player.locator('[data-example="true"]')).toHaveCount(1)
          }
        }
        if (s.kind === 'recall') await click('Спрятать образец')
        const answers = s.answers.length
          ? s.answers
          : (s.pages?.map((page) => page[0]) ?? Array(s.slots).fill(s.tiles[0]))
        for (const a of answers) await option(a).click()
        await expect(button(next)).toBeEnabled()
        if (i === 0) {
          await click('Повторить задание')
          await expect(button(next)).toBeDisabled()
          if (s.kind === 'recall') await click('Спрятать образец')
          for (const a of answers) await option(a).click()
          if (idx < 6 || process.env.MM_CAPTURE_ALL)
            await page.screenshot({
              path: info.outputPath(home ? 'home.png' : 'class.png'),
              fullPage: true,
            })
        }
        await click(next)
      }
    }
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await page.getByRole('button', { name: /^Учитель/ }).click()
    await page.getByRole('searchbox', { name: 'Поиск уроков' }).fill(l.title)
    await click(l.label)
    await page.getByText('Открыть урок').click()
    await click('Начать урок')
    await play(false)
    await click('Открыть кабинет', 'Назначить на дом', 'Сменить роль')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await page.getByRole('button', { name: /^Родитель/ }).click()
    await expect(page.locator('.tile')).toContainText(l.title)
    const [width, height] = sizes[idx < 6 ? idx : 1 + (idx % 3)]
    await page.setViewportSize({ width, height })
    await page.getByText('Начать дома').click()
    await play(true)
    await page.getByRole('textbox').fill('42')
    await click('Вернуться в дневник')
    await expect(page.locator('article').first()).toContainText(l.title)
    await page.reload()
    await page.getByRole('button', { name: /^Родитель/ }).click()
    await expect(page.locator('article').first()).toContainText(l.title)
    expect(errors).toEqual([])
  })
}

test('Пилот · фильтры, управление с клавиатуры и режим доски', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /^Учитель/ }).click()
  const catalog = page.getByRole('group', { name: 'Выбор урока' })
  const cards = catalog.locator('[data-lesson]')
  await expect(cards).toHaveCount(0)
  await catalog.getByRole('button', { name: 'Все уроки' }).click()
  await expect(cards).toHaveCount(100)
  await catalog.getByLabel('Направление урока').selectOption('Безопасность')
  await expect(cards).toHaveCount(6)
  await catalog.getByLabel('Игровой мир').selectOption('forest')
  await expect(cards).toHaveCount(1)
  const field = catalog.getByRole('searchbox')
  await field.fill('неизвестная фраза')
  await expect(cards).toHaveCount(0)
  await catalog.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(cards).toHaveCount(100)
  await field.fill('шуршик находка')
  await cards.first().press('Enter')
  await expect(cards).toHaveCount(0)
  await expect(catalog.getByRole('button', { name: 'Все уроки' })).toBeFocused()
  await catalog.getByRole('button', { name: 'Все уроки' }).click()
  await expect(catalog.locator('[data-lesson=mystery]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await page.getByText('Открыть урок').click()
  const b = (name: string) => page.getByRole('button', { name, exact: true })
  await b('Начать урок').click()
  await expect(page.locator('.pilot')).toHaveAttribute('data-id', 'mystery')
  await b('Пауза и настройки').press('Enter')
  await page.getByLabel('Без анимации', { exact: true }).check()
  await page.getByLabel('Крупный текст').check()
  await page.getByLabel('Режим доски', { exact: true }).check()
  await page.getByLabel('Сложность').selectOption('challenge')
  await b('Продолжить').press('Enter')
  await expect(page.locator('.pilot-world')).toHaveAttribute('data-live', 'false')
  await expect(page.locator('.pilot')).toHaveClass(/mm-quiet/)
  await expect(page.locator('.pilot')).toHaveClass(/mm-large/)
  await b('Плюшевого мишку').press('Space')
  await expect(page.locator('.pi-feedback')).toHaveText('Попробуем ещё раз.')
  await b('Взрослого').press('Enter')
  await expect(b('Дальше')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: info.outputPath('board.png'), fullPage: true })
  await b('Дальше').press('Enter')
  await b('Пауза и настройки').click()
  await b('Начать сначала').click()
  await expect(page.locator('.pi-stage')).toHaveAttribute('data-step', '0')
  await expect(b('Дальше')).toBeDisabled()
  await b('Пауза и настройки').click()
  await b('Выйти из урока').click()
  await expect(b('Открыть кабинет')).toBeVisible()
})
