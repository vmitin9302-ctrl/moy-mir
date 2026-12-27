import { expect, test, type Page } from '@playwright/test'
import {
  dictionary,
  essential,
  phraseStarts,
  phraseActions,
} from '../../packages/contracts/communication'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('Быстрые фразы доступны в любом разделе, при прокрутке и с клавиатуры', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await button(page, 'Остров приключений').click()
  await button(page, 'Позвать взрослого').click()
  const help = page.getByRole('dialog', { name: 'Просьба о помощи' })
  await expect(help.getByRole('status')).toHaveText('Помоги мне, пожалуйста')
  for (const name of essential) {
    await help.getByRole('button', { name, exact: true }).press('Enter')
    await expect(help.getByRole('status')).toHaveText(name)
  }
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)
  if (await button(page, 'Пауза и настройки').isVisible())
    await button(page, 'Пауза и настройки').click()
  await button(page, 'Карточки общения').click()
  await button(page, 'Крупнее').click()
  await button(page, 'Озвучивать карточки').click()
  const dialog = page.getByRole('dialog', { name: 'Быстрые фразы' })
  for (const section of ['Готовые фразы', 'Составить фразу', 'Избранное', 'Словарь']) {
    await button(page, section).click()
    if (section === 'Словарь') await page.getByRole('searchbox').fill('чай')
    await page.locator('.mm-aac').evaluate((p) => {
      p.scrollTop = p.scrollHeight
    })
    const launch = button(page, 'Быстрые фразы')
    await expect(launch).toBeInViewport({ ratio: 1 })
    await launch.press('Enter')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Стоп', exact: true }).click()
    await expect(dialog.getByRole('status')).toHaveText('Стоп')
    await expect(dialog.getByRole('button', { name: 'Повторить быструю фразу' })).toBeDisabled()
    if (section === 'Словарь') {
      for (const [width, height] of [
        [360, 640],
        [640, 360],
        [768, 1024],
        [1366, 768],
        [3840, 2160],
      ]) {
        await page.setViewportSize({ width, height })
        const all = await dialog
          .getByRole('group')
          .getByRole('button')
          .evaluateAll((items) =>
            items.map((item) => {
              const r = item.getBoundingClientRect()
              return {
                label: item.textContent,
                within: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
                target: r.width >= 48 && r.height >= 48,
                fit:
                  item.scrollWidth <= item.clientWidth + 1 && item.scrollHeight <= item.clientHeight + 1,
              }
            }),
          )
        expect(all).toHaveLength(essential.length + 1)
        expect
          .soft(
            all.filter((item) => !item.within || !item.fit || !item.target),
            width + '×' + height,
          )
          .toEqual([])
        if (width === 360 || width === 640)
          await page.screenshot({ path: 'test-results/practice11-quick-' + width + '.png' })
      }
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(launch).toBeFocused()
  }
  await expect(page.getByRole('searchbox')).toHaveValue('чай')
  await expect(button(page, 'Я хочу тёплый чай')).toBeVisible()
})

test('Без сети все 200 карточек, 11 быстрых и 72 составные фразы запускают запись без речевого синтезатора', async ({
  page,
  context,
}) => {
  test.skip(!process.env.PREVIEW)
  test.setTimeout(180000)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this)
      if (this.src.startsWith('blob:')) document.body.dataset.cardSound = this.src
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Повторить без сети').click()
  await button(page, 'Пауза и настройки').click()
  await button(page, 'Карточки общения').click()
  await button(page, 'Словарь').click()
  const checkSound = async (name: string, dialog = 'Карточки общения', expected = name) => {
    const caller = page.getByRole('dialog', { name: dialog, exact: true })
    const old = await page.locator('body').getAttribute('data-card-sound')
    await caller.getByRole('button', { name, exact: true }).click()
    await expect(caller.getByRole('status')).toHaveText(expected)
    await expect(page.locator('body'), name).toHaveAttribute('data-card-sound', /^blob:/)
    if (old) await expect(page.locator('body'), name).not.toHaveAttribute('data-card-sound', old)
  }
  let count = 0
  for (const section of dictionary) {
    await button(page, section.name).click()
    await expect(page.locator('.mm-aac .aac-picture-grid button')).toHaveCount(section.cards.length)
    for (const card of section.cards) {
      await checkSound(card.text)
      count += 1
    }
    await button(page, 'Все темы').click()
  }
  expect(count).toBe(200)
  await button(page, 'Быстрые фразы').click()
  for (const name of essential) await checkSound(name, 'Быстрые фразы')
  await page
    .getByRole('dialog', { name: 'Быстрые фразы' })
    .getByRole('button', { name: 'Закрыть', exact: true })
    .click()
  await button(page, 'Составить фразу').click()
  for (const [column, start] of phraseStarts.entries()) {
    await page
      .getByRole('dialog', { name: 'Карточки общения' })
      .getByRole('button', { name: start, exact: true })
      .click()
    for (const [section, name] of ['На уроке', 'Игра', 'Отдых'].entries()) {
      await button(page, name).click()
      for (const forms of phraseActions.slice(section * 6, section * 6 + 6)) {
        const ending = forms[column]
        await checkSound(ending, 'Карточки общения', start + ' ' + ending)
        if (start === 'Давай' && ending === 'попьём воды')
          await button(page, 'Добавить в избранное').click()
      }
    }
  }
  await button(page, 'Избранное').click()
  await checkSound('Давай попьём воды')
})
