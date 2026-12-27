import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CircleUserRound, KeyRound, LogOut, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { roles, type SchoolSession } from '../../packages/contracts'
import './school.css'
import { OfflineTools } from './Mobile'
import { WelcomeArt } from './Studio'

type Mode = 'login' | 'activate' | 'reset' | 'change'
export type SchoolActions = {
  session: SchoolSession
  logout: () => Promise<void>
  account: () => void
  expire: (context?: string) => void
  refresh: (session: SchoolSession) => void
}
const titles = {
  login: 'Вход в школу',
  activate: 'Первый вход',
  reset: 'Восстановление доступа',
  change: 'Аккаунт',
}
const submitLabels = {
  login: 'Войти',
  activate: 'Активировать',
  reset: 'Сбросить пароль',
  change: 'Сменить пароль',
}

function PasswordFields() {
  return (
    <>
      <label>
        Новый пароль
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          aria-describedby="password-help"
        />
      </label>
      <small id="password-help">От 12 до 128 символов. Пробелы учитываются.</small>
      <label>
        Повторите пароль
        <input
          type="password"
          name="repeat"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
        />
      </label>
    </>
  )
}

export function School({ children }: { children: (actions: SchoolActions) => ReactNode }) {
  const [session, setSession] = useState<SchoolSession>()
  const active = useRef<string | undefined>(undefined)
  const authenticatingNow = useRef(false)
  const [leaving, setLeaving] = useState(false)
  function adopt(next?: SchoolSession) {
    active.current = next?.context
    setSession(next)
  }
  const [challenge, challengeTo] = useState<{ ticket: string; uri?: string; secret?: string }>()
  const [mode, setMode] = useState<Mode>('login')
  const [restoring, restore] = useState(true)
  const [expired, lock] = useState(false)
  const [error, setError] = useState('')
  const [pending, wait] = useState(false)
  const [changed, setChanged] = useState(false)
  const [failedExit, retry] = useState<'logout' | 'logout-all'>()
  const dialog = useRef<HTMLDialogElement>(null)
  const authenticating = mode === 'login'
  const changing = mode === 'change'

  useEffect(() => {
    const controller = new AbortController()
    async function resume() {
      try {
        const response = await fetch('/api/session', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.ok) {
          const next = await response.json()
          if (!controller.signal.aborted) adopt(next)
        } else if (![401, 403].includes(response.status)) throw Error()
      } catch {
        if (!controller.signal.aborted) setError('Не удалось проверить сеанс. Попробуйте войти снова.')
      } finally {
        if (!controller.signal.aborted) restore(false)
      }
    }
    void resume()
    return () => controller.abort()
  }, [])

  function reset(next: Mode = 'login') {
    challengeTo(undefined)
    setMode(next)
    setChanged(false)
    setError('')
  }

  function expire(expected = session?.context) {
    // A late denial or timer from an old session cannot expire a newer login.
    if (active.current !== expected) return
    lock(true)
    adopt()
    retry(undefined)
    reset()
  }

  useEffect(() => {
    if (!session?.context) return
    const timer = setTimeout(expire, Math.max(0, session.until - Date.now()))
    const check = () => {
      if (Date.now() >= session.until) expire()
    }
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [session])

  useEffect(() => {
    if (changing) dialog.current?.showModal()
  }, [changing])

  async function post(endpoint: string, payload: Record<string, string | boolean>) {
    return fetch('/api/' + endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session ? { 'X-Context': session.context } : {}),
      },
      body: JSON.stringify(payload),
    })
  }

  async function logout(endpoint: 'logout' | 'logout-all' = 'logout') {
    if (authenticatingNow.current || active.current !== session?.context) return
    authenticatingNow.current = true
    setLeaving(true)
    wait(true)
    try {
      const response = await post(endpoint, {})
      if (response.status === 401 || response.status === 403) return expire()
      if (response.status !== 200) throw Error()
      retry(undefined)
      adopt()
      reset()
    } catch {
      retry(endpoint)
      reset()
    } finally {
      authenticatingNow.current = false
      setLeaving(false)
      wait(false)
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (authenticatingNow.current) return
    const form = e.currentTarget
    const fields = new FormData(form)
    const field = (name: string) => String(fields.get(name) ?? '')
    const password = field('password')
    setChanged(false)
    setError('')
    if (!challenge && !authenticating && password !== field('repeat')) {
      setError('Пароли не совпадают. Проверьте оба поля.')
      return
    }
    authenticatingNow.current = true
    wait(true)
    try {
      const response = challenge
        ? await post('mfa', { ticket: challenge.ticket, otp: field('otp') })
        : authenticating
          ? await post('login', {
              login: field('login').trim(),
              password,
              enroll: fields.has('enroll'),
            })
          : changing
            ? await post('password', { currentPassword: field('currentPassword'), password })
            : await post('activate', {
                code: field('code').trim(),
                password,
                enroll: fields.has('enroll'),
              })
      if (response.status === 202) {
        const challengeData = await response.json()
        if (!form.isConnected) return
        form.reset()
        challengeTo(challengeData)
        return
      }
      if (!response.ok) {
        if (changing && [401, 403].includes(response.status)) return expire()
        if (response.status === 429) setError('Слишком много попыток. Подождите и попробуйте снова.')
        else if (![400, 401, 403].includes(response.status)) throw Error()
        else if (challenge)
          setError('Нужен новый код из приложения. Если прошло 5 минут, начните вход заново.')
        else if (authenticating) setError('Проверьте логин и пароль.')
        else if (changing) setError('Проверьте текущий пароль и требования к новому.')
        else setError('Проверьте код и пароль. Если приглашение истекло, запросите новое в школе.')
        return
      }
      const next: SchoolSession = await response.json()
      if (!form.isConnected) return
      form.reset()
      adopt(next)
      if (changing) setChanged(true)
      else reset()
    } catch {
      setError('Не удалось подключиться к школе. Проверьте соединение и попробуйте ещё раз.')
    } finally {
      authenticatingNow.current = false
      wait(false)
    }
  }

  if (restoring || leaving)
    return (
      <main className="mm gate" role="status">
        {leaving ? 'Завершаем сеанс…' : 'Проверяем сеанс…'}
      </main>
    )
  if (expired || failedExit)
    return (
      <main className="mm gate">
        <h1>{expired ? 'Сеанс завершён' : 'Выход не подтверждён'}</h1>
        <p>
          {expired
            ? 'Перед входом отключите трансляцию на общую доску.'
            : 'Не удалось связаться с сервером. Проверьте соединение и повторите выход.'}
        </p>
        <button
          className="primary"
          disabled={pending}
          onClick={() => (failedExit ? void logout(failedExit) : lock(false))}
        >
          {failedExit ? 'Повторить выход' : 'Ко входу'}
        </button>
      </main>
    )

  const feedback = error ? <p role="alert">{error}</p> : null
  if (challenge)
    return (
      <main className="mm mfa-page">
        <header>
          <strong className="brand">
            <img width="43" src="/mark.svg" alt="" />
            Мой мир
          </strong>
        </header>
        <section className="school-fields">
          <button className="back" disabled={pending} onClick={() => reset()}>
            <ArrowLeft />
            Ко входу
          </button>
          <h1>{challenge.uri ? 'Подключите второй фактор' : 'Подтвердите вход'}</h1>
          {challenge.uri ? (
            <>
              <p>
                В приложении для одноразовых кодов добавьте аккаунт и отсканируйте QR-код. Не передавайте
                этот ключ другим людям.
              </p>
              <QRCodeSVG
                title="Код для настройки приложения"
                value={challenge.uri}
                size={180}
                marginSize={3}
              />
              <details>
                <summary>Ввести ключ вручную</summary>
                <code>{challenge.secret}</code>
              </details>
            </>
          ) : (
            <p>
              Введите текущий шестизначный код из приложения. Если вы уже вводили этот код, дождитесь
              следующего.
            </p>
          )}
          <form className="school-form" onSubmit={submit}>
            <label>
              Одноразовый код
              <input
                name="otp"
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoFocus
                required
              />
            </label>
            {feedback}
            <button className="primary" disabled={pending}>
              Подтвердить вход
            </button>
          </form>
        </section>
      </main>
    )
  if (session)
    return (
      <>
        {children({
          session,
          refresh: (next) => {
            if (active.current === session.context && !authenticatingNow.current) adopt(next)
          },
          logout: () => logout(),
          account: () => reset('change'),
          expire,
        })}
        {changing && (
          <dialog
            className="mm school-dialog"
            aria-labelledby="account-title"
            ref={dialog}
            onCancel={(e) => {
              if (pending) e.preventDefault()
            }}
            onClose={() => reset()}
          >
            <div className="row">
              <h1 id="account-title">Аккаунт</h1>
              <button
                className="back"
                aria-label="Закрыть"
                disabled={pending}
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className="school-id">
              <CircleUserRound />
              <div>
                <strong>{session.login}</strong>
                <small>
                  {roles[session.profile.role]}
                  {session.profile.role !== 'admin' ? ' · ' + session.profile.school : ''} ·{' '}
                  {session.mfa ? 'Включён второй фактор' : 'Вход по паролю'}
                </small>
              </div>
            </div>
            <form className="school-form" onSubmit={submit}>
              <input hidden readOnly name="login" autoComplete="username" value={session.login} />
              <label>
                Текущий пароль
                <input type="password" name="currentPassword" autoComplete="current-password" required />
              </label>
              <PasswordFields />
              {feedback}
              {changed && (
                <p role="status" className="success">
                  Пароль изменён.
                </p>
              )}
              <button disabled={pending} className="primary">
                <KeyRound />
                Сменить пароль
              </button>
            </form>
            <button
              className="back school-all"
              disabled={pending}
              onClick={() => void logout('logout-all')}
            >
              <LogOut />
              Выйти на всех устройствах
            </button>
          </dialog>
        )}
      </>
    )

  return (
    <main className="mm school-access">
      <header>
        <strong className="brand">
          <img width="43" src="/mark.svg" alt="" />
          Мой мир
        </strong>
        <span className="badge">1 класс</span>
      </header>
      <div className="school-card">
        <section className="school-welcome">
          <WelcomeArt />
          <span className="over">Школа и дом</span>
          <strong>Учимся вместе</strong>
          <p>Уроки, домашние задания и дневник для первого класса.</p>
        </section>
        <section className="school-fields">
          {!authenticating && (
            <button className="back" disabled={pending} onClick={() => reset()}>
              <ArrowLeft />
              Ко входу
            </button>
          )}
          <h1>{titles[mode]}</h1>
          {authenticating && <p>Родителям нужны логин и пароль от учителя.</p>}
          {!authenticating && (
            <p>
              {mode === 'reset'
                ? 'Попросите в школе новое приглашение. Введите полученный код и придумайте новый пароль.'
                : 'Введите одноразовый код от школы и создайте пароль. После входа вы увидите свой логин в разделе «Аккаунт».'}
            </p>
          )}
          <form className="school-form" key={mode} onSubmit={submit}>
            {authenticating ? (
              <>
                <label>
                  Логин
                  <input
                    required
                    name="login"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </label>
                <label>
                  Пароль
                  <input required name="password" type="password" autoComplete="current-password" />
                </label>
                <label className="enroll">
                  <input type="checkbox" name="enroll" />
                  Настроить второй фактор при входе
                </label>
              </>
            ) : (
              <>
                <label>
                  Код приглашения
                  <input required name="code" type="password" autoComplete="one-time-code" />
                </label>
                <PasswordFields />
                <label className="enroll">
                  <input type="checkbox" name="enroll" />
                  Подключить приложение для одноразовых кодов
                </label>
                <small>Для администратора и директора второй фактор обязателен.</small>
              </>
            )}
            {feedback}
            <button disabled={pending} className="primary">
              {submitLabels[mode]}
              <ArrowRight />
            </button>
          </form>
          {authenticating && (
            <div className="row">
              <button className="back" disabled={pending} onClick={() => reset('activate')}>
                Первый вход
              </button>
              <button className="back" disabled={pending} onClick={() => reset('reset')}>
                Забыли пароль?
              </button>
            </div>
          )}
        </section>
      </div>
      <button
        className="back practice-without-login"
        onClick={() => {
          location.hash = 'practice'
          location.reload()
        }}
      >
        Заниматься без входа
      </button>
      <OfflineTools />
      <footer>Используйте только тестовые профили и отдельный пароль для этой версии.</footer>
    </main>
  )
}
