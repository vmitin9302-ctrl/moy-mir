import { test, expect } from '@playwright/test'
import { generateVAPIDKeys } from 'web-push'
import { randomBytes, randomUUID } from 'node:crypto'
import { writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { localDir } from '../../packages/database/connect.ts'
import { createSchool } from './fixture'

test('Подписка устройства, безопасный текст и отключение push', async ({ page, context }) => {
  const invite = await createSchool('Колокольчик')
  const code = await invite('push.family', 'parent')
  const keys = join(localDir(), 'push.json')
  const password = randomUUID()
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const device = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/fixture',
    keys: { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString('base64url') },
  }
  await page.addInitScript((device) => {
    Object.defineProperty(Notification, 'permission', { get: () => 'default' })
    Notification.requestPermission = async () => {
      document.body.dataset.asked = 'yes'
      return 'granted' as NotificationPermission
    }
    let current: PushSubscription | null = null
    PushManager.prototype.getSubscription = async () => current
    PushManager.prototype.subscribe = async (opts) => {
      if (!opts?.applicationServerKey || !opts.userVisibleOnly) throw Error('missing key')
      return (current = {
        endpoint: device.endpoint,
        toJSON: () => device,
      } as unknown as PushSubscription)
    }
  }, device)
  writeFileSync(keys, JSON.stringify({ ...generateVAPIDKeys(), subject: 'https://example.org' }), {
    flag: 'wx',
  })
  try {
    await page.goto('/school')
    await click('Первый вход')
    const label = (name: string) => page.getByLabel(name, { exact: true })
    await label('Код приглашения').fill(code)
    await label('Новый пароль').fill(password)
    await label('Повторите пароль').fill(password)
    await click('Активировать')
    await page.getByRole('button', { name: /^Сообщения/ }).click()
    await click('Настройки уведомлений')
    await expect(page.locator('body')).not.toHaveAttribute('data-asked')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await click('Включить push')
    await expect(page.locator('body')).toHaveAttribute('data-asked', 'yes')
    await expect(page.getByRole('button', { name: 'Отключить push' })).toBeEnabled()
    await page.screenshot({ path: 'test-results/push.png', fullPage: true })
    const worker = context.serviceWorkers().find((w) => w.url().endsWith('/push.js'))!
    const notice = await worker.evaluate(async () => {
      const sw = globalThis as any
      let shown: any
      sw.registration.showNotification = async (title: string, options: NotificationOptions) => {
        shown = { title, ...options }
      }
      const event = new sw.PushEvent('push', { data: 'Скрытая запись' })
      Object.defineProperty(event, 'waitUntil', { value: () => {} })
      sw.dispatchEvent(event)
      return shown
    })
    expect(notice.title).toBe('Мой мир')
    expect(notice.body).toBe('Есть обновления. Откройте школьный кабинет.')
    expect(JSON.stringify(notice)).not.toContain('Скрытая запись')
    await click('Отключить push')
    await expect(page.getByRole('button', { name: 'Включить push' })).toBeEnabled()
  } finally {
    unlinkSync(keys)
  }
})
