import { useState, type ReactNode } from 'react'
import type { SchoolSession } from '../../packages/contracts'
export function School({
  children,
}: {
  children: (session: SchoolSession, logout: () => Promise<void>) => ReactNode
}) {
  const [session, setSession] = useState<SchoolSession>()
  const [error, setError] = useState('')
  const [pending, wait] = useState(false)
  async function logout() {
    try {
      const response = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Context': session!.context },
        body: '{}',
      })
      if (![200, 401, 403].includes(response.status)) throw Error()
      setError('')
    } catch {
      setError('Сервер недоступен. Закройте браузер для завершения работы.')
    }
    setSession(undefined)
  }
  if (session) return children(session, logout)
  return (
    <main className="mm gate">
      <strong className="brand">
        <img width="43" src="/mark.svg" alt="" />
        Мой мир
      </strong>
      <h1>Вход в школу</h1>
      <p>
        Тестовый режим для вымышленных профилей. Введите ключ своей роли из локального файла
        school-keys.json.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const key = String(new FormData(e.currentTarget).get('key')).trim()
          wait(true)
          try {
            const response = await fetch('/api/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ key }),
            })
            if (!response.ok) {
              setError(
                response.status === 429
                  ? 'Подождите минуту и повторите вход.'
                  : 'Проверьте ключ доступа.',
              )
              return
            }
            setSession(await response.json())
          } catch {
            setError('Не удалось подключиться к школе.')
          } finally {
            wait(false)
          }
        }}
      >
        <label>
          Ключ доступа
          <input type="password" name="key" required autoComplete="off" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={pending} className="primary">
          Войти
        </button>
      </form>
    </main>
  )
}
