import SystemEvents from './SystemEvents'
import Catalog from './Catalog'
import { DeskArt } from './Studio'
import SchoolCalendar from './SchoolCalendar'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
const SpecialistDesk = lazy(() => import('./SpecialistDesk'))
import {
  Archive,
  CalendarDays,
  ArrowLeft,
  Building2,
  Check,
  Copy,
  GraduationCap,
  Layers3,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import type { AdminCommand, AdminState } from '../../packages/contracts/admin'
import type { SchoolActions } from './School'
import './admin.css'

const sections = {
  school: { icon: Building2, name: 'Школы', add: 'Добавить школу', label: 'Название школы' },
  class: { icon: Layers3, name: 'Классы', add: 'Добавить класс', label: 'Название класса' },
  pupil: { icon: GraduationCap, name: 'Ученики', add: 'Добавить ученика', label: 'Имя ученика' },
  director: { icon: ShieldCheck, name: 'Директора', add: 'Пригласить директора' },
  user: { icon: Users, name: 'Пользователи', add: 'Пригласить пользователя' },
}
const labels = {
  director: 'Директор',
  teacher: 'Учитель',
  parent: 'Родитель',
  expert: 'Дефектолог',
  speech: 'Логопед',
  tutor: 'Тьютор',
  psychologist: 'Психолог',
}
type Section = keyof typeof sections
type Account = AdminState['accounts'][number]
type Row = {
  id: number
  name: string
  detail: string
  archived: boolean
  account?: Account
  classId?: number
  toggle: AdminCommand
}
type Editor = { title: string; row?: Row; confirm?: AdminCommand }

function entries(data: AdminState, section: Section): Row[] {
  switch (section) {
    case 'school':
      return data.schools.map(({ id, name, archived }) => ({
        id,
        name,
        archived,
        detail:
          data.accounts
            .filter((a) => a.school === id && a.active)
            .map((a) => a.login)
            .join(', ') || 'Директор не назначен',
        toggle: { op: 'school', name, id, archived: !archived },
      }))
    case 'class':
      return data.classes.map(({ id, name, archived }) => ({
        id,
        name,
        archived,
        detail:
          'Учеников в классе · ' + data.pupils.filter((p) => p.classId === id && !p.archived).length,
        toggle: { op: 'class', name, id, archived: !archived },
      }))
    case 'pupil':
      return data.pupils.map(({ child, name, classId, archived }) => ({
        id: child,
        name,
        archived,
        classId,
        detail: 'Класс ' + (data.classes.find((c) => c.id === classId)?.name ?? 'не указан'),
        toggle: { op: 'pupil', name, child, classId, archived: !archived },
      }))
    default:
      return data.accounts.map((a) => ({
        id: a.id,
        name: a.login,
        account: a,
        archived: !a.active,
        detail:
          labels[a.role] +
          ' · ' +
          (a.role === 'director'
            ? data.schools.find((s) => s.id === a.school)?.name
            : data.pupils
                .filter((p) => a.children.includes(p.child))
                .map((p) => p.name)
                .join(', ') || 'Нет учеников'),
        toggle: { op: 'account', id: a.id, active: !a.active, children: a.children },
      }))
  }
}

function command(form: FormData, section: Section, data: AdminState, edit: Editor): AdminCommand {
  if (edit.confirm) return edit.confirm
  const name = String(form.get('name')).trim()
  const row = edit.row
  if (section === 'school' || section === 'class') return { op: section, id: row?.id, name }
  if (section === 'pupil')
    return { op: 'pupil', child: row?.id, name, classId: Number(form.get('classId')) }
  const children = form.getAll('child').map(Number)
  if (row?.account) return { op: 'account', id: row.id, active: true, children }
  return {
    op: 'invite',
    school: section === 'director' ? Number(form.get('school')) : data.schools[0].id,
    role: section === 'director' ? 'director' : (form.get('role') as Account['role']),
    login: String(form.get('login')).trim(),
    children,
  }
}

export default function Admin({ session, logout, account, expire }: SchoolActions) {
  const platform = session.profile.role === 'admin'
  const tabs: Section[] = platform ? ['school', 'director'] : ['class', 'pupil', 'user']
  const [calendar, showCalendar] = useState<boolean | 'reviews' | 'support' | 'events'>(false)
  const [revision, refreshCalendar] = useState(0)
  const [section, select] = useState<Section>(tabs[0])
  const [data, setData] = useState<AdminState>()
  const [editor, edit] = useState<Editor>()
  const [invite, reveal] = useState<AdminState['invite']>()
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [notice, notify] = useState('')
  const [query, search] = useState('')
  const [archived, archive] = useState(false)
  const inFlight = useRef<AbortController | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const { icon: Icon, add, name } = sections[section]
  const list = data ? entries(data, section) : []
  const visible = list.filter(
    (item) =>
      (archived || !item.archived) &&
      (item.name + ' ' + item.detail).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const row = editor?.row
  const confirming = editor?.confirm
  const accounts = section === 'director' || section === 'user'
  const needsClass = section === 'pupil' && !data?.classes.some((c) => !c.archived)
  const needsSchool = section === 'director' && !data?.schools.some((s) => !s.archived)
  const activePupil = (p: AdminState['pupils'][number]) =>
    !p.archived && data?.classes.some((c) => c.id === p.classId && !c.archived)
  const needsPupil = section === 'user' && !data?.pupils.some(activePupil)

  function open(next?: Editor) {
    edit(next)
    reveal(undefined)
    fail('')
    notify('')
  }

  async function sync(action?: AdminCommand) {
    if (inFlight.current) return
    const request = new AbortController()
    inFlight.current = request
    const signal = request.signal
    lock(true)
    fail('')
    notify('')
    try {
      const response = await fetch('/api/admin', {
        method: action ? 'POST' : 'GET',
        headers: { 'X-Context': session.context, 'Content-Type': 'application/json' },
        body: action && JSON.stringify(action),
        signal,
        cache: 'no-store',
      })
      if (signal.aborted) return
      if (response.status === 401 || response.status === 403) return expire()
      if (response.status === 409) return fail('Такое название или логин уже используются.')
      if (response.status === 400) return fail('Проверьте данные и доступность выбранных записей.')
      if (!response.ok) throw Error()
      const { invite: code, ...result }: AdminState = await response.json()
      if (signal?.aborted) return
      setData(result)
      edit(undefined)
      reveal(code)
      if (action) {
        search('')
        notify(code ? '' : 'Изменения сохранены')
      }
    } catch {
      if (!signal?.aborted) fail('Связь со школой прервана. Обновите список перед повторной отправкой.')
    } finally {
      if (inFlight.current === request) inFlight.current = null
      if (!signal.aborted) lock(false)
    }
  }

  useEffect(() => {
    setData(undefined)
    open()
    void sync()
    return () => {
      inFlight.current?.abort()
      inFlight.current = null
    }
  }, [session.context])

  useEffect(() => {
    if (editor || invite) dialog.current?.showModal()
  }, [editor, invite])

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editor || !data || busy) return
    const request = command(new FormData(e.currentTarget), section, data, editor)
    if (request.op === 'invite' && request.role !== 'director' && !request.children.length)
      return fail('Выберите хотя бы одного ученика.')
    void sync(request)
  }

  async function copy() {
    if (!invite) return
    try {
      await navigator.clipboard.writeText(invite.code)
      notify('Код скопирован')
    } catch {
      fail('Скопируйте код вручную.')
    }
  }

  return (
    <main className="mm admin">
      <header>
        <strong className="brand">
          <img width="43" src="/mark.svg" alt="" />
          Мой мир
        </strong>
        <span className="badge">{platform ? 'Администратор' : 'Директор'}</span>
        <button className="back school-account" disabled={busy} onClick={account}>
          Аккаунт
        </button>
        <button className="back" disabled={busy} onClick={() => void logout()}>
          <ArrowLeft size={18} />
          Выйти
        </button>
      </header>
      <div className="top">
        <DeskArt role={platform ? 'admin' : 'director'} />
        <div>
          <div className="over">
            {platform
              ? 'Образовательные организации'
              : (data?.schools[0]?.name ?? session.profile.school)}
          </div>
          <h1>{platform ? 'Администрирование платформы' : 'Управление школой'}</h1>
        </div>
        <button
          className="back"
          disabled={busy}
          onClick={() =>
            calendar && calendar !== 'events' ? refreshCalendar((n) => n + 1) : void sync()
          }
        >
          <RefreshCw size={18} />
          Обновить
        </button>
      </div>
      <nav aria-label="Разделы управления">
        {tabs.map((key) => {
          const { icon: Symbol, name: label } = sections[key]
          return (
            <button
              key={key}
              aria-label={label}
              aria-pressed={!calendar && key === section}
              disabled={busy}
              onClick={() => {
                showCalendar(false)
                select(key)
                archive(false)
                search('')
                open()
              }}
            >
              <Symbol size={19} />
              {label}
            </button>
          )
        })}
        {!platform && (
          <button
            disabled={busy}
            aria-pressed={calendar === true}
            onClick={() => {
              open()
              showCalendar(true)
            }}
          >
            <CalendarDays size={19} />
            Календарь
          </button>
        )}
        {!platform && (
          <button
            disabled={busy}
            aria-pressed={calendar === 'reviews'}
            onClick={() => {
              open()
              showCalendar('reviews')
            }}
          >
            Проверка уроков
          </button>
        )}
        {!platform && (
          <button
            disabled={busy}
            aria-pressed={calendar === 'support'}
            onClick={() => {
              open()
              showCalendar('support')
            }}
          >
            Проверка упражнений
          </button>
        )}
        {platform && (
          <button
            disabled={busy}
            aria-pressed={calendar === 'events'}
            onClick={() => {
              open()
              showCalendar('events')
              void sync()
            }}
          >
            <ShieldCheck size={19} />
            Системные события
          </button>
        )}
      </nav>
      {platform && calendar === 'events' && data && <SystemEvents items={data.events ?? []} />}
      {calendar === 'support' && (
        <Suspense fallback="Открываем упражнения…">
          <SpecialistDesk key={revision} session={session} expire={expire} />
        </Suspense>
      )}
      {calendar === 'reviews' && <Catalog key={revision} session={session} expire={expire} />}
      {calendar === true && <SchoolCalendar key={revision} session={session} expire={expire} />}
      {error && !editor && !invite && <p role="alert">{error}</p>}
      {notice && !invite && (
        <p className="success" role="status">
          <Check />
          {notice}
        </p>
      )}
      {!data && busy && <p role="status">Загрузка…</p>}
      {data && !calendar && (
        <section className="panel" aria-label={name} aria-busy={busy}>
          <div className="row">
            <h2>
              {name} <span className="badge">{visible.length}</span>
            </h2>
            <button
              className="primary"
              disabled={busy || needsClass || needsPupil || needsSchool}
              onClick={() => open({ title: add })}
            >
              <Plus size={19} />
              {add}
            </button>
          </div>
          {(needsClass || needsPupil || needsSchool) && (
            <p>Сначала добавьте {needsClass ? 'класс' : needsSchool ? 'школу' : 'ученика'}.</p>
          )}
          <div className="row admin-filter">
            <label className="admin-search">
              <Search size={19} />
              <input
                type="search"
                aria-label="Поиск"
                placeholder="Поиск"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label>
              <input type="checkbox" checked={archived} onChange={(e) => archive(e.target.checked)} />
              Показать архив
            </label>
          </div>
          {!visible.length && (
            <div className="admin-empty">
              <Icon size={36} />
              {query ? 'Ничего не найдено' : 'Здесь пока нет записей'}
            </div>
          )}
          <ul>
            {visible.map((item) => {
              const toggle = item.account
                ? item.archived
                  ? 'Включить'
                  : 'Отключить'
                : item.archived
                  ? 'Восстановить'
                  : 'В архив'
              const change = item.account ? 'Доступ' : 'Изменить'
              const blocked =
                item.account && !data.schools.some((s) => s.id === item.account?.school && !s.archived)
              return (
                <li key={item.id}>
                  <span className="icon">{item.archived ? <Archive /> : <Icon />}</span>
                  <div className="admin-name">
                    <strong>{item.name}</strong>
                    <small>
                      {item.archived && 'В архиве · '}
                      {item.detail}
                    </small>
                  </div>
                  <div className="admin-tools">
                    {!item.archived && section !== 'director' && (
                      <button disabled={busy} onClick={() => open({ title: change, row: item })}>
                        <Pencil size={16} />
                        {change}
                      </button>
                    )}
                    {!item.archived && item.account && !blocked && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          open({
                            title: 'Новый код',
                            row: item,
                            confirm: { op: 'reissue', id: item.id },
                          })
                        }
                      >
                        Новый код
                      </button>
                    )}
                    {blocked ? (
                      <small>Школа в архиве</small>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => open({ title: toggle, row: item, confirm: item.toggle })}
                      >
                        {toggle}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <footer>Тестовый режим · Используйте только вымышленные данные</footer>

      {data && (editor || invite) && (
        <dialog
          ref={dialog}
          className="mm school-dialog admin-modal"
          aria-labelledby="admin-title"
          onCancel={(e) => {
            e.preventDefault()
            if (!busy) open()
          }}
        >
          <div className="row">
            <h2 id="admin-title">{invite ? 'Приглашение создано' : editor?.title}</h2>
            <button className="back" disabled={busy} aria-label="Закрыть" onClick={() => open()}>
              <X />
            </button>
          </div>
          {invite ? (
            <>
              <p>
                Логин <strong>{invite.login}</strong>
              </p>
              <p>
                Передайте одноразовый код лично. Он действует 24 часа и исчезнет после закрытия окна.
              </p>
              <code>{invite.code}</code>
              <button className="back" onClick={copy}>
                <Copy size={18} />
                Скопировать код
              </button>
              {notice && <p role="status">{notice}</p>}
              <button className="primary" onClick={() => open()}>
                Готово
              </button>
            </>
          ) : (
            <form onSubmit={save}>
              {row && <strong>{row.name}</strong>}
              {confirming ? (
                <p>
                  {confirming.op === 'reissue'
                    ? 'Пароль будет сброшен, все сеансы завершатся. Передайте новый код владельцу аккаунта лично.'
                    : row?.account
                      ? row.archived
                        ? 'Для входа будет создан новый код.'
                        : 'Доступ будет отключён. Пароль перестанет действовать.'
                      : confirming.op === 'school' && !row?.archived
                        ? 'Перенести школу в архив? Все пользователи школы потеряют доступ до её восстановления.'
                        : row?.archived
                          ? 'Вернуть запись в рабочий список?'
                          : 'Перенести запись в архив?'}
                </p>
              ) : (
                <>
                  {(section === 'school' || section === 'class' || section === 'pupil') && (
                    <label>
                      {sections[section].label}
                      <input
                        name="name"
                        required
                        pattern=".*\S.*"
                        maxLength={100}
                        defaultValue={row?.name}
                      />
                    </label>
                  )}
                  {section === 'pupil' && (
                    <label>
                      Класс
                      <select aria-label="Класс" required name="classId" defaultValue={row?.classId}>
                        {data.classes
                          .filter((c) => !c.archived || c.id === row?.classId)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                              {c.archived && ' (архив)'}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {accounts && !row && (
                    <>
                      <label>
                        Логин
                        <input
                          name="login"
                          required
                          autoComplete="off"
                          pattern="[a-z0-9][a-z0-9._\-]{2,63}"
                          maxLength={64}
                        />
                      </label>
                      <small>
                        3–64 символа. Строчные латинские буквы, цифры, точка, дефис и подчёркивание.
                        Начните с буквы или цифры.
                      </small>
                      {section === 'director' ? (
                        <label>
                          Школа
                          <select aria-label="Школа" name="school" required>
                            {data.schools
                              .filter((s) => !s.archived)
                              .map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                          </select>
                        </label>
                      ) : (
                        <label>
                          Роль
                          <select aria-label="Роль" name="role">
                            <option value="teacher">Учитель</option>
                            <option value="parent">Родитель</option>
                            <option value="expert">Дефектолог</option>
                            <option value="speech">Логопед</option>
                            <option value="tutor">Тьютор</option>
                            <option value="psychologist">Психолог</option>
                          </select>
                        </label>
                      )}
                    </>
                  )}
                  {section === 'user' && (
                    <fieldset>
                      <legend>Доступ к дневникам</legend>
                      {data.pupils
                        .filter((p) => activePupil(p) || row?.account?.children.includes(p.child))
                        .map((p) => (
                          <label key={p.child}>
                            <input
                              type="checkbox"
                              name="child"
                              value={p.child}
                              aria-label={p.name}
                              defaultChecked={row?.account?.children.includes(p.child)}
                            />
                            {p.name} · {data.classes.find((c) => c.id === p.classId)?.name}
                            {!activePupil(p) && ' (архив)'}
                          </label>
                        ))}
                    </fieldset>
                  )}
                  {row?.account && (
                    <small>После сохранения пользователю нужно будет войти заново.</small>
                  )}
                </>
              )}
              <button className="primary" disabled={busy}>
                {confirming ? 'Подтвердить' : accounts && !row ? 'Создать приглашение' : 'Сохранить'}
              </button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
        </dialog>
      )}
    </main>
  )
}
