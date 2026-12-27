import { useEffect, useRef, useState } from 'react'
import { History as ClockHistory, X } from 'lucide-react'
import { roles, type Role, type SchoolSession } from '../../packages/contracts'
import { grades, attendance, type ScheduledLesson } from '../../packages/contracts/schedule'
import './history.css'
type Snapshot = Pick<ScheduledLesson, 'mark' | 'grade' | 'feedback'>
type Revision = {
  role: Role
  mine: boolean
  version: number
  changed: number
  previous: Snapshot
  result: Snapshot
}
const fields = { mark: 'Посещаемость', grade: 'Оценка', feedback: 'Комментарий' }
function value(s: Snapshot, k: keyof Snapshot) {
  if (k === 'mark') return s.mark ? attendance[s.mark] : 'Нет отметки'
  if (k === 'grade') return s.grade ? grades[s.grade] : 'Без оценки'
  return s.feedback || 'Без комментария'
}
export default function History({
  lesson,
  name,
  session,
  expire,
}: {
  lesson: ScheduledLesson
  name?: string
  session: SchoolSession
  expire: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [rows, set] = useState<Revision[]>()
  const [failed, fail] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function open() {
    if (dialog.current?.open) return
    request.current?.abort()
    dialog.current?.showModal()
    fail(false)
    set(undefined)
    const controller = new AbortController()
    request.current = controller
    try {
      const r = await fetch('/api/history', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
        },
        body: JSON.stringify({ id: lesson.id, child: lesson.child }),
      })
      if (controller.signal.aborted || !dialog.current?.open) return
      if (r.status === 401 || r.status === 403) return expire()
      if (!r.ok) throw Error()
      const history = await r.json()
      if (!controller.signal.aborted && dialog.current?.open) set(history)
    } catch {
      if (!controller.signal.aborted) fail(true)
    }
  }
  return (
    <>
      <button className="back" onClick={open}>
        <ClockHistory size={16} />
        История
      </button>
      <dialog
        className="grade-history"
        ref={dialog}
        aria-label="История изменений"
        onClose={() => {
          if (dialog.current?.open) return
          request.current?.abort()
          set(undefined)
        }}
      >
        <div className="row">
          <h2>История изменений</h2>
          <button className="back" aria-label="Закрыть историю" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <strong>
          {name} · {lesson.title}
        </strong>
        <p>
          {lesson.date.split('-').reverse().join('.')} · {lesson.start}
        </p>
        {failed ? (
          <p role="alert">Не удалось получить историю. Проверьте доступ и откройте её ещё раз.</p>
        ) : !rows ? (
          <p role="status">Загрузка…</p>
        ) : !rows.length ? (
          <p>С начала ведения истории изменений нет.</p>
        ) : (
          rows.map((r) => (
            <section key={r.version}>
              <strong>
                {roles[r.role]}
                {r.mine ? ' · Вы' : ''}
              </strong>{' '}
              · {new Date(r.changed).toLocaleString('ru-RU')}
              {(Object.keys(fields) as (keyof Snapshot)[])
                .filter((k) => r.previous[k] !== r.result[k])
                .map((k) => (
                  <div key={k}>
                    <h3>{fields[k]}</h3>
                    <div className="change-pair">
                      <div>
                        <small>Было</small>
                        {value(r.previous, k)}
                      </div>
                      <div>
                        <small>Стало</small>
                        {value(r.result, k)}
                      </div>
                    </div>
                  </div>
                ))}
            </section>
          ))
        )}
      </dialog>
    </>
  )
}
