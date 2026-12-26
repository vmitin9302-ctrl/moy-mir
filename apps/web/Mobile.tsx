import { useState, useEffect } from 'react'
import { Download, WifiOff, Check, Smartphone, CloudDownload } from 'lucide-react'
import { packaged } from '../../packages/offline/client'
import './mobile.css'

type Install = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let pending: Install | undefined
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  pending = event as Install
  window.dispatchEvent(new Event('mm-install'))
})
export function useConnectivity() {
  const [online, set] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => set(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

export function OfflineTools() {
  const [prompt, set] = useState(pending)
  const [busy, lock] = useState(false)
  const [message, status] = useState('')
  const online = useConnectivity()
  const [installed, done] = useState(matchMedia('(display-mode: standalone)').matches)
  const [complete, saved] = useState(false)
  const [school, change] = useState('')
  useEffect(() => {
    const update = () => set(pending)
    const success = () => {
      done(true)
      set(undefined)
    }
    window.addEventListener('mm-install', update)
    window.addEventListener('appinstalled', success)
    return () => {
      window.removeEventListener('mm-install', update)
      window.removeEventListener('appinstalled', success)
    }
  }, [])
  if (packaged)
    return (
      <details className="mobile-options">
        <summary>
          <Smartphone /> На устройстве
        </summary>
        <p>
          Все уроки и карточки уже на устройстве. Тренировочный дневник хранится отдельно. Используйте
          вымышленные имена.
        </p>
        <button type="button" onClick={() => location.assign('moymir://reminder')}>
          Настроить напоминание
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            try {
              const u = new URL(school)
              if (u.protocol !== 'https:' || u.username || u.password) throw Error()
              location.assign(u.origin + '/school')
            } catch {
              status('Укажите адрес школы, начинающийся с https://')
            }
          }}
        >
          <label>
            Адрес вашей школы{' '}
            <input
              type="url"
              required
              value={school}
              onChange={(e) => change(e.target.value)}
              placeholder="https://…"
            />
          </label>
          <button>Открыть школу в браузере</button>
        </form>
        <span role="status">{message}</span>
      </details>
    )
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return null
  async function save() {
    lock(true)
    status('Подготавливаем уроки…')
    try {
      const worker = await Promise.race([
        navigator.serviceWorker.ready.then((registration) => registration.active),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 15000)),
      ])
      if (!worker) throw Error()
      await new Promise<void>((resolve, reject) => {
        const channel = new MessageChannel()
        function finish(ok: boolean) {
          clearTimeout(timer)
          channel.port1.close()
          ok ? resolve() : reject()
        }
        let timer = window.setTimeout(() => finish(false), 60000)
        channel.port1.onmessage = ({ data }) => {
          if (data.done !== undefined) return finish(data.done)
          clearTimeout(timer)
          timer = window.setTimeout(() => finish(false), 60000)
          status('Готово ' + data.count + ' из ' + data.total)
        }
        worker.postMessage({ kind: 'library' }, [channel.port2])
      })
      saved(true)
      status('Все 100 уроков сохранены. Можно заниматься без сети.')
    } catch {
      status('Не удалось сохранить всё. Проверьте сеть, свободное место и повторите попытку.')
    } finally {
      lock(false)
    }
  }
  return (
    <details className="mobile-options">
      <summary>
        {online ? <CloudDownload /> : <WifiOff />}
        {online ? 'Установка и занятия без сети' : 'Нет сети · сохранённые занятия'}
      </summary>
      <p>Сохраните материалы заранее. Дневник школы, личные записи и медиа не входят в загрузку.</p>
      <div className="mobile-row">
        <button type="button" disabled={!online || busy || complete} onClick={save}>
          {complete ? <Check /> : <Download />}
          {complete ? 'Сохранено' : 'Сохранить все уроки'}
        </button>
        {prompt && !installed && (
          <button
            onClick={async () => {
              await prompt.prompt()
              await prompt.userChoice
              pending = undefined
              set(undefined)
            }}
          >
            Установить приложение
          </button>
        )}
      </div>
      <span role="status">{message}</span>
      {!installed && !prompt && (
        <p>
          На iPhone или iPad откройте «Поделиться» в Safari и выберите «На экран Домой». В Chrome
          используйте пункт установки в меню браузера.
        </p>
      )}
    </details>
  )
}
