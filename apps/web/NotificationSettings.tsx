import { useEffect, useRef, useState } from 'react'
import { BellRing, Smartphone } from 'lucide-react'
import type { Pupil, SchoolSession } from '../../packages/contracts'

const topics = {
  diary: 'Дневник и домашние задания',
  schedule: 'Расписание занятий',
  results: 'Результаты и оценки',
  routes: 'Индивидуальный маршрут',
  calendar: 'Календарь и каникулы',
  messages: 'Личные сообщения (только push)',
}
type Topic = keyof typeof topics
type Preference = Record<Topic, boolean> & { child: number }
type State = { publicKey: string | null; devices: string[]; settings: Preference[] }
type Action =
  | ({ kind: 'settings' } & Preference)
  | { kind: 'subscribe'; subscription: PushSubscriptionJSON }
  | { kind: 'unsubscribe'; endpoint: string }
type Props = { session: SchoolSession; pupil: Pupil; expire: () => void; saved: () => void }

function keyBytes(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (ch) =>
    ch.charCodeAt(0),
  )
}

function pushSupport() {
  if (!window.isSecureContext) return 'Для push нужен защищённый адрес HTTPS.'
  if (!('serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window))
    return 'Этот браузер не поддерживает push. Уведомления доступны в ленте.'
  return ''
}

async function pushRegistration() {
  const registration = await navigator.serviceWorker.getRegistration('/school')
  if (registration?.active?.scriptURL !== new URL('/push.js', location.origin).href) return null
  return registration
}

export default function NotificationSettings({ session, pupil, expire, saved }: Props) {
  const { profile, context } = session
  const { child } = pupil
  const [state, setState] = useState<State>()
  const [prefs, setPrefs] = useState<Preference>({
    child,
    diary: true,
    schedule: true,
    results: true,
    routes: true,
    calendar: true,
    messages: true,
  })
  const [endpoint, setEndpoint] = useState('')
  const [busy, lock] = useState(true)
  const [error, warn] = useState('')
  const [info, notify] = useState('')
  const request = useRef<AbortController | undefined>(undefined)
  const enabled = Boolean(endpoint && state?.devices.includes(endpoint))
  const reason = !state?.publicKey
    ? 'Push-уведомления на сервере школы пока не настроены.'
    : pushSupport() ||
      (Notification.permission === 'denied'
        ? 'Браузер блокирует уведомления. Разрешите их в настройках сайта.'
        : '')

  async function run(kind: 'load' | 'settings' | 'push') {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    lock(true)
    warn('')
    notify('')
    try {
      let action: Action | undefined
      if (kind === 'settings') action = { ...prefs, kind: 'settings' }
      if (kind === 'push') {
        if (enabled) action = { kind: 'unsubscribe', endpoint }
        else {
          if (!state?.publicKey || reason) return
          const permission =
            Notification.permission === 'default'
              ? await Notification.requestPermission()
              : Notification.permission
          if (signal.aborted) return
          if (permission !== 'granted') {
            warn('Разрешение не получено. Push остаётся выключен.')
            return
          }
          const registration = await pushRegistration()
          if (signal.aborted) return
          if (!registration) {
            warn(
              'Служба уведомлений браузера пока недоступна. Перезагрузите страницу и повторите попытку.',
            )
            return
          }
          const subscription =
            (await registration.pushManager.getSubscription()) ??
            (await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: keyBytes(state.publicKey),
            }))
          if (signal.aborted) return
          setEndpoint(subscription.endpoint)
          action = { kind: 'subscribe', subscription: subscription.toJSON() }
        }
      }
      const response = await fetch('/api/notifications', {
        method: action ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-School': String(profile.schoolId),
          'X-Context': context,
        },
        cache: 'no-store',
        body: action ? JSON.stringify(action) : undefined,
        signal,
      })
      if (signal.aborted) return
      if (response.status === 401 || response.status === 403) return expire()
      if (!response.ok) throw Error()
      const result: State = await response.json()
      if (signal.aborted) return
      setState(result)
      if (kind !== 'push') {
        const record = result.settings.find((s) => s.child === child)
        if (record) setPrefs(record)
      }
      if (kind === 'load' && result.devices.length && !pushSupport()) {
        const sub = await pushRegistration()
          .then((reg) => reg?.pushManager.getSubscription())
          .catch(() => null)
        if (!signal.aborted) setEndpoint(sub?.endpoint ?? '')
      }
      if (kind === 'settings') {
        notify('Настройки сохранены.')
        saved()
      }
      // A device may still receive notifications from another linked school.
      if (kind === 'push')
        notify(enabled ? 'Push для этой школы выключен.' : 'Push для этой школы включён.')
    } catch {
      if (!signal.aborted)
        warn(
          kind === 'load'
            ? 'Не удалось загрузить настройки.'
            : kind === 'push'
              ? 'Не удалось изменить подписку. Проверьте соединение и разрешения браузера.'
              : 'Не удалось сохранить настройки. Повторите попытку.',
        )
    } finally {
      if (!signal.aborted) {
        request.current = undefined
        lock(false)
      }
    }
  }

  useEffect(() => {
    void run('load')
    return () => {
      request.current?.abort()
      request.current = undefined
    }
  }, [])

  return (
    <section className="panel mail-settings" aria-label="Настройки уведомлений" aria-busy={busy}>
      {state && (
        <div className="mail-settings-grid">
          <div>
            <strong className="mail-title">
              <BellRing size={19} />
              {pupil.name} · {profile.school}
            </strong>
            <p>
              Выберите события для ленты и push. Личная переписка доступна при любых настройках.
            </p>
            <div className="mail-topics">
              {(Object.keys(topics) as Topic[]).map((topic) => (
                <label key={topic}>
                  <input
                    type="checkbox"
                    checked={prefs[topic]}
                    disabled={busy}
                    onChange={(e) => {
                      setPrefs({ ...prefs, [topic]: e.target.checked })
                      warn('')
                      notify('')
                    }}
                  />
                  {topics[topic]}
                </label>
              ))}
            </div>
            <button className="primary" disabled={busy} onClick={() => void run('settings')}>
              Сохранить настройки
            </button>
          </div>
          <div className="mail-device">
            <strong className="mail-title">
              <Smartphone size={19} />
              Push на этом устройстве
            </strong>
            <p>
              {reason ||
                (enabled
                  ? 'Включены для выбранной школы.'
                  : 'Выключены. Для включения разрешите уведомления в браузере.')}
            </p>
            <button
              className="back"
              disabled={busy || (!enabled && Boolean(reason))}
              onClick={() => void run('push')}
            >
              {enabled ? 'Отключить push' : 'Включить push'}
            </button>
            <p>
              Подписка действует для всех ваших детей в этой школе до конца сеанса (1 час). После
              нового входа включите push снова. Отключение не затронет другие школы.
            </p>
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {!state && !busy && (
        <button className="back" onClick={() => void run('load')}>
          Повторить загрузку
        </button>
      )}
      {(busy || info) && (
        <p className="success" role="status">
          {busy ? (state ? 'Обновляем настройки…' : 'Загружаем настройки…') : info}
        </p>
      )}
    </section>
  )
}
