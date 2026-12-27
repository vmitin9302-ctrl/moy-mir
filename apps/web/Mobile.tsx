import { useState, useEffect } from 'react'
import {
  Download,
  WifiOff,
  Check,
  BookOpen,
  ArrowUpRight,
  Smartphone,
  CloudDownload,
} from 'lucide-react'
import { packaged } from '../../packages/offline/client'
import './mobile.css'

type Install = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let pending: Install | undefined
let installed =
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true
window.addEventListener('beforeinstallprompt', (event) => {
  if (installed) return
  event.preventDefault()
  pending = event as Install
  window.dispatchEvent(new Event('mm-install'))
})
window.addEventListener('appinstalled', () => {
  installed = true
  pending = undefined
  window.dispatchEvent(new Event('mm-install'))
})

function InstallApp() {
  const [ready, setReady] = useState(installed)
  const [help, showHelp] = useState(false)
  const [busy, wait] = useState(false)
  const [notice, notify] = useState('')
  useEffect(() => {
    const update = () => {
      setReady(installed)
      showHelp(false)
      notify('')
    }
    update()
    window.addEventListener('mm-install', update)
    return () => window.removeEventListener('mm-install', update)
  }, [])
  async function install() {
    const offer = pending
    if (!offer) {
      showHelp(!help)
      return
    }
    // Browsers accept a single prompt per event, triggered by a user gesture.
    pending = undefined
    wait(true)
    notify('')
    try {
      await offer.prompt()
      const result = await offer.userChoice
      if (!installed && result.outcome === 'accepted') notify('Браузер принял запрос на установку.')
      if (!installed && result.outcome === 'dismissed') showHelp(true)
    } catch {
      if (!installed) showHelp(true)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="mobile-options install-app" aria-label="Установка приложения">
      {ready ? (
        <span role="status">
          <Check /> Приложение установлено
        </span>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={install} aria-expanded={help}>
            <Smartphone /> Установить приложение
          </button>
          {notice && <p role="status">{notice}</p>}
          {help && (
            <div>
              <p>
                <strong>iPhone и iPad.</strong> В Safari нажмите «Поделиться», затем «На экран Домой» и
                «Добавить».
              </p>
              <p>
                <strong>Android.</strong> В меню Chrome выберите «Добавить на главный экран» или
                «Установить приложение» и подтвердите.
              </p>
              <p>
                <strong>Компьютер.</strong> В меню Chrome или Edge выберите установку приложения. Можно
                также заниматься в браузере.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  )
}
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

const originKey = 'mm:school-origin:v1'

// The APK only hands an HTTPS school origin to the system browser.
// No query string, invitation, fragment, personal identifier or password is stored.
function schoolOrigin(value: string) {
  const input = value.trim()
  if (!input || input.length > 512 || /[\s\\?#@]/.test(input)) return ''
  const text = /^https:\/\//i.test(input) ? input : 'https://' + input
  if (!/^https:\/\/[^/]+(?:\/school)?\/?$/i.test(text)) return ''
  try {
    const url = new URL(text)
    const host = url.hostname
    // A bare login or a mistyped word must never become a saved address.
    if (
      !host.startsWith('[') &&
      (!host.includes('.') ||
        host.length > 253 ||
        !host.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))
    )
      return ''
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.hostname === location.hostname ||
      host.endsWith('.localhost') ||
      url.hostname === '[::1]' ||
      /^127\./.test(url.hostname) ||
      url.port === '0'
    )
      return ''
    return url.origin
  } catch {
    return ''
  }
}

function rememberedOrigin() {
  try {
    const value = localStorage.getItem(originKey)
    if (!value) return ''
    const origin = schoolOrigin(value)
    if (origin !== value) {
      localStorage.removeItem(originKey)
      return ''
    }
    return origin
  } catch {
    return ''
  }
}

function SchoolShortcut() {
  const [saved, store] = useState(rememberedOrigin)
  const [school, change] = useState(saved)
  const [editing, edit] = useState(!saved)
  const [remember, keep] = useState(!!saved)
  const [error, fail] = useState('')
  function form(value: string, visible: boolean) {
    change(value)
    keep(!!value)
    edit(visible)
    fail('')
  }
  function persist(value: string) {
    try {
      if (value) localStorage.setItem(originKey, value)
      else localStorage.removeItem(originKey)
      store(value)
      return true
    } catch {
      fail(
        value
          ? 'Не получилось запомнить адрес. Снимите галочку и откройте кабинет ещё раз.'
          : 'Не получилось удалить адрес с устройства.',
      )
      return false
    }
  }
  function open() {
    const address = schoolOrigin(school)
    if (!address) {
      fail(
        'Проверьте адрес школы. Введите домен или ссылку https:// без имени, пароля и дополнительных параметров.',
      )
      return
    }
    const next = remember ? address : ''
    if (next !== saved && !persist(next)) return
    form(next, !next)
    location.assign(address + '/school')
  }
  return (
    <section className="mobile-options school-link" aria-label="На устройстве">
      <div className="school-link-title">
        <BookOpen aria-hidden />
        <h2>Семейный дневник</h2>
      </div>
      {editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            open()
          }}
        >
          <label htmlFor="school-address">Адрес вашей школы</label>
          <input
            id="school-address"
            inputMode="url"
            autoCorrect="off"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            maxLength={512}
            value={school}
            required
            onChange={(event) => {
              change(event.target.value)
              fail('')
            }}
            placeholder="https://…"
            aria-describedby="school-instructions school-error"
            aria-invalid={!!error}
          />
          <label className="school-link-remember">
            <input type="checkbox" checked={remember} onChange={(event) => keep(event.target.checked)} />
            Запомнить адрес на устройстве
          </label>
          <div className="mobile-row">
            <button type="submit">
              Войти в школу
              <ArrowUpRight aria-hidden size={19} />
            </button>
            {saved && (
              <button type="button" className="school-link-change" onClick={() => form(saved, false)}>
                Отмена
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <strong className="school-host">{new URL(saved).host}</strong>
          <div className="mobile-row">
            <button type="button" onClick={open}>
              Войти в школу
              <ArrowUpRight aria-hidden size={19} />
            </button>
            <button type="button" className="school-link-change" onClick={() => form(saved, true)}>
              Изменить адрес
            </button>
            <button
              type="button"
              className="school-link-change"
              onClick={() => {
                if (persist('')) form('', true)
              }}
            >
              Забыть адрес
            </button>
          </div>
        </>
      )}
      <span id="school-error" role="alert">
        {error}
      </span>
      <p id="school-instructions">
        В браузере откроется сайт школы. Введите там логин и пароль от учителя.
      </p>
      <details>
        <summary>Занятия без входа</summary>
        <p>
          Уроки и карточки уже на устройстве. Тренировочный дневник хранится отдельно. Используйте
          вымышленные имена.
        </p>
        <button type="button" onClick={() => location.assign('moymir://reminder')}>
          Настроить напоминание
        </button>
      </details>
    </section>
  )
}

export function OfflineTools() {
  const [busy, lock] = useState(false)
  const [message, status] = useState('')
  const online = useConnectivity()
  const [complete, saved] = useState(false)
  if (packaged) return <SchoolShortcut />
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
    <>
      <InstallApp />
      <details className="mobile-options">
        <summary>
          {online ? <CloudDownload /> : <WifiOff />}
          {online ? 'Занятия без сети' : 'Нет сети · сохранённые занятия'}
        </summary>
        <p>Сохраните материалы заранее. Дневник школы, личные записи и медиа не входят в загрузку.</p>
        <div className="mobile-row">
          <button type="button" disabled={!online || busy || complete} onClick={save}>
            {complete ? <Check /> : <Download />}
            {complete ? 'Сохранено' : 'Сохранить все уроки'}
          </button>
        </div>
        <span role="status">{message}</span>
      </details>
    </>
  )
}
