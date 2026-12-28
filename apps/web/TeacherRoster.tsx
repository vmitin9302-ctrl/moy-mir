import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  CheckCircle2,
  KeyRound,
  Printer,
  Search,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { SchoolSession } from '../../packages/contracts'
import {
  canonicalFirstGrade,
  firstGrade,
  type Roster,
  type RosterCommand,
} from '../../packages/contracts/roster'
import fox from '../../art/paper/cast/luchik.webp'
import './teacher-roster.css'

type Props = {
  session: SchoolSession
  expire: () => void
  close: (changed: boolean, child?: number) => void
}
type Family = { id: number; children: string[]; login?: string }
type Ticket = NonNullable<Roster['credentials']> & { recipient: string }
type Action =
  | Omit<Extract<RosterCommand, { op: 'add' }>, 'requestId'>
  | Omit<Extract<RosterCommand, { op: 'reissue' }>, 'requestId'>

function schoolAddress() {
  const { protocol, hostname, origin } = window.location
  const local = /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::(?:1|ffff:7f[\da-f]{2}:[\da-f]+)?\]$/i
  return protocol === 'https:' && !local.test(hostname) ? origin + '/school' : undefined
}

function FamilyCard({ school, ticket, close }: { school: string; ticket: Ticket; close: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const address = schoolAddress()
  const expires = new Date(ticket.expires)
  useEffect(() => heading.current?.focus(), [])
  return (
    <main className="mm teacher-roster">
      <div className="roster-issued">
        <h1 tabIndex={-1} ref={heading}>
          Карточка для семьи
        </h1>
        <p>Передайте карточку родителям лично. После закрытия временный пароль исчезнет с экрана.</p>
        <article className="roster-ticket" aria-label="Данные для входа">
          <div className="roster-ticket-brand">
            <strong className="brand">
              <img src="/mark.svg" width="40" alt="" />
              Мой мир
            </strong>
            <span>{school}</span>
          </div>
          <h2>Вход в семейный кабинет</h2>
          <p>{ticket.recipient}</p>
          <dl>
            <div>
              <dt>Логин</dt>
              <dd data-credential="login">{ticket.login}</dd>
            </div>
            <div>
              <dt>Временный пароль</dt>
              <dd data-credential="password">{ticket.password}</dd>
            </div>
          </dl>
          {Number.isFinite(expires.getTime()) && (
            <small>
              Пароль действует до{' '}
              {expires.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}.
            </small>
          )}
          <div className="roster-signin">
            <div>
              {address ? (
                <>
                  <strong>Откройте сайт школы</strong>
                  <span>{address}</span>
                </>
              ) : (
                <strong>Для входа с другого устройства нужен адрес школьного сервера.</strong>
              )}
              <p>Введите логин и временный пароль. При первом входе придумайте свой пароль.</p>
            </div>
            {address && (
              <QRCodeSVG
                title="Ссылка на сайт школы"
                value={address}
                level="M"
                size={148}
                marginSize={4}
              />
            )}
          </div>
        </article>
        <div className="roster-actions">
          <button type="button" className="primary" onClick={() => window.print()}>
            <Printer size={20} aria-hidden />
            Распечатать
          </button>
          <button type="button" onClick={close}>
            Закрыть
          </button>
        </div>
      </div>
    </main>
  )
}

function ConfirmPassword({
  family,
  pending,
  error,
  confirm,
  cancel,
}: {
  family: Family
  pending: boolean
  error: string
  confirm: () => void
  cancel: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className="roster-confirm"
      ref={dialog}
      aria-labelledby="new-password-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) cancel()
      }}
    >
      <h2 id="new-password-title">
        <KeyRound aria-hidden />
        Выдать новый пароль?
      </h2>
      <p>
        <strong>{family.children.join(', ')}</strong>
        {family.login && <> · {family.login}</>}
      </p>
      <p>
        Прежний пароль перестанет действовать. Семья выйдет из кабинета на всех устройствах. Передайте
        новую карточку родителям лично.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="roster-actions">
        <button type="button" disabled={pending} onClick={cancel}>
          Отмена
        </button>
        <button type="button" disabled={pending} className="primary" onClick={confirm}>
          Подтвердить выдачу
        </button>
      </div>
    </dialog>
  )
}

export default function TeacherRoster(props: Props) {
  return <RosterDesk key={props.session.context + ':' + props.session.profile.schoolId} {...props} />
}

