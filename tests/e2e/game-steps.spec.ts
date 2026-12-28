import { test, expect, type Page } from '@playwright/test'
import { storyRoutes } from '../../content/lessons/shortGames'

const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const tile = (page: Page, name: string) => page.locator('[data-option="' + name + '"]')
const hand = (page: Page) => page.locator('.sg-card:has(.sg-hand)')

async function visit(page: Page, world: keyof typeof storyRoutes) {
  await tap(page, 'Игры по шагам')
  await page.getByLabel('Длина игры').selectOption('4')
  await tap(page, storyRoutes[world].name)
}

test('Сборка по шагам · сохраняется незаконченная работа, отмена снимает отметку', async ({
  page,
}) => {
  await page.goto('/')
  await visit(page, 'farm')
  await tap(page, 'Шаг 3')
  await tap(page, 'Подсказка')
  await expect(hand(page)).toHaveAttribute('data-option', 'bun')
  await expect(page.locator('.sg-answer [data-next-slot=true]')).toHaveText('1')
  await tile(page, 'apple').click()
  await expect(hand(page)).toHaveAttribute('data-option', 'bun')
  await tile(page, 'bun').click()
  await expect(hand(page)).toHaveAttribute('data-option', 'cheese')
  await expect(page.getByRole('status')).toContainText('сыр')
  await tap(page, 'Шаг 2')
  await tile(page, '0').click()
  await tap(page, 'Шаг 3')
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(1)
  await expect(hand(page)).toHaveAttribute('data-option', 'cheese')
  await hand(page).click()
  await expect(hand(page)).toHaveAttribute('data-option', 'bun')
  await hand(page).click()
  await expect(hand(page)).toHaveCount(0)
  await tap(page, 'Дальше')
  await expect(page.getByLabel('Шаг 3', { exact: true })).toHaveAttribute(
    'aria-description',
    'Уже выполнено',
  )
  await expect(page.getByRole('button', { name: 'Подсказка' })).toHaveCount(0)
  await tile(page, 'bird').click()
  await tap(page, 'Шаг 3')
  await tap(page, 'Отменить шаг')
  await expect(page.locator('.sg-steps [aria-description]')).toHaveCount(0)
  await tap(page, 'Заново')
  await tap(page, 'Шаг 2')
  await expect(tile(page, '0')).toBeDisabled()
  await tap(page, 'Шаг 4')
  await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(1)
  await tap(page, 'Все игры')
  await tap(page, storyRoutes.farm.name)
  await tap(page, 'Шаг 4')
  await expect(page.locator('.sg-postcard [data-full=true]')).toHaveCount(0)
})

test('С клавиатуры фокус следует за рукой, удержание не решает следующий ход', async ({ page }) => {
  await page.goto('/')
  await visit(page, 'farm')
  await tap(page, 'Шаг 3')
  await page.getByRole('button', { name: 'Подсказка' }).press('Enter')
  await expect(tile(page, 'bun')).toBeFocused()
  await page.keyboard.down('Enter')
  await expect(tile(page, 'cheese')).toBeFocused()
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.locator('.sg-answer [data-full=true]')).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(tile(page, 'bun')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Дальше' })).toBeFocused()
})

test('В подсказке можно выбрать другой верный ход, подсказка следует за рыбкой', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await visit(page, 'sea')
  await tap(page, 'Подсказка')
  await expect(hand(page)).toHaveAttribute('data-option', 'fish')
  await expect(page.locator('.sg-hand')).toHaveCSS('animation-name', 'none')
  await tile(page, 'star').click()
  await expect(hand(page)).toHaveAttribute('data-option', 'fish')
  await tap(page, 'Скрыть')
  await expect(hand(page)).toHaveCount(0)
  await tap(page, 'Шаг 3')
  await tap(page, 'Подсказка')
  await expect(hand(page)).toHaveAttribute('data-option', 'Вверх')
  await tap(page, 'Вправо')
  await expect(hand(page)).toHaveAttribute('data-option', 'Вправо')
  await tap(page, 'Вправо')
  await expect(hand(page)).toHaveAttribute('data-option', 'Вверх')
  await tap(page, 'Шаг 2')
  await tap(page, 'Подсказка')
  await expect(hand(page)).toHaveAttribute('data-option', '0')
  await tile(page, '1').click()
  await expect(hand(page)).toHaveAttribute('data-option', '3')
  await expect(page.getByRole('status')).toHaveText('Открой карточку номер 4.')
  await tap(page, 'Шаг 3')
  await expect(hand(page)).toHaveAttribute('data-option', 'Вверх')
  await tap(page, 'Вверх')
  await tap(page, 'Вверх')
  await expect(page.getByRole('status')).toHaveText('Рыбка у звезды!')
})

test('Озвучка по желанию · одинаковые ходы звучат отдельно, пауза останавливает голос', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    const play = HTMLMediaElement.prototype.play
    let count = 0
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        'playing',
        () => {
          document.documentElement.dataset.heard = String(++count)
        },
        { once: true },
      )
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await visit(page, 'numbers')
  await tap(page, 'Шаг 3')
  await tap(page, 'Подсказка')
  await expect(page.locator('html')).not.toHaveAttribute('data-heard')
  await tap(page, 'Пауза')
  await page.getByLabel('Читать задания и подсказки вслух').check()
  await tap(page, 'Продолжить')
  for (const n of [1, 2, 3]) {
    await expect(page.locator('html')).toHaveAttribute('data-heard', String(n))
    await expect(hand(page)).toHaveAttribute('data-option', 'pear')
    await tile(page, 'pear').click()
  }
  await expect(page.locator('html')).toHaveAttribute('data-heard', '4')
  await tap(page, 'Пауза')
  await expect(page.locator('.sg-controls button').first()).toHaveText('Слушать')
  await page.getByLabel('Читать задания и подсказки вслух').uncheck()
  await tap(page, 'Продолжить')
  await tap(page, 'Дальше')
  await expect(page.locator('html')).toHaveAttribute('data-heard', '4')
})
