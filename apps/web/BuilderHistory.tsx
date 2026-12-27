import { useEffect, useState, useRef } from 'react'
import type { Created, Draft } from '../../packages/contracts/builder'
import type { SchoolSession } from '../../packages/contracts'
type Revision = { version: number; saved: string; draft: Draft }
type Props = {
  session: SchoolSession
  lesson: Created
  expire: () => void
  restored: (items: Created[]) => void
}
export default function BuilderHistory(props: Props) {
  return <History key={props.lesson.id + '-' + props.lesson.version} {...props} />
}
function History({ session, lesson, expire, restored }: Props) {
  const [versions, set] = useState<Revision[]>()
  const [busy, lock] = useState(false)
  const [error, warn] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function load(source?: number) {
    if (request.current) return
    if (
      source &&
      !confirm(
        'Восстановить версию ' +
          source +
          ' в черновик? Текущая редакция останется в истории. Для общей библиотеки потребуется повторная проверка.',
      )
    )
      return
    const abort = new AbortController()
    request.current = abort
    lock(true)
    warn('')
    try {
      const r = await fetch(source ? '/api/builder' : '/api/revisions', {
        method: 'POST',
        headers: {
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
          'Content-Type': 'application/json',
        },
        signal: abort.signal,
        body: JSON.stringify(
          source
            ? { kind: 'restore', id: lesson.id, version: lesson.version, source }
            : { id: lesson.id },
        ),
      })
      if (abort.signal.aborted) return
      if (r.status === 401 || r.status === 403) return expire()
      if (!r.ok) throw Error()
      const data = await r.json()
      if (abort.signal.aborted) return
      if (source) restored(data)
      else set(data)
    } catch {
      if (!abort.signal.aborted) warn('Не удалось открыть версию. Обновите список уроков.')
    } finally {
      if (request.current === abort) {
        request.current = null
        if (!abort.signal.aborted) lock(false)
      }
    }
  }
  return (
    <details
      className="revision-panel"
      onToggle={(e) => {
        if (e.currentTarget.open && !versions) void load()
      }}
    >
      <summary>История версий</summary>
      {busy && <p role="status">Загрузка…</p>}
      {error && <p role="alert">{error}</p>}
      {versions?.length === 0 && <p>Ранее сохранённых редакций пока нет.</p>}
      {versions?.map((v) => (
        <div key={v.version} className="build-item">
          <strong>
            Версия {v.version} · {v.draft.title}
          </strong>
          <small>В архиве с {new Date(v.saved).toLocaleString('ru-RU')}</small>
          <details>
            <summary>Вопросы · {v.draft.scenes.length}</summary>
            {v.draft.scenes.map((s, i) => (
              <p key={i}>
                {i + 1}. {s.question}
                <br />
                {s.options.join(' · ')}
              </p>
            ))}
          </details>
          <button disabled={busy} onClick={() => load(v.version)}>
            Восстановить версию {v.version}
          </button>
        </div>
      ))}
    </details>
  )
}
