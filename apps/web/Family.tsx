import { useState } from 'react'
import type { SchoolSession } from '../../packages/contracts'

export function Family({
  session,
  current,
  change,
  refresh,
  expire,
  busy,
}: {
  session: SchoolSession
  current: number
  change: (school: number) => void
  refresh: (session: SchoolSession) => void
  expire: () => void
  busy: boolean
}) {
  const [error, setError] = useState('')
  const [saving, save] = useState(false)
  const schools = [session.profile, ...(session.family ?? [])]
  return (
    <div className="family-bar">
      {schools.length > 1 && (
        <label>
          Школа ребёнка
          <select
            value={current}
            disabled={busy || saving}
            onChange={(e) => change(Number(e.target.value))}
          >
            {schools.map((p) => (
              <option key={p.schoolId} value={p.schoolId}>
                {p.school} · {p.pupils.map((x) => x.name).join(', ') || 'Нет учеников'}
              </option>
            ))}
          </select>
        </label>
      )}
      <details>
        <summary>Добавить школу</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            const code = new FormData(form).get('code')
            save(true)
            setError('')
            try {
              const r = await fetch('/api/family', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Context': session.context },
                body: JSON.stringify({ code }),
              })
              if ([401, 403].includes(r.status)) return expire()
              if (!r.ok) {
                setError(
                  r.status === 400
                    ? 'Нужно действующее приглашение родителя из другой школы. Проверьте, подключена ли она.'
                    : 'Не удалось подключить школу. Повторите позже.',
                )
                return
              }
              const next: SchoolSession = await r.json()
              form.reset()
              refresh(next)
              const added = next.family?.find((p) => !schools.some((s) => s.schoolId === p.schoolId))
              if (added) change(added.schoolId)
            } catch {
              setError('Проверьте подключение к серверу.')
            } finally {
              save(false)
            }
          }}
        >
          <p>
            Введите одноразовый код родителя от другой школы. Для всех школ вы будете использовать
            текущий логин.
          </p>
          <label>
            Код приглашения
            <input required maxLength={128} name="code" type="password" autoComplete="off" />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy || saving}>
            Подключить школу
          </button>
        </form>
      </details>
    </div>
  )
}
