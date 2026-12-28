import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { enterManagement, enterSchool } from './supportFixture'
import { createSchool } from './fixture'

const sizes = [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
  [3840, 2160],
] as const
const roles = [
  ['teacher', 'Кабинет учителя', 'Конструктор'],
  ['parent', 'Семейный дневник', 'Личные карточки'],
  ['director', 'Управление школой', 'Ученики'],
  ['admin', 'Настройки школы', 'Директора'],
  ['expert', 'Кабинет дефектолога', 'Практика'],
  ['speech', 'Кабинет логопеда', 'Практика'],
  ['psychologist', 'Кабинет психолога', 'Практика'],
  ['tutor', 'Кабинет тьютора', 'Практика'],
] as const

async function activate(page: Page, role: (typeof roles)[number][0]) {
  const school = 'Практикум · ' + roles.find(([key]) => key === role)![1]
  const invite = await createSchool(school, true)
  if (role === 'admin' || role === 'director') return enterManagement(page, school, role)
  return enterSchool(page, await invite('desk.' + randomUUID(), role, '0,1'))
}
for (const [role, title, target] of roles) {
  test('Кабинеты · ' + title + ' · шесть размеров', async ({ page }) => {
    test.setTimeout(120000)
    const management = role === 'director' || role === 'admin'
    const first = management ? (role === 'admin' ? 'Школа' : 'Классы') : 'Дневник'
    const issues = new Set<string>()
    page.on('pageerror', (err) => issues.add('Ошибка интерфейса ' + err.name))
    await activate(page, role)
    const heading = page.getByRole('heading', { name: title, exact: true })
    const nav = page.getByRole('navigation', {
      name: management ? 'Разделы управления' : 'Разделы ученика',
    })
    const signOut = page.getByRole('button', { name: 'Выйти', exact: true })
    await expect(heading).toBeVisible()
    const more = nav.getByRole('button', { name: 'Ещё', exact: true })
    if (!management) await more.click()
    await expect(nav.getByRole('button', { name: target, exact: true })).toBeEnabled()
    const links = nav.locator('button')
    if (!management) await more.click()
    const count = await links.count()
    expect(count).toBeGreaterThanOrEqual(2)
    if (!management) {
      await page.getByRole('button', { name: 'Илья', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Илья', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await page.getByRole('button', { name: 'Даша', exact: true }).click()
    }
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await expect(heading).toBeVisible()
      await expect(signOut).toBeVisible()
      for (let i = 0; i < count; i++) {
        const button = links.nth(i)
        if (!management && !(await button.isVisible())) await more.click()
        await expect(button).toBeVisible()
        const label = (await button.innerText()).trim()
        await button.click()
        await expect(button).toHaveAttribute('aria-pressed', 'true')
        await expect(nav.locator('[aria-pressed=true]')).toHaveCount(1)
        if (label === 'Упражнения') await expect(button.locator('svg').first()).toHaveCount(1)
        if (!management && !(await button.isVisible())) await expect(more).toContainText(label)
        if (label === first && role === 'teacher') {
          const search = page.getByRole('searchbox', { name: 'Поиск уроков' })
          await expect(search).toBeVisible()
          const centered = await search.evaluate((field) => {
            const glass = field.parentElement?.querySelector('svg')?.getBoundingClientRect()
            const box = field.getBoundingClientRect()
            return glass && Math.abs(glass.y + glass.height / 2 - box.y - box.height / 2) < 2
          })
          if (!centered) issues.add(width + ' Лупа оказалась за границей строки поиска')
        }
        if (label === 'Практика')
          await expect(page.locator('.sp-log')).toHaveAttribute('aria-busy', 'false')
        if (label === first || label === target)
          await ((await button.isVisible()) ? button : more).focus()
        const failures = await page.evaluate(async () => {
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const errors: string[] = []
          const root = document.documentElement
          if (root.scrollWidth > root.clientWidth + 1) {
            const rightmost = [...document.querySelectorAll('main *')].find(
              (x) => x.getBoundingClientRect().right > root.clientWidth + 1,
            )
            errors.push(
              'Ширина страницы ' +
                root.scrollWidth +
                ' вместо ' +
                root.clientWidth +
                ' ' +
                rightmost?.tagName +
                ' ' +
                rightmost?.parentElement?.className,
            )
          }
          document.querySelectorAll('nav button,main button,h1,h2').forEach((el) => {
            if (!el.clientWidth || !el.clientHeight) return
            // Обычная высота строки допускает выносные элементы букв. Сигнализируем о вертикальном обрезании и о переполнении кнопок.
            if (
              el.scrollWidth > el.clientWidth + 2 ||
              ((el.tagName === 'BUTTON' || getComputedStyle(el).overflowY !== 'visible') &&
                el.scrollHeight > el.clientHeight + 2)
            )
              errors.push(
                'Текст не помещается в ' +
                  el.tagName +
                  '.' +
                  el.className +
                  ' ' +
                  el.clientWidth +
                  '×' +
                  el.clientHeight +
                  ' нужно ' +
                  el.scrollWidth +
                  '×' +
                  el.scrollHeight,
              )
          })
          return errors
        })
        for (const error of failures) issues.add(width + ' ' + label + ' ' + error)
        if (label === (management || role === 'teacher' || role === 'parent' ? first : target)) {
          await expect(page.locator('input[type=password]:visible,dialog[open]')).toHaveCount(0)
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
          await page.screenshot({
            path: 'test-results/desks/' + role + '-' + width + '.png',
            fullPage: true,
            animations: 'disabled',
            style: role === 'admin' ? '.admin-name small {visibility:hidden}' : undefined,
          })
        }
      }
    }
    await signOut.click()
    await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
    expect([...issues]).toEqual([])
  })
}
