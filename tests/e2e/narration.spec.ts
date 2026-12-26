import { test, expect } from '@playwright/test'
test('Задание, речь героев и пауза используют только выбранный местный голос', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    })
    const synth = window.speechSynthesis
    const voices = [
      { name: 'Сетевой', lang: 'ru', voiceURI: 'remote', localService: false },
      { name: 'Первый', lang: 'ru-RU', voiceURI: 'one', localService: true },
      { name: 'Второй', lang: 'ru-RU', voiceURI: 'two', localService: true },
    ]
    Object.defineProperties(synth, {
      getVoices: { value: () => voices },
      speak: {
        value: (s: SpeechSynthesisUtterance) => {
          document.body.dataset.volume = String(s.volume)
          document.body.dataset.voice = [s.voice?.voiceURI, s.rate, s.text].join('/')
          s.onstart?.call(s, new Event('start') as SpeechSynthesisEvent)
        },
      },
      cancel: {
        value: () => {
          delete document.body.dataset.voice
        },
      },
    })
  })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByRole('button', { name: /^Учитель/ }).click()
  await page.getByText('Открыть урок').click()
  await button('Начать урок').click()
  await button('Пауза и настройки').click()
  await page.getByLabel('Озвучивать задания и подсказки').check()
  await page.getByRole('combobox', { name: 'Голос', exact: true }).selectOption('two')
  await page.getByLabel('Скорость речи').selectOption('0.65')
  await page.getByRole('combobox', { name: 'Голос Тоши' }).selectOption('one')
  await page.getByRole('slider').press('Home')
  await button('Послушать Тошу').click()
  await expect(page.locator('body')).toHaveAttribute('data-voice', /^one/)
  await expect(page.locator('body')).toHaveAttribute('data-volume', '0.1')
  await button('Остановить пример').click()
  await button('Продолжить').click()
  const body = page.locator('body')
  await expect(body).toHaveAttribute('data-voice', /^two\/0.65\/Привет/)
  await button('Трактор Тоша').click()
  await expect(button('Трактор Тоша')).toHaveAttribute('data-speaking', 'true')
  await expect(body).toHaveAttribute('data-voice', /^one.*Тоша/)
  await button('Дальше').click()
  await expect(body).toHaveAttribute('data-voice', /Найди красное яблоко/)
  await button('Помоги мне').click()
  await expect(body).toHaveAttribute('data-voice', /посередине/)
  await button('Пауза и настройки').click()
  await expect(body).not.toHaveAttribute('data-voice')
  await page.screenshot({ path: 'test-results/voice.png' })
  await page.getByLabel('Озвучивать задания и подсказки').uncheck()
  await button('Продолжить').click()
  await expect(body).not.toHaveAttribute('data-voice')
})
