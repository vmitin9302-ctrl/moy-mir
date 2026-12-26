import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays } from 'lucide-react'
import type { SchoolActions } from './School'
import type { SchoolClosure, CalendarAction } from '../../packages/contracts/calendar'
import './calendar.css'

const dateText = (day: string) => day.split('-').reverse().join('.')

export default function SchoolCalendar({ session, expire }: Pick<SchoolActions, 'session' | 'expire'>) {
  const [periods, setPeriods] = useState<SchoolClosure[]>([])
  const [busy, lock] = useState(true)
  const [error, warn] = useState('')
  const [message, notify] = useState('')
  const [confirm, request] = useState<number>()
  async function sync(action?: CalendarAction, signal?: AbortSignal) {
    lock(true)
    warn('')
    notify('')
    try {
      const response = await fetch('/api/calendar', {
        method: action ? 'POST' : 'GET',
        headers: {
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
          'Content-Type': 'application/json',
        },
        body: action ? JSON.stringify(action) : undefined,
        cache: 'no-store',
        signal,
      })
      if (signal?.aborted) return
      if (response.status === 401 || response.status === 403) {
        expire()
        return
      }
      if (response.status === 409) {
        warn(
          'В выбранные даты уже есть занятия или другой неучебный период. Измените даты или сначала перенесите занятия.',
        )
        return
      }
      if (response.status === 400) {
        warn('Проверьте название и границы периода.')
        return
      }
      if (!response.ok) throw Error()
      const list = await response.json()
      if (signal?.aborted) return
      setPeriods(list)
      request(undefined)
      if (action) notify(action.kind === 'add' ? 'Период добавлен.' : 'Период убран.')
      return true
    } catch {
      if (!signal?.aborted)
        warn('Не удалось обновить календарь. Обновите страницу и проверьте список периодов.')
    } finally {
      if (!signal?.aborted) lock(false)
    }
  }
  useEffect(() => {
    const controller = new AbortController()
    void sync(undefined, controller.signal)
    return () => controller.abort()
  }, [])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const field = (key: string) => String(data.get(key) ?? '').trim()
    const from = field('from')
    const to = field('to') || from
    if (to < from) {
      notify('')
      warn('Последний день должен быть не раньше первого.')
      return
    }
    if (
      await sync({
        kind: 'add',
        name: field('name'),
        type: field('type') === 'vacation' ? 'vacation' : 'holiday',
        from,
        to,
      })
    )
      form.reset()
  }
  return (
    <section className="school-calendar" aria-label="Школьный календарь">
      <form className="panel" onSubmit={save}>
        <h2>Неучебные дни</h2>
        <p>Период действует для всей школы. Повторяющиеся занятия пропустят эти даты.</p>
        <label>
          Название периода
          <input
            name="name"
            required
            maxLength={100}
            pattern=".*\S.*"
            placeholder="Например, весенние каникулы"
          />
        </label>
        <label>
          Тип периода
          <select name="type" aria-label="Тип периода">
            <option value="vacation">Каникулы</option>
            <option value="holiday">Праздник</option>
          </select>
        </label>
        <div className="calendar-range">
          <label>
            Первый день
            <input type="date" name="from" min="2000-01-01" max="2099-12-31" required />
          </label>
          <label>
            Последний день
            <input type="date" name="to" min="2000-01-01" max="2099-12-31" />
          </label>
        </div>
        <small>Обе даты включены. Для одного дня заполните только первую дату.</small>
        <button className="primary" disabled={busy}>
          Добавить период
        </button>
        {error && <p role="alert">{error}</p>}
        {message && (
          <p role="status" className="success">
            {message}
          </p>
        )}
      </form>
      <div className="panel">
        <h2>Календарь школы</h2>
        {!periods.length && (
          <p>
            {busy
              ? 'Загружаем календарь…'
              : error
                ? 'Проверьте список после обновления.'
                : 'Пока нет неучебных периодов.'}
          </p>
        )}
        <ul>
          {periods.map((p) => (
            <li key={p.id}>
              <span className="icon">
                <CalendarDays />
              </span>
              <div className="admin-name">
                <strong>{p.name}</strong>
                <small>
                  {p.type === 'holiday' ? 'Праздник' : 'Каникулы'} · {dateText(p.from)}
                  {p.from !== p.to ? ' — ' + dateText(p.to) : ''}
                </small>
                {confirm === p.id && (
                  <small>Эти даты снова станут доступны. Расписание останется без изменений.</small>
                )}
              </div>
              <div className="admin-tools">
                {confirm === p.id ? (
                  <>
                    <button disabled={busy} onClick={() => void sync({ kind: 'remove', id: p.id })}>
                      Подтвердить
                    </button>
                    <button disabled={busy} onClick={() => request(undefined)}>
                      Отмена
                    </button>
                  </>
                ) : (
                  <button disabled={busy} onClick={() => request(p.id)}>
                    Убрать
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
