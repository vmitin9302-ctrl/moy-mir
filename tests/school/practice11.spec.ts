import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { enterSchool, recordTestDecision } from './supportFixture'
import { createSchool } from './fixture'
import { wave } from '../../packages/lesson-engine/personal'
import { exercises } from '../../packages/contracts/specialist'
import { assistance, paces, responses } from '../../packages/contracts/support'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('Индивидуальный способ выполнения возвращается в задании семьи, заметка остаётся у специалиста', async ({
  page,
}) => {
  const school = 'Родник ' + randomUUID().slice(0, 8)
  const invite = await createSchool(school, true)
  const item = exercises.get('pairs')!.item
  await recordTestDecision(page, school, item.name, 'expert')
  const specialist = await invite('expert.' + randomUUID(), 'expert', '0,1')
  const parent = await invite('family.' + randomUUID(), 'parent')
  const click = (name: string) => button(page, name).click()
  const note = 'Личная запись ' + randomUUID()
  await enterSchool(page, specialist)
  await click('Практика')
  await page.getByLabel('Упражнение', { exact: true }).selectOption(item.id)
  await page.getByLabel('Как получилось').selectOption('visual')
  await page.getByLabel('Личное наблюдение').fill(note)
  await click('Сохранить наблюдение')
  await expect(page.getByText('Наблюдение сохранено')).toBeVisible()
  await page.getByLabel('Упражнение', { exact: true }).selectOption('groups')
  await expect(page.getByLabel('Как получилось')).toHaveValue('together')
  await expect(button(page, 'Назначить в маршрут')).toHaveCount(0)
  await page.getByLabel('Упражнение', { exact: true }).selectOption(item.id)
  await page.locator('.support-method > summary').click()
  const guide = page.locator('.support-method .support-guide')
  for (const label of Object.values(assistance)) await expect(guide).toContainText(label)
  for (const line of [item.solo, item.model, item.hint, item.together, item.record])
    await expect(guide).toContainText(line)
  await page.locator('.support-method > summary').click()
  const method = page.getByRole('combobox', { name: 'Способ выполнения' })
  const choice = page.locator('.practice-options .practice-summary')
  await page.getByLabel('Как ребёнку удобно ответить').selectOption('gaze')
  await page.getByLabel('Темп занятия').selectOption('pause')
  for (const [mode, line] of Object.entries({
    solo: item.solo,
    visual: item.hint,
    together: item.together,
    model: item.model,
  })) {
    await method.selectOption(mode)
    await expect(choice).toContainText(line)
  }
  await expect(choice).toContainText(responses.gaze)
  await expect(choice).toContainText(paces.pause)
  await page.setViewportSize({ width: 375, height: 812 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.setViewportSize({ width: 375, height: 1030 })
  await page.locator('.practice-options').evaluate((form) => form.scrollIntoView({ block: 'center' }))
  await page.locator('.practice-options').screenshot({ path: 'test-results/practice11-adaptation.png' })
  await page.setViewportSize({ width: 375, height: 812 })
  await click('Назначить в маршрут')
  await expect(page.locator('.support-row')).toHaveCount(1)
  await click('Илья')
  await expect(method).toHaveValue('solo')
  await expect(page.getByLabel('Как ребёнку удобно ответить')).toHaveValue('free')
  await expect(page.getByLabel('Темп занятия')).toHaveValue('usual')
  await expect(page.locator('.support-row')).toHaveCount(0)
  await click('Выйти')
  await enterSchool(page, parent)
  await click('Упражнения')
  await page.locator('.support-row summary').click()
  const result = page.locator('.support-row .practice-summary')
  for (const line of [assistance.model, item.solo, item.model, responses.gaze, paces.pause])
    await expect(result).toContainText(line)
  await expect(page.locator('body')).not.toContainText(note)
  await expect(page.locator('.support-row')).toContainText(item.family)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await click('Выйти')
})

test('Личная запись не подменяет одноимённую фразу в избранном, запоздалый доступ к микрофону отменяется', async ({
  page,
}) => {
  const invite = await createSchool('Чайка ' + randomUUID().slice(0, 8), true)
  const teacher = await invite('teacher.' + randomUUID(), 'teacher', '0,1')
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () =>
        new Promise((resolve) => {
          document.body.dataset.permission = 'waiting'
          document.addEventListener(
            'allow-mic',
            () => {
              const context = new AudioContext()
              const stream = context.createMediaStreamDestination().stream
              resolve(stream)
              setTimeout(() => {
                document.body.dataset.permission = stream.getTracks()[0].readyState
                void context.close()
              }, 0)
            },
            { once: true },
          )
        }),
    })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this)
      if (this.src.startsWith('data:audio/wav')) document.body.dataset.recording = 'personal'
      if (this.src.startsWith('blob:')) document.body.dataset.recording = 'built-in'
    }
  })
  const click = (name: string) => button(page, name).click()
  const input = page.getByLabel('Фраза карточки')
  await enterSchool(page, teacher)
  await click('Ещё')
  await click('Личные карточки')
  await click('Записать голос')
  await expect(page.locator('body')).toHaveAttribute('data-permission', 'waiting')
  await click('Илья')
  await expect(page.locator('.card-editor h2')).toContainText('Илья')
  await page.evaluate(() => document.dispatchEvent(new Event('allow-mic')))
  await expect(page.locator('body')).toHaveAttribute('data-permission', 'ended')
  await expect(input).toBeEditable()
  await click('Даша')
  const phrase = 'Я хочу пить'
  await input.fill('Первая карточка')
  await click('Сохранить карточку')
  await expect(page.locator('.saved-card')).toHaveCount(1)
  await input.fill(phrase)
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('.saved-card').getByRole('button', { name: 'Удалить' }).click()
  await expect(page.locator('.saved-card')).toHaveCount(0)
  await expect(input).toHaveValue(phrase)
  await page.getByLabel('Выбрать аудиофайл').setInputFiles({
    name: 'synth.wav',
    mimeType: 'audio/wav',
    buffer: Buffer.from(wave(Buffer.alloc(16000).toString('base64')).split(',')[1], 'base64'),
  })
  await expect(page.locator('.card-editor audio')).toBeVisible()
  await click('Сохранить карточку')
  await expect(page.locator('.saved-card')).toContainText(phrase)
  await click('Дневник')
  await page.getByText('Открыть урок').click()
  for (const label of [
    'Начать урок',
    'Пауза и настройки',
    'Карточки общения',
    phrase,
    'Добавить в избранное',
    'Мои карточки',
    phrase,
  ])
    await click(label)
  await expect(page.locator('body')).toHaveAttribute('data-recording', 'personal')
  await click('Добавить в избранное')
  await click('Избранное')
  await click(phrase)
  await expect(page.locator('body')).toHaveAttribute('data-recording', 'built-in')
  await click(phrase + ' · моя карточка')
  await expect(page.locator('body')).toHaveAttribute('data-recording', 'personal')
  await click('Убрать из избранного')
  await expect(button(page, phrase + ' · моя карточка')).toHaveCount(0)
  await expect(button(page, phrase)).toBeVisible()
})
