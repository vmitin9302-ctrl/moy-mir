import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CircleUserRound, KeyRound, LogOut, X } from 'lucide-react'
import { roles, type SchoolSession } from '../../packages/contracts'
import './school.css'

type Mode = 'login' | 'activate' | 'reset' | 'change'
export type SchoolActions = {
  session: SchoolSession
  logout: () => Promise<void>
  account: () => void
  expire: () => void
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
        if (response.ok) setSession(await response.json())
        else if (![401, 403].includes(response.status)) throw Error()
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
    setMode(next)
    setChanged(false)
    setError('')
  }

  function expire() {
    lock(true)
    setSession(undefined)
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

  async function post(endpoint: string, payload: Record<string, string>) {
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
    if (pending) return
    wait(true)
    try {
      const response = await post(endpoint, {})
      if (response.status === 401 || response.status === 403) return expire()
      if (response.status !== 200) throw Error()
      retry(undefined)
      setSession(undefined)
      reset()
    } catch {
      retry(endpoint)
      reset()
    } finally {
      wait(false)
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const form = e.currentTarget
    const fields = new FormData(form)
    const field = (name: string) => String(fields.get(name) ?? '')
    const password = field('password')
    setChanged(false)
    setError('')
    if (!authenticating && password !== field('repeat')) {
      setError('Пароли не совпадают. Проверьте оба поля.')
      return
    }
    wait(true)
    try {
      const response = authenticating
        ? await post('login', { login: field('login').trim(), password })
        : changing
          ? await post('password', { currentPassword: field('currentPassword'), password })
          : await post('activate', { code: field('code').trim(), password })
      if (!response.ok) {
        if (changing && [401, 403].includes(response.status)) return expire()
        if (response.status === 429) setError('Слишком много попыток. Подождите и попробуйте снова.')
        else if (![400, 401, 403].includes(response.status)) throw Error()
        else if (authenticating) setError('Проверьте логин и пароль.')
        else if (changing) setError('Проверьте текущий пароль и требования к новому.')
        else setError('Проверьте код и пароль. Если приглашение истекло, запросите новое в школе.')
        return
      }
      const next: SchoolSession = await response.json()
      if (!form.isConnected) return
      form.reset()
      setSession(next)
      if (changing) setChanged(true)
      else reset()
    } catch {
      setError('Не удалось подключиться к школе. Проверьте соединение и попробуйте ещё раз.')
    } finally {
      wait(false)
    }
  }

  if (restoring)
    return (
      <main className="mm gate" role="status">
        Проверяем сеанс…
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
  if (session)
    return (
      <>
        {children({
          session,
          refresh: setSession,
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
                  {roles[session.profile.role]} · {session.profile.school}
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
        <span className="badge">Тестовая школа</span>
      </header>
      <div className="school-card">
        <section className="school-welcome">
          <span className="over">Школа и дом</span>
          <strong>Учимся вместе</strong>
          <p>Уроки, домашние задания и дневник в одном месте.</p>
        </section>
        <section className="school-fields">
          {!authenticating && (
            <button className="back" disabled={pending} onClick={() => reset()}>
              <ArrowLeft />
              Ко входу
            </button>
          )}
          <h1>{titles[mode]}</h1>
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
              </>
            ) : (
              <>
                <label>
                  Код приглашения
                  <input required name="code" type="password" autoComplete="one-time-code" />
                </label>
                <PasswordFields />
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
      <footer>Используйте только тестовые профили и отдельный пароль для этой версии.</footer>
    </main>
  )
}
