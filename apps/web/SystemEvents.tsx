import { useState } from 'react'
import type { SystemEvent } from '../../packages/contracts/admin'

const labels: Record<SystemEvent['kind'], string> = {
  activation: 'Аккаунт активирован',
  login: 'Вход выполнен',
  logout: 'Сеанс завершён',
  account: 'Изменены параметры входа',
  refused: 'Запрос на вход или изменение доступа отклонён',
  factor: 'Код второго фактора не принят',
  rejected: 'Изменение отклонено',
  school: 'Изменены настройки школы',
  roster: 'Изменён состав классов или учеников',
  access: 'Обновлены права или приглашения',
}
const failures = new Set(['factor', 'rejected', 'refused'])
const stamp = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'medium' })

export default function SystemEvents({ items }: { items: SystemEvent[] }) {
  const [filter, set] = useState('all')
  const visible = items.filter((e) => filter === 'all' || failures.has(e.kind) === (filter === 'alerts'))
  return (
    <section className="panel admin-events" aria-label="Системные события">
      <div className="row">
        <h2>
          Системные события <span className="badge">{visible.length}</span>
        </h2>
        <label>
          Показывать{' '}
          <select value={filter} onChange={(e) => set(e.target.value)}>
            <option value="all">Все события</option>
            <option value="alerts">Отклонённые действия</option>
            <option value="done">Выполненные действия</option>
          </select>
        </label>
      </div>
      <p>Последние 80 событий школы по местному времени. Имена, логины и тексты записей скрыты.</p>
      {!visible.length && <p role="status">В этой группе пока нет событий.</p>}
      <ol>
        {visible.map(({ occurred, kind }, i) => (
          <li key={occurred + kind + i} data-alert={failures.has(kind)}>
            <time dateTime={occurred}>{stamp.format(new Date(occurred))}</time>
            <span>{labels[kind]}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
