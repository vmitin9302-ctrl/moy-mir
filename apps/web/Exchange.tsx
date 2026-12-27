import { useLayoutEffect, useRef, useState } from 'react'
import { Send, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import type { SchoolSession } from '../../packages/contracts'
import type { Review } from '../../packages/contracts/builder'
import './exchange.css'

type Share = { id: number; sent: boolean; login: string; title: string; version: number; count: number }
type Props = { session: SchoolSession; lessons: Review[]; expire: () => void; refresh: () => void }
const notes = {
  list: '',
  take: 'Копия добавлена в конструктор.',
  send: 'Урок отправлен.',
  decline: 'Предложение отклонено.',
  revoke: 'Отправка отозвана.',
}
export default function Exchange({ session, lessons, expire, refresh }: Props) {
  const [rows, list] = useState<Share[]>([])
  const [busy, lock] = useState(true)
  const [notice, tell] = useState('')
  const [error, warn] = useState('')
  const [login, type] = useState('')
  const [id, pick] = useState('')
  const mine = lessons.filter((v) => v.mine)
  const lesson = mine.find((v) => String(v.id) === id) ?? mine[0]
  const pending = useRef<AbortController | null>(null)
  async function sync(kind: keyof typeof notes, share?: number) {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    lock(true)
    warn('')
    tell('')
    try {
      const r = await fetch('/api/exchange', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
        },
        body: JSON.stringify(
          kind === 'send'
            ? { kind, id: lesson.id, version: lesson.version, login }
            : { kind, id: share },
        ),
      })
      if (signal.aborted) return
      if (r.status === 401 || r.status === 403) return expire()
      if (!r.ok) throw Error()
      const result = await r.json()
      if (signal.aborted) return
      list(result)
      tell(notes[kind])
      if (kind === 'take') refresh()
      if (kind === 'send') type('')
    } catch {
      if (!signal.aborted)
        warn(
          kind === 'send'
            ? 'Проверьте логин коллеги, версию урока и список уже отправленных копий.'
            : 'Обновите обмен. Возможно, предложение уже закрыто.',
        )
    } finally {
      if (pending.current === controller) {
        pending.current = null
        lock(false)
      }
    }
  }
  useLayoutEffect(() => {
    void sync('list')
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [session.context])
  return (
    <details className="panel exchange">
      <summary>Обмен уроками · Входящие {rows.filter((v) => !v.sent).length}</summary>
      <p>
        Отправьте коллеге из своей школы копию урока вместе с картинками и голосом. До принятия отправку
        можно отозвать. После принятия у коллеги останется независимый черновик.
      </p>
      {lesson && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!busy && login.trim()) void sync('send')
          }}
        >
          <label>
            Мой урок
            <select disabled={busy} value={lesson.id} onChange={(e) => pick(e.target.value)}>
              {mine.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} · версия {v.version} · № {v.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            Логин коллеги
            <input
              required
              disabled={busy}
              maxLength={100}
              value={login}
              onChange={(e) => type(e.target.value)}
              placeholder="Логин в вашей школе"
            />
          </label>
          <button className="primary" disabled={busy || !login.trim()}>
            <Send size={18} />
            Отправить копию
          </button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} onClick={() => sync('list')}>
        Обновить обмен
      </button>
      {rows.map((v) => (
        <div className="exchange-entry" key={v.id}>
          <div>
            <strong>{v.title}</strong>
            <div>
              {v.sent ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
              {v.sent ? 'Кому' : 'От кого'} · {v.login} · версия {v.version} · сцен {v.count}
            </div>
          </div>
          {!v.sent && (
            <button className="primary" disabled={busy} onClick={() => sync('take', v.id)}>
              Взять в конструктор
            </button>
          )}
          <button disabled={busy} onClick={() => sync(v.sent ? 'revoke' : 'decline', v.id)}>
            {v.sent ? 'Отозвать' : 'Отклонить'}
          </button>
        </div>
      ))}
    </details>
  )
}
