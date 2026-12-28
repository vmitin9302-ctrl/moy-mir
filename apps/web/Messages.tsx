import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Bell,
  CheckCheck,
  LockKeyhole,
  Mail,
  RefreshCw,
  Send,
  SlidersHorizontal,
} from 'lucide-react'
import NotificationSettings from './NotificationSettings'
import { roles, type SchoolSession, type Pupil } from '../../packages/contracts'
import type { Contact, DialogPage, Inbox, MessageAction } from '../../packages/contracts/messages'
import './messages.css'

type Draft = { text: string; requestId?: string }
export type MessageDrafts = Map<string, Record<number, Draft>>
type Props = {
  session: SchoolSession
  pupil: Pupil
  expire: () => void
  onUnread: (n: number) => void
  openSection: (name: string, entry?: number) => void
  savedDrafts: MessageDrafts
}
const label = (person: Contact) => roles[person.role] + ' №' + person.id
const date = (stamp: number) =>
  new Date(stamp).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })

export default function Messages(props: Props) {
  const { session, pupil } = props
  if (!session.profile.children.includes(pupil.child)) return null
  return (
    <Mailbox key={JSON.stringify([session.context, session.profile.schoolId, pupil.child])} {...props} />
  )
}

function Mailbox({ session, pupil, expire, onUnread, savedDrafts, openSection }: Props) {
  const { child } = pupil
  const [box, show] = useState<Inbox>()
  const page = useRef<DialogPage>({ kind: 'page', child })
  const history = useRef<number[]>([])
  const [search, typeSearch] = useState('')
  const [pendingFilter, setPendingFilter] = useState<boolean>()
  const { peer, query = '', unreadOnly = false } = page.current
  // This map belongs to a single signed-in adult. The desktop discards it on
  // sign-out, password rotation and before a lesson opens on a shared screen.
  const scope = JSON.stringify([session.profile.preferenceScope, session.profile.schoolId, child])
  const [drafts, setDrafts] = useState(() => savedDrafts.get(scope) ?? {})
  function write(id: number, draft?: Draft) {
    const next = { ...savedDrafts.get(scope) }
    if (draft) next[id] = draft
    else delete next[id]
    if (Object.keys(next).length) savedDrafts.set(scope, next)
    else savedDrafts.delete(scope)
    setDrafts(next)
  }
  const [error, warn] = useState('')
  const [info, notify] = useState('')
  const [busy, lock] = useState(false)
  const [settingsOpen, toggleSettings] = useState(false)
  const refreshQueued = useRef(false)
  const pending = useRef<AbortController | undefined>(undefined)
  const polling = useRef(false)
  const callbacks = useRef({ expire, onUnread })
  callbacks.current = { expire, onUnread }
  const contacts = box?.contacts.filter((c) => c.child === child) ?? []
  const all = box?.messages.filter((m) => m.child === child) ?? []
  const folded = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  const notifications =
    box?.notifications.filter(
      (n) =>
        n.child === child &&
        (!unreadOnly || !n.read) &&
        folded(n.title + ' ' + n.detail).includes(folded(query)),
    ) ?? []
  const selected = contacts.find((c) => c.id === peer)
  const thread = all.filter((m) => m.peer === peer)
  const text = peer ? (drafts[peer]?.text ?? '') : ''
  const unread = box?.byChild[child] ?? 0
  const other = session.profile.pupils.filter((p) => p.child !== child && box?.byChild[p.child])

  async function refresh(
    requested = page.current,
    cursors = history.current,
    action?: MessageAction,
    background = false,
  ) {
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
      if (box && requested.peer !== page.current.peer) {
        // Do not leave the previous contact or thread visible during a slow
        // switch. A failed load can now only retry the selected contact.
        history.current = []
        page.current = requested
        show({ ...box, peer: requested.peer, messages: [], more: false })
      }
      setPendingFilter(requested.unreadOnly)
      lock(true)
      notify('')
      warn('')
    }
    try {
      for (const command of action ? [action, requested] : [requested]) {
        const response = await fetch('/api/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Context': session.context,
            'X-School': String(session.profile.schoolId),
          },
          body: JSON.stringify(command),
          cache: 'no-store',
          signal,
        })
        if (signal.aborted) return
        if (
          response.status === 401 ||
          (response.status === 403 && command.kind === 'page' && !command.peer)
        )
          return callbacks.current.expire()
        if (response.status === 403 || response.status === 409) {
          if (command.kind === 'page') {
            page.current = { kind: 'page', child }
            history.current = []
            show(undefined)
          }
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
        callbacks.current.onUnread(result.unread)
        if (command.kind === 'page') {
          history.current = cursors
          page.current = { ...requested, peer: result.peer }
          show(result)
        } else if (command.kind === 'send') {
          write(command.to)
          typeSearch('')
          notify('Сообщение отправлено.')
        }
      }
      if (action?.kind === 'read' || action?.kind === 'readAll') notify('Отмечено как прочитанное.')
      if (!action) warn('')
      return true
    } catch {
      if (!signal.aborted) warn('Не удалось обновить сообщения. Проверьте соединение и обновите список.')
    } finally {
      if (!signal.aborted) {
        pending.current = undefined
        if (!background) {
          setPendingFilter(undefined)
          lock(false)
        }
        if (refreshQueued.current) {
          refreshQueued.current = false
          void refresh()
        }
      }
    }
  }
  useEffect(() => {
    void refresh()
    const update = () => {
      if (!document.hidden) void refresh(page.current, history.current, undefined, true)
    }
    const timer = window.setInterval(update, 20000)
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
      pending.current?.abort()
      pending.current = undefined
    }
  }, [])

  function read(id?: string) {
    const action: MessageAction = id ? { kind: 'read', child, ids: [id] } : { kind: 'readAll', child }
    if (!id || unreadOnly) void refresh({ ...page.current, before: undefined }, [], action)
    else void refresh(page.current, history.current, action)
  }
  function filter(unreadOnly: boolean, query: string, target = peer) {
    void refresh({ kind: 'page', child, peer: target, query: query.trim(), unreadOnly }, [])
  }
  function move(older: boolean) {
    const positions = older ? [...history.current, thread.at(-1)!.id] : history.current.slice(0, -1)
    void refresh({ ...page.current, before: positions.at(-1) }, positions)
  }
  function send(e: FormEvent) {
    e.preventDefault()
    if (selected && text.trim() && !busy) {
      const requestId = drafts[selected.id]?.requestId ?? crypto.randomUUID()
      write(selected.id, { text, requestId })
      void refresh({ kind: 'page', child, peer: selected.id }, [], {
        kind: 'send',
        child,
        to: selected.id,
        body: text.trim(),
        requestId,
      })
    }
  }
  async function follow(note: Inbox['notifications'][number]) {
    if (busy || note.child !== child) return
    if (
      !note.read &&
      !(await refresh(page.current, history.current, { kind: 'read', child, ids: [note.id] }))
    )
      return
    const [type, id] = note.id.split(':')
    if (type === 'd') openSection('Дневник', Number(id))
    else if (type === 'g' || type === 'r') openSection('Индивидуальный маршрут')
    else openSection('Расписание')
  }
  const readButton = (id: string) => (
    <button className="back" disabled={busy} onClick={() => read(id)}>
      <CheckCheck size={17} />
      Отметить как прочитанное
    </button>
  )
  return (
    <section className="mailbox" aria-label="Личная переписка">
      <div className="row">
        <h2>
          <Mail size={24} />
          {pupil.name} · Непрочитано {unread}
        </h2>
        <div className="mail-tools">
          {session.profile.role === 'parent' && (
            <button
              className="back"
              aria-expanded={settingsOpen}
              onClick={() => toggleSettings(!settingsOpen)}
            >
              <SlidersHorizontal size={17} />
              Настройки уведомлений
            </button>
          )}
          {unread > 0 && (
            <button className="back" disabled={busy} onClick={() => read()}>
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
      {settingsOpen && session.profile.role === 'parent' && (
        <NotificationSettings
          session={session}
          pupil={pupil}
          expire={expire}
          saved={() => {
            if (pending.current && !polling.current) refreshQueued.current = true
            else void refresh()
          }}
        />
      )}
      {other.length > 0 && (
        <p className="mail-other">
          Непрочитанное у других учеников ·{' '}
          {other.map((p) => p.name + ' (' + box!.byChild[p.child] + ')').join(', ')}. Выберите нужного
          ученика вверху страницы.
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
        <form
          className="mail-filter"
          onSubmit={(e) => {
            e.preventDefault()
            filter(unreadOnly, search)
          }}
        >
          <input
            type="search"
            disabled={busy}
            aria-label="Поиск в переписке"
            maxLength={120}
            placeholder="Поиск в диалоге и уведомлениях"
            value={search}
            onChange={(e) => typeSearch(e.target.value)}
          />
          <button className="primary" disabled={busy}>
            Найти
          </button>
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={pendingFilter ?? unreadOnly}
              onChange={(e) => filter(e.target.checked, search)}
            />
            Только непрочитанные
          </label>
          {(query || unreadOnly || search) && (
            <button
              type="button"
              className="back"
              disabled={busy}
              onClick={() => {
                typeSearch('')
                filter(false, '')
              }}
            >
              Сбросить
            </button>
          )}
        </form>
      )}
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
                  <small>Сообщения видите только вы и выбранный собеседник.</small>
                  <label>
                    Собеседник
                    <select
                      aria-label="Собеседник"
                      value={peer ?? ''}
                      disabled={busy}
                      onChange={(e) => {
                        filter(unreadOnly, search, Number(e.target.value))
                        notify('')
                      }}
                    >
                      {contacts.map((c) => {
                        const count = c.unread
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
                        if (peer) write(peer, e.target.value ? { text: e.target.value } : undefined)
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
                {!thread.length && (
                  <p>
                    {query || unreadOnly
                      ? 'Нет подходящих сообщений.'
                      : 'Здесь появятся ваши сообщения.'}
                  </p>
                )}
                {(box.more || history.current.length > 0) && (
                  <nav className="row mail-pages" aria-label="Страницы переписки">
                    <button
                      className="back"
                      disabled={busy || !history.current.length}
                      onClick={() => move(false)}
                    >
                      Новее
                    </button>
                    <small>Страница {history.current.length + 1}</small>
                    <button className="back" disabled={busy || !box.more} onClick={() => move(true)}>
                      Старее
                    </button>
                  </nav>
                )}
                <div className="mail-thread">
                  {selected &&
                    thread.map((m) => (
                      <article className={m.mine ? 'mail-out' : m.read ? '' : 'mail-new'} key={m.id}>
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
                <p>
                  {query || unreadOnly
                    ? 'Нет подходящих уведомлений.'
                    : 'Здесь появятся обновления дневника, расписания и маршрута.'}
                </p>
              )}
              {notifications.map((n) => (
                <article className={n.read ? '' : 'mail-new'} key={n.id}>
                  <small>{date(n.created)}</small>
                  <button className="mail-target" disabled={busy} onClick={() => void follow(n)}>
                    {n.title}
                    <ArrowUpRight aria-hidden size={16} />
                  </button>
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