function RosterDesk({ session, expire, close }: Props) {
  const [roster, setRoster] = useState<Pick<Roster, 'classes' | 'pupils'>>()
  const [loading, setLoading] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const pending = loading || leaving
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('1 А')
  const [familyId, setFamilyId] = useState('')
  const [query, setQuery] = useState('')
  const [confirmation, setConfirmation] = useState<Family>()
  const [ticket, setTicket] = useState<Ticket>()
  const active = useRef<AbortController | null>(null)
  const requests = useRef(new Map<string, string>())
  const changed = useRef(false)
  const feedback = useRef<HTMLParagraphElement>(null)
  const { profile, context } = session
  const classes = new Map(roster?.classes.map((group) => [group.id, group.name]))
  const families = new Map<number, Family>()
  for (const pupil of roster?.pupils ?? []) {
    if (pupil.family === undefined) continue
    const family = families.get(pupil.family) ?? {
      id: pupil.family,
      children: [] as string[],
      login: pupil.login,
    }
    family.children.push(pupil.name)
    families.set(family.id, family)
  }
  const family = families.get(Number(familyId))
  const search = query.trim().toLowerCase()
  const pupils =
    roster?.pupils.filter((p) =>
      [p.name, p.login, classes.get(p.classId)].some((value) => value?.toLowerCase().includes(search)),
    ) ?? []

  useEffect(() => {
    void load()
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [])
  useEffect(() => {
    if ((message || error) && !confirmation && !ticket)
      feedback.current?.scrollIntoView({ block: 'nearest' })
  }, [message, error, confirmation, ticket])

  async function load(action?: Action) {
    if (active.current || leaving) return
    const controller = new AbortController()
    active.current = controller
    const headers = { 'X-Context': context, 'X-School': String(profile.schoolId) }
    const key = JSON.stringify(action)
    setLoading(true)
    setMessage('')
    setError('')
    try {
      // A lost response must not create a second pupil or revoke the new password again.
      let command: RosterCommand | undefined
      if (action) {
        const requestId = requests.current.get(key) ?? crypto.randomUUID()
        requests.current.set(key, requestId)
        command = { ...action, requestId }
      }
      const get = () => fetch('/api/roster', { headers, cache: 'no-store', signal: controller.signal })
      let response = command
        ? await fetch('/api/roster', {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(command),
            signal: controller.signal,
            cache: 'no-store',
          })
        : await get()
      if (controller.signal.aborted) return
      const conflict = action && response.status === 409
      if (conflict) {
        changed.current = true
        setConfirmation(undefined)
        setRoster(undefined)
        setQuery('')
        response = await get()
        if (controller.signal.aborted) return
      }
      if (response.status === 401) return expire()
      if (response.status === 403) {
        setRoster(undefined)
        setFamilyId('')
        setConfirmation(undefined)
        setError('Нет доступа к списку или выбранной семье. Обновите список учеников.')
        return
      }
      if (response.status === 400) {
        setError(
          confirmation
            ? 'Проверьте, что семья ещё есть в списке.'
            : 'Проверьте имя ребёнка, класс и семью.',
        )
        return
      }
      if (!response.ok) throw Error()
      const { classes, pupils, credentials }: Roster = await response.json()
      if (controller.signal.aborted) return
      requests.current.delete(key)
      setRoster({ classes, pupils })
      if (!action) {
        if (!roster && !name && classes.length === 1) setGrade(classes[0].name)
        return
      }
      changed.current = true
      setConfirmation(undefined)
      setQuery('')
      if (conflict) {
        if (action.op === 'reissue') {
          setError(
            'Запрос уже выполнен. Если карточка потеряна, проверьте логин семьи и выдайте новый пароль.',
          )
          return
        }
        const group = classes.find((c) => canonicalFirstGrade(c.name) === action.className)
        if (pupils.some((p) => p.name === action.name && p.classId === group?.id)) {
          setName('')
          setFamilyId('')
          setError(
            'Ученик с таким именем уже в списке. Если карточка потеряна, выдайте семье новый пароль.',
          )
        } else
          setError(
            'Класс уже занят или запрос уже выполнен. Проверьте обновлённый список и название класса.',
          )
        return
      }
      if (action.op === 'add') {
        setGrade(action.className)
        setName('')
        setFamilyId('')
        setMessage(
          action.family
            ? 'Ученик добавлен. Семья может войти с прежним логином и паролем.'
            : 'Ученик добавлен в класс ' + action.className + '.',
        )
      } else setMessage('Для семьи создан новый временный пароль.')
      if (credentials)
        setTicket({
          ...credentials,
          recipient:
            action.op === 'add'
              ? action.name
              : pupils
                  .filter((p) => p.family === action.family)
                  .map((p) => p.name)
                  .join(', '),
        })
    } catch {
      if (controller.signal.aborted) return
      if (action) changed.current = true
      setError(
        action
          ? 'Не удалось получить ответ. Проверьте соединение и повторите то же действие.'
          : 'Не удалось загрузить учеников. Проверьте соединение и обновите список.',
      )
    } finally {
      if (active.current === controller) {
        active.current = null
        setLoading(false)
      }
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !roster) return
    const className = canonicalFirstGrade(grade)
    setMessage('')
    if (!name.trim()) return setError('Введите имя ребёнка.')
    if (!firstGrade.test(className)) return setError('Укажите первый класс, например 1 А, 1 Б или 1.')
    if (familyId && !family) return setError('Выберите семью ещё раз.')
    void load({ op: 'add', name: name.trim(), className, family: family?.id })
  }

  async function leave(child?: number) {
    if (leaving) return
    setLeaving(true)
    try {
      await close(changed.current, child)
    } finally {
      setLeaving(false)
    }
  }
  if (ticket)
    return <FamilyCard school={profile.school} ticket={ticket} close={() => setTicket(undefined)} />
  return (
    <main className="mm teacher-roster">
      <header>
        <strong className="brand">
          <img width="43" src="/mark.svg" alt="" />
          Мой мир
        </strong>
        <span className="badge">{profile.school}</span>
        <button
          type="button"
          className="back"
          disabled={leaving || (loading && !!roster)}
          onClick={() => void leave()}
        >
          <ArrowLeft size={21} aria-hidden />В кабинет
        </button>
      </header>
      <h1>Мой класс</h1>
      {!confirmation && (error || message) && (
        <p ref={feedback} role={error ? 'alert' : 'status'} className={error ? undefined : 'success'}>
          {!error && <CheckCircle2 size={20} aria-hidden />}
          {error || message}
        </p>
      )}
      {!roster ? (
        pending ? (
          <p role="status">Загружаем список учеников…</p>
        ) : (
          <button className="primary" type="button" onClick={() => void load()}>
            Обновить список
          </button>
        )
      ) : (
        <div className="roster-grid" aria-busy={pending}>
          <form className="roster-add" autoComplete="off" onSubmit={add}>
            <h2>
              <UserRoundPlus aria-hidden />
              Новый ученик
            </h2>
            <label>
              Имя ребёнка
              <input
                name="name"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={pending}
              />
            </label>
            <label>
              Класс
              <input
                name="className"
                list="roster-classes"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                disabled={pending}
                required
                aria-describedby="grade-help"
              />
            </label>
            <datalist id="roster-classes">
              {roster.classes.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
            <small id="grade-help">Выберите класс или введите новый, например 1 Б.</small>
            <div>
              <label htmlFor="roster-family">Семья</label>
              <select
                id="roster-family"
                name="family"
                value={familyId}
                onChange={(e) => setFamilyId(e.target.value)}
                disabled={pending}
                aria-describedby="family-help"
              >
                <option value="">Новая семья</option>
                {Array.from(families.values(), (f) => (
                  <option key={f.id} value={f.id}>
                    {f.children.join(', ')}
                    {f.login ? ' · ' + f.login : ''}
                  </option>
                ))}
              </select>
            </div>
            <small id="family-help">
              {family ? (
                <>
                  Дневник нового ребёнка появится в семейном кабинете
                  {family.login && (
                    <>
                      {' '}
                      с логином <strong>{family.login}</strong>
                    </>
                  )}
                  . Проверьте, что выбрали нужную семью.
                </>
              ) : (
                <>
                  Вы получите карточку с логином и временным паролем. Передайте её родителям лично.
                  {families.size > 0 && ' Для брата или сестры выберите семью из списка.'}
                </>
              )}
            </small>
            <button type="submit" className="primary" disabled={pending}>
              Добавить ученика
            </button>
          </form>
          <section className="roster-list">
            <h2>
              <UsersRound aria-hidden />
              Ученики <span>{roster.pupils.length}</span>
            </h2>
            {!roster.pupils.length ? (
              <div className="roster-empty">
                <img src={fox} alt="" width="146" />
                <strong>Здесь появятся ученики</strong>
                <p>Добавьте первого ребёнка. Список и логины семей будут под рукой.</p>
              </div>
            ) : (
              <>
                <label className="roster-search">
                  <Search size={20} aria-hidden />
                  <input
                    type="search"
                    aria-label="Поиск по имени, классу или логину"
                    placeholder="Имя, класс или логин"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                {!pupils.length ? (
                  <p role="status">Совпадений нет. Попробуйте другое имя или класс.</p>
                ) : (
                  <ul>
                    {pupils.map((pupil) => {
                      const family = pupil.family === undefined ? undefined : families.get(pupil.family)
                      return (
                        <li key={pupil.child}>
                          <details name="roster-pupil">
                            <summary>
                              <span className="roster-grade">{classes.get(pupil.classId)}</span>
                              <strong>{pupil.name}</strong>
                              <ChevronDown size={18} aria-hidden />
                            </summary>
                            <div className="roster-options">
                              {pupil.login && <small>Логин семьи · {pupil.login}</small>}
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => void leave(pupil.child)}
                              >
                                <BookOpen size={18} aria-hidden />
                                Открыть дневник
                              </button>
                              {family && (
                                <button
                                  type="button"
                                  disabled={pending}
                                  onClick={() => {
                                    setError('')
                                    setMessage('')
                                    setConfirmation(family)
                                  }}
                                >
                                  <KeyRound size={18} aria-hidden />
                                  Выдать новый пароль
                                </button>
                              )}
                            </div>
                          </details>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>
      )}
      {confirmation && (
        <ConfirmPassword
          family={confirmation}
          pending={pending}
          error={error}
          cancel={() => {
            setError('')
            setConfirmation(undefined)
          }}
          confirm={() => void load({ op: 'reissue', family: confirmation.id })}
        />
      )}
    </main>
  )
}
