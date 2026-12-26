import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bell, CheckCheck, LockKeyhole, Mail, RefreshCw, Send } from 'lucide-react'
import { roles, type SchoolSession, type Pupil } from '../../packages/contracts'
import type { Contact, Inbox, MessageAction } from '../../packages/contracts/messages'
import './messages.css'

type Props = {
  session: SchoolSession
  pupil: Pupil
  expire: () => void
  onUnread: (n: number) => void
}
const label = (person: Contact) => roles[person.role] + ' №' + person.id
const date = (stamp: number) =>
  new Date(stamp).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })

export default function Messages(props: Props) {
  const { session, pupil } = props
  if (!session.profile.children.includes(pupil.child)) return null
  return (
    <Mailbox
      key={JSON.stringify([session.context, session.profile.schoolId, pupil.child])}
      {...props}
    />
  )
}

function Mailbox({ session, pupil, expire, onUnread }: Props) {
  const { child } = pupil
  const [box, show] = useState<Inbox>()
  const [peer, select] = useState<number>()
  const [drafts, write] = useState<Record<number, string>>({})
  const [error, warn] = useState('')
  const [info, notify] = useState('')
  const [busy, lock] = useState(false)
  const pending = useRef<AbortController | undefined>(undefined)
  const polling = useRef(false)
  const callbacks = useRef({ expire, onUnread })
  callbacks.current = { expire, onUnread }
  const contacts = box?.contacts.filter((c) => c.child === child) ?? []
  const all = box?.messages.filter((m) => m.child === child) ?? []
  const notifications = box?.notifications.filter((n) => n.child === child) ?? []
  const selected = contacts.find((c) => c.id === peer)
  const thread = all.filter((m) => m.peer === peer)
  const text = peer ? (drafts[peer] ?? '') : ''
  const unread = [
    ...all.filter((m) => !m.mine && !m.read).map((m) => 'm:' + m.id),
    ...notifications.filter((n) => !n.read).map((n) => n.id),
  ]
  const other = session.profile.pupils.filter((p) => p.child !== child && box?.byChild[p.child])

  async function refresh(actions: MessageAction[] = [], background = false) {
    if (pending.current) {
      if (background || !polling.current) return
      // A manual action takes priority over an in-flight background refresh.
      pending.current.abort()
    }
    polling.current = background
    const controller = new AbortController()
    pending.current = controller
    const signal = controller.signal
    if (!background) {
      lock(true)
      notify('')
      warn('')
    }
    try {
      for (const action of actions.length ? actions : [undefined]) {
        const response = await fetch('/api/messages', {
          method: action ? 'POST' : 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Context': session.context,
            'X-School': String(session.profile.schoolId),
          },
          body: action && JSON.stringify(action),
          cache: 'no-store',
          signal,
        })
        if (signal.aborted) return
        if (response.status === 401 || (response.status === 403 && !action))
          return callbacks.current.expire()
        if (response.status === 403 || response.status === 409) {
          warn('Состав участников или уведомления изменились. Обновите сообщения.')
          return
        }
        if (response.status === 400) {
          warn('Проверьте получателя и текст сообщения.')
          return
        }
        if (!response.ok) throw Error()
        const result: Inbox = await response.json()
        if (signal.aborted) return
        show(result)
        callbacks.current.onUnread(result.unread)
        const current = result.contacts.filter((c) => c.child === child)
        const latest = result.messages.find((m) => m.child === child && !m.mine && !m.read)
        select((id) => (current.some((c) => c.id === id) ? id : (latest?.peer ?? current[0]?.id)))
        if (action?.kind === 'send') {
          write((prev) => ({ ...prev, [action.to]: '' }))
          notify('Сообщение отправлено.')
        }
      }
      if (actions[0]?.kind === 'read') notify('Отмечено как прочитанное.')
      if (!actions.length) warn('')
    } catch {
      if (!signal.aborted)
        warn('Не удалось обновить сообщения. Проверьте соединение и обновите список.')
    } finally {
      if (!signal.aborted) {
        pending.current = undefined
        if (!background) lock(false)
      }
    }
  }
  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh([], true)
    }, 20000)
    return () => {
      window.clearInterval(timer)
      pending.current?.abort()
      pending.current = undefined
    }
  }, [])

  function read(ids: string[]) {
    const batch: MessageAction[] = []
    for (let i = 0; i < ids.length; i += 100)
      batch.push({ kind: 'read', child, ids: ids.slice(i, i + 100) })
    void refresh(batch)
  }
  function send(e: FormEvent) {
    e.preventDefault()
    if (selected && text.trim() && !busy)
      void refresh([{ kind: 'send', child, to: selected.id, body: text.trim() }])
  }
  const readButton = (id: string) => (
    <button className="back" disabled={busy} onClick={() => read([id])}>
      <CheckCheck size={17} />
      Отметить как прочитанное
    </button>
  )
  return (
    <section className="mailbox" aria-label="Личная переписка">
      <div className="row">
        <h2>
          <Mail size={24} />
          {pupil.name} · Непрочитано {unread.length}
        </h2>
        <div className="mail-tools">
          {unread.length > 0 && (
            <button className="back" disabled={busy} onClick={() => read(unread)}>
              <CheckCheck size={18} />
              Прочитать всё
            </button>
          )}
          <button className="back" disabled={busy} onClick={() => void refresh()}>
            <RefreshCw size={17} />
            Обновить сообщения
          </button>
        </div>
      </div>
      {other.length > 0 && (
        <p className="mail-other">
          Непрочитанное у других учеников ·{' '}
          {other.map((p) => p.name + ' (' + box!.byChild[p.child] + ')').join(', ')}. Выберите
          нужного ученика вверху страницы.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {info && (
        <p role="status" className="success">
          {info}
        </p>
      )}
      {!box && busy && <p role="status">Загружаем переписку…</p>}
      {box && (
        <div className={'mail-columns' + (session.profile.role === 'parent' ? ' mail-family' : '')}>
          <div className="panel">
            <strong className="mail-title">
              <LockKeyhole size={19} />
              Личная переписка
            </strong>
            {contacts.length === 0 ? (
              <p>Для этого ученика пока нет доступных собеседников.</p>
            ) : (
              <>
                <form onSubmit={send}>
                  <label>
                    Собеседник
                    <select
                      aria-label="Собеседник"
                      value={peer ?? ''}
                      disabled={busy}
                      onChange={(e) => {
                        select(Number(e.target.value))
                        notify('')
                      }}
                    >
                      {contacts.map((c) => {
                        const count = all.filter(
                          (m) => m.peer === c.id && !m.mine && !m.read,
                        ).length
                        return (
                          <option value={c.id} key={c.id}>
                            {label(c)}
                            {count ? ' · новых ' + count : ''}
                          </option>
                        )
                      })}
                    </select>
                  </label>
                  <label>
                    Текст сообщения
                    <textarea
                      disabled={busy || !selected}
                      required
                      maxLength={1200}
                      value={text}
                      onChange={(e) => {
                        if (peer) write({ ...drafts, [peer]: e.target.value })
                        notify('')
                      }}
                      placeholder="Напишите собеседнику…"
                    />
                  </label>
                  <div className="row">
                    <small>{text.length} / 1200</small>
                    <button className="primary" disabled={busy || !text.trim() || !selected}>
                      <Send size={18} />
                      Отправить сообщение
                    </button>
                  </div>
                </form>
                {!thread.length && <p>Здесь появятся ваши сообщения.</p>}
                <div className="mail-thread">
                  {selected &&
                    thread.map((m) => (
                      <article
                        className={m.mine ? 'mail-out' : m.read ? '' : 'mail-new'}
                        key={m.id}
                      >
                        <div className="row">
                          <b>{m.mine ? 'Вы' : label(selected)}</b>
                          <small>{date(m.created)}</small>
                        </div>
                        <div>{m.body}</div>
                        {m.mine ? (
                          <small>{m.read ? 'Прочитано' : 'Отправлено'}</small>
                        ) : (
                          !m.read && readButton('m:' + m.id)
                        )}
                      </article>
                    ))}
                </div>
              </>
            )}
          </div>
          {session.profile.role === 'parent' && (
            <aside className="panel">
              <strong className="mail-title">
                <Bell size={19} />
                Уведомления
              </strong>
              {!notifications.length && (
                <p>Здесь появятся обновления дневника, расписания и маршрута.</p>
              )}
              {notifications.map((n) => (
                <article className={n.read ? '' : 'mail-new'} key={n.id}>
                  <small>{date(n.created)}</small>
                  <strong>{n.title}</strong>
                  <div>{n.detail}</div>
                  {!n.read && readButton(n.id)}
                </article>
              ))}
            </aside>
          )}
        </div>
      )}
    </section>
  )
}
