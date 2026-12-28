import { test, expect } from '@playwright/test'
for (const [id, choice, title, actions, extra] of [
  [
    'shapes',
    'Фигуры',
    'Полетим к звёздам',
    ['Круг', 'Дальше', 'Квадрат', 'Дальше', 'Треугольник', 'Дальше', 'Круг', 'Квадрат'],
    ['Треугольник', 'Круг'],
  ],
  [
    'habitats',
    'Животные',
    'Кто где живёт?',
    ['Пруд', 'Дальше', 'Гнездо', 'Дальше', 'Дупло'],
    ['Пруд', 'Дупло', 'Гнездо'],
  ],
  [
    'letters',
    'Буквы',
    'Звуки и буквы',
    ['Буква М', 'Дальше', 'Буква С', 'Дальше', 'Буква Д', 'Дальше', 'Буква С'],
    ['Буква Д', 'Буква М', 'Буква С'],
  ],
  [
    'counting',
    'Счёт',
    'Сосчитаем игрушки',
    ['Цифра 2', 'Дальше', 'Цифра 3', 'Дальше', 'Цифра 4', 'Дальше', 'Цифра 5'],
    ['Цифра 1', 'Цифра 2', 'Цифра 3'],
  ],
  [
    'emotions',
    'Эмоции',
    'Как себя чувствует Бип?',
    [
      'Радость',
      'Дальше',
      'Грусть',
      'Дальше',
      'Побыть рядом',
      'Дальше',
      'Удивление',
      'Дальше',
      'Дай воды',
    ],
    ['Потише', 'Дай воды', 'Помоги'],
  ],
  [
    'routine',
    'Прогулка',
    'Собираемся гулять',
    ['Дождевик', 'Дальше', 'Носки', 'Дальше', 'Сапоги', 'Дальше', 'Рюкзак'],
    ['Носки', 'Сапоги', 'Рюкзак'],
  ],
  [
    'compare',
    'Сравнение',
    'Дино сравнивает следы',
    ['Слева', 'Дальше', 'Справа', 'Дальше', 'Справа', 'Дальше', 'Поровну'],
    ['Слева', 'Справа', 'Поровну'],
  ],
  [
    'travel',
    'Транспорт',
    'На чём поедем?',
    ['Автобус', 'Дальше', 'Корабль', 'Дальше', 'Самолёт', 'Дальше', 'Поезд'],
    ['Автобус', 'Поезд', 'Корабль'],
  ],
  [
    'market',
    'Магазин',
    'Покупки для Плюши',
    ['2 монеты', 'Дальше', '3 монеты', 'Дальше', '4 монеты', 'Дальше', '5 монет'],
    ['2 монеты', '4 монеты', '5 монет'],
  ],
  [
    'seasons',
    'Сезоны',
    'Год в Волшебном лесу',
    ['Зима', 'Дальше', 'Весна', 'Дальше', 'Лето', 'Дальше', 'Осень'],
    ['Весна', 'Лето', 'Осень'],
  ],
  [
    'palette',
    'Краски',
    'Краски Радуги',
    ['Оранжевый', 'Дальше', 'Зелёный', 'Дальше', 'Фиолетовый', 'Дальше', 'Розовый'],
    ['Зелёный', 'Фиолетовый', 'Оранжевый'],
  ],
  [
    'reef',
    'Риф',
    'Где рыбка?',
    ['Над', 'Дальше', 'Под', 'Дальше', 'Внутри', 'Дальше', 'Между'],
    ['Под', 'Над', 'Внутри'],
  ],
] as const) {
  test('интерактивный урок в классе и дома · ' + title, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (/Shader Error|WebGL: INVALID|two children with the same key/.test(m.text()))
        errors.push(m.text())
    })
    const live = async () => {
      const stage = page.locator('.adventure-stage')
      await expect(stage).toHaveAttribute('data-live', 'true', { timeout: 20000 })
      await expect(stage.locator('canvas')).toHaveAttribute('data-lesson', id)
      await expect(stage.locator('canvas')).toHaveAttribute(
        'data-actors',
        ['shapes', 'travel', 'market'].includes(id) ? '2' : '1',
      )
      await expect(stage.locator('canvas')).toBeVisible()
      await expect(stage.locator('.world-fox')).toBeVisible()
      expect(errors).toEqual([])
    }
    const click = async (...labels: string[]) => {
      for (const name of labels) await page.getByRole('button', { name, exact: true }).click()
    }
    const play = async () => {
      for (const name of actions) await click(name)
    }
    await page.goto('/')
    await page.getByRole('button', { name: /^Учитель/ }).click()
    await click('Все уроки', choice)
    await page.getByText('Открыть урок').click()
    await click('Начать урок')
    await expect(page.getByRole('button', { name: actions[0], exact: true })).toBeVisible()
    await live()
    if (id === 'counting') {
      await click('Мяч 1', 'Мяч 2')
      await expect(page.locator('.toy-rack b')).toHaveText(['1', '2'])
    }
    if (id === 'letters') {
      await click('Буква Д')
      await expect(page.getByRole('button', { name: 'Дальше' })).toBeDisabled()
      await click('Повторить задание')
    }
    await page.locator('.workshop-backdrop').evaluate((el) => (el as HTMLImageElement).decode())
    await page.locator('.workshop-note').evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished))
    })
    await page.screenshot({ path: 'test-results/' + id + '.png' })
    if (id === 'palette') {
      await click('Жёлтая краска', 'Красная краска')
      await expect(page.locator('.paint-result')).toHaveText('Оранжевый')
      await page.screenshot({ path: 'test-results/palette-mixing.png' })
      await click('Жёлтая краска')
      await expect(page.locator('.paint-result')).toHaveText('Красная')
      await click('Повторить задание')
      await expect(page.locator('.paint-result')).toHaveText('?')
    }
    if (id === 'reef') {
      await click('Показать линию')
      await expect(page.locator('.reef-guide')).toBeVisible()
      await expect(page.locator('.mm-paper [data-figure]').first()).toHaveAttribute(
        'data-figure',
        'ring:above:1',
      )
      await expect(page.locator('.coral-reef small')).toHaveText('Рыбка выше обруча.')
      await page.screenshot({ path: 'test-results/reef-guide.png' })
      await click('Скрыть линию')
      await expect(page.locator('.reef-guide')).toHaveCount(0)
    }
    if (id === 'market') {
      await click('Монета 1', 'Монета 2')
      await expect(page.locator('.purchase-purse')).toContainText('В кошельке · 2')
      await click('Монета 1')
      await expect(page.locator('.purchase-purse')).toContainText('В кошельке · 1')
      await click('Монета 1')
    }
    if (id === 'seasons') {
      await click('Что заметно?')
      await expect(page.locator('.forest-scene small')).toContainText('Сугробы')
      await click('Скрыть подсказку')
    }
    if (id === 'compare') {
      await click('Наложить следы')
      await expect(page.locator('.foot-merge')).toBeVisible()
      await expect(page.locator('.mm-paper [data-figure]').first()).toHaveAttribute(
        'data-figure',
        /^tracks:size:.*:1$/,
      )
      await click('Как было')
    }
    if (id === 'travel') {
      await click('Корабль')
      await expect(page.getByRole('button', { name: 'Дальше', exact: true })).toBeDisabled()
      await click('Автобус')
      await expect(page.locator('.journey-pass')).toBeVisible()
      await expect(page.locator('.mm-paper [data-figure]').first()).toHaveAttribute(
        'data-figure',
        'road:street:bus',
      )
      await click('Повторить задание')
    }
    await play()
    await click('Дальше')
    if (id === 'compare') {
      await click('Составить пары')
      await expect(page.locator('.foot-pair')).toHaveCount(1)
    }
    if (
      id === 'emotions' ||
      id === 'routine' ||
      id === 'travel' ||
      id === 'compare' ||
      id === 'seasons' ||
      id === 'reef' ||
      id === 'palette' ||
      id === 'market'
    ) {
      await click(extra[0])
      await expect(page.locator('.story-sequence svg')).toHaveCount(1)
      await page.screenshot({ path: 'test-results/' + id + '-sequence.png' })
      await click('Повторить задание')
      await expect(page.locator('.story-sequence svg')).toHaveCount(0)
    }
    await click(...extra)
    await live()
    await click('Завершить', 'Открыть кабинет', 'Назначить на дом', 'Сменить роль')
    await page.reload()
    await page.getByRole('button', { name: /^Родитель/ }).click()
    await expect(page.locator('.tile')).toContainText(title)
    await page.setViewportSize({ width: 375, height: 800 })
    await page.getByText('Начать дома').click()
    await expect(page.getByRole('button', { name: actions[0], exact: true })).toBeVisible()
    await live()
    await page.screenshot({ path: 'test-results/' + id + '-phone.png' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await play()
    await live()
    await click('Завершить')
    await page.getByRole('textbox').fill('42')
    await click('Вернуться в дневник')
    await expect(page.locator('article').first()).toContainText(title)
  })
}
