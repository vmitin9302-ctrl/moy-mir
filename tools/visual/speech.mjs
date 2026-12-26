import { withDemo } from './demo.mjs'
import { strict as assert } from 'node:assert'

// Use real browser speech events without recording or playing system audio.
// The test doesn't replace the browser voice and doesn't require a microphone.
await withDemo(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, serviceWorkers: 'block' })
  await page.addInitScript(() => {
    const synth = window.speechSynthesis
    const speak = synth.speak.bind(synth)
    window.events = []
    synth.speak = (utterance) => {
      window.events = []
      utterance.volume = 0
      const start = performance.now()
      for (const type of ['start', 'boundary', 'end', 'error'])
        utterance.addEventListener(type, (event) => {
          if (type === 'boundary' && event.name !== 'word') return
          window.events.push({ type, ms: Math.round(performance.now() - start), index: event.charIndex })
        })
      speak(utterance)
    }
  })
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.goto(url)
  await tap('Остров приключений')
  await tap('Космическая станция')
  await tap('Полетим к звёздам')
  await page.waitForSelector('.adventure-stage[data-live=true]')
  const local = await page.evaluate(
    () => speechSynthesis.getVoices().filter((v) => v.localService && /^ru/i.test(v.lang)).length,
  )
  if (!local) throw Error('Для этой проверки нужен локальный голос с русским языком')
  await tap('Пауза и настройки')
  for (const name of ['Голос', 'Голос Тоши']) {
    const field = page.getByRole('combobox', { name, exact: true })
    if (await field.count()) await field.selectOption({ index: 1 })
  }
  await tap('Продолжить')
  for (const hero of ['fox', 'tractor']) {
    if (hero === 'tractor') await tap('Трактор Тоша')
    for (let take = 1; take <= 2; take++) {
      await tap('Повторить инструкцию')
      await page.locator('.world-' + hero + '[data-speaking=true]').waitFor()
      assert.equal(await page.locator('.lesson-world [data-speaking=true]').count(), 1)
      await page.waitForTimeout(405)
      if (take === 2) await page.screenshot({ path: 'test-results/voice-' + hero + '.png' })
      await page.waitForFunction(() => window.events.some((e) => ['end', 'error'].includes(e.type)))
      await page.locator('.world-' + hero + '[data-speaking=false]').waitFor()
      const events = await page.evaluate(() => window.events)
      assert.equal(events[0].type, 'start')
      assert.equal(events.at(-1).type, 'end')
      console.log(hero, take, local, 'voices', JSON.stringify(events))
    }
  }
  await page.close()
})
