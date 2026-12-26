import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Plus, RefreshCw } from 'lucide-react'
import { roles, type SchoolSession, type Pupil } from '../../packages/contracts'
import {
  attendance,
  type Mark,
  type ScheduledLesson,
  type ScheduleAction,
} from '../../packages/contracts/schedule'
import './schedule.css'

type Props = { session: SchoolSession; pupil: Pupil; expire: () => void }
type Editor = { kind: 'create'; date: string } | { kind: 'edit' | 'cancel'; lesson: ScheduledLesson }
const marks = Object.keys(attendance) as Mark[]
const pad = (n: number) => String(n).padStart(2, '0')
const local = (date: Date) =>
  [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
const asDate = (day: string) => new Date(day + 'T12:00:00')
const move = (day: string, delta: number) => {
  const d = asDate(day)
  d.setDate(d.getDate() + delta)
  return local(d)
}
const monday = (day: string) => move(day, -((asDate(day).getDay() + 6) % 7))
const fullDate = (day: string) =>
  asDate(day).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
const weekLabel = (from: string, to: string) => {
  const span = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  return span.formatRange(asDate(from), asDate(to))
}
const startMinute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const endTime = (item: ScheduledLesson) => {
  const end = startMinute(item.start) + item.minutes
  return pad(Math.floor(end / 60)) + ':' + pad(end % 60)
}
const target = ({ id, child, version }: ScheduledLesson) => ({ id, child, version })
const started = (item: ScheduledLesson, now: number) =>
  new Date(item.date + 'T' + item.start).getTime() <= now
const firstDay = '2000-01-01'
const lastDay = '2099-12-31'

export default function Schedule(props: Props) {
  return (
    <PupilWeek
      key={JSON.stringify([props.session.context, props.session.profile.schoolId, props.pupil.child])}
      {...props}
    />
  )
}

function PupilWeek({ session, pupil, expire }: Props) {
  const { child } = pupil
  const readOnly = ['parent', 'director', 'admin'].includes(session.profile.role)
  const [now, setNow] = useState(Date.now)
  const today = local(new Date(now))
  const [week, setWeek] = useState(() => monday(today))
  const [filter, choose] = useState('')
  const [list, setList] = useState<ScheduledLesson[]>([])
  const [ready, setReady] = useState(false)
  const [busy, lock] = useState(true)
  const [editor, edit] = useState<Editor>()
  const [error, warn] = useState('')
  const [message, notify] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const days = Array.from({ length: 7 }, (_, i) => move(week, i))
  const items = list.filter((l) => days.includes(l.date))
  const active = items.filter((l) => !l.cancelled)
  const future = active.filter((l) => !started(l, now)).length
  const pending = active.filter((l) => !l.mark && started(l, now)).length
  const selected = filter ? [filter] : days
  const empty = !items.some((l) => selected.includes(l.date))

  function clear() {
    warn('')
    notify('')
  }
  function open(next?: Editor) {
    clear()
    edit(next)
  }
  function showWeek(day: string) {
    clear()
    choose('')
    setWeek(monday(day))
  }
  async function request(action?: ScheduleAction, signal?: AbortSignal) {
    clear()
    lock(true)
    try {
      const response = await fetch('/api/schedule', {
        method: action ? 'POST' : 'GET',
        headers: {
          'X-School': String(session.profile.schoolId),
          'X-Context': session.context,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        body: action ? JSON.stringify(action) : undefined,
        signal,
      })
      if (signal?.aborted) return
      if (response.status === 401 || response.status === 403) {
        expire()
        return
      }
      if (response.status === 409) {
        warn(
          action?.kind === 'create' || action?.kind === 'edit'
            ? 'Время занято или расписание изменилось. Выберите другой интервал или закройте форму и обновите расписание.'
            : 'Не удалось сохранить изменение. Обновите расписание и проверьте время и статус занятия.',
        )
        return
      }
      if (response.status === 400) {
        warn('Проверьте название, дату, время и длительность занятия.')
        return
      }
      if (!response.ok) throw Error()
      const data: ScheduledLesson[] = await response.json()
      if (signal?.aborted) return
      setList(
        data
          .filter((l) => l.child === child)
          .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.id - b.id),
      )
      setReady(true)
      setNow(Date.now())
      if (action) {
        if (action.kind === 'create' || action.kind === 'edit') showWeek(action.date)
        edit(undefined)
        notify(
          action.kind === 'create'
            ? 'Занятие добавлено.'
            : action.kind === 'edit'
              ? 'Занятие изменено.'
              : action.kind === 'cancel'
                ? 'Занятие отменено.'
                : action.mark
                  ? 'Отметка сохранена.'
                  : 'Отметка снята.',
        )
      }
    } catch {
      if (!signal?.aborted)
        warn('Не удалось обновить расписание. Проверьте соединение и повторите попытку.')
    } finally {
      if (!signal?.aborted) lock(false)
    }
  }
  useEffect(() => {
    const controller = new AbortController()
    void request(undefined, controller.signal)
    const timer = window.setInterval(() => setNow(Date.now()), 10000)
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (editor) dialog.current?.showModal()
    else dialog.current?.close()
  }, [editor])

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || busy) return
    if (editor.kind === 'cancel') {
      void request({ kind: 'cancel', ...target(editor.lesson) })
      return
    }
    const fields = new FormData(event.currentTarget)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const lesson = {
      child,
      title: value('title'),
      date: value('date'),
      start: value('start'),
      minutes: Number(value('minutes')),
      room: value('room'),
    }
    if (!lesson.title) {
      warn('Введите название занятия.')
      return
    }
    if (startMinute(lesson.start) + lesson.minutes > 1440) {
      warn('Занятие должно закончиться не позднее полуночи.')
      return
    }
    void request(
      editor.kind === 'create'
        ? { kind: 'create', ...lesson }
        : { kind: 'edit', ...lesson, ...target(editor.lesson) },
    )
  }
  const initial = editor?.kind === 'edit' ? editor.lesson : undefined
  return (
    <section className="mm-week" aria-label="Расписание занятий">
      <div className="week-head">
        <h2 aria-live="polite">
          <CalendarDays aria-hidden />
          {weekLabel(week, days[6])}
        </h2>
        <div className="week-controls">
          <button
            disabled={busy || week <= firstDay}
            aria-label="Предыдущая неделя"
            onClick={() => showWeek(move(week, -7))}
          >
            <ChevronLeft />
          </button>
          <button disabled={busy} onClick={() => showWeek(local(new Date()))}>
            Сегодня
          </button>
          <button
            disabled={busy || days[6] >= lastDay}
            aria-label="Следующая неделя"
            onClick={() => showWeek(move(week, 7))}
          >
            <ChevronRight />
          </button>
          <button disabled={busy} aria-label="Обновить расписание" onClick={() => void request()}>
            <RefreshCw size={19} />
          </button>
        </div>
        {!readOnly && ready && (
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              open({
                kind: 'create',
                date: filter || (days.includes(today) ? today : week < firstDay ? firstDay : week),
              })
            }
          >
            <Plus size={20} />
            Добавить занятие
          </button>
        )}
      </div>
      {!editor && error && <p role="alert">{error}</p>}
      {message && (
        <p className="success" role="status">
          {message}
        </p>
      )}
      {!ready && busy && <p role="status">Загружаем расписание…</p>}
      {ready && (
        <div className="week-columns">
          <div className="panel week-body">
            <div className="week-strip" aria-label="Выбор дня">
              {days.map((day, i) => {
                const count = active.filter((l) => l.date === day).length
                return (
                  <button
                    key={day}
                    disabled={busy || day < firstDay || day > lastDay}
                    aria-label={fullDate(day) + ', занятий ' + count}
                    aria-current={today === day ? 'date' : undefined}
                    aria-pressed={filter === day}
                    onClick={() => {
                      clear()
                      choose(filter === day ? '' : day)
                    }}
                  >
                    <span>{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]}</span>
                    <b>{Number(day.slice(-2))}</b>
                    <span aria-hidden className="week-dots">
                      {Array.from({ length: Math.min(count, 3) }, (_, j) => (
                        <i key={j} />
                      ))}
                    </span>
                  </button>
                )
              })}
            </div>
            {filter && (
              <button disabled={busy} className="back" onClick={() => choose('')}>
                Показать всю неделю
              </button>
            )}
            {empty && (
              <div className="week-empty">
                <strong>{filter ? 'На этот день занятий нет' : 'На эту неделю занятий пока нет'}</strong>
                <p>
                  {readOnly
                    ? 'Выберите другую дату или уточните расписание у педагога.'
                    : 'Добавьте занятие для ученика или выберите другую дату.'}
                </p>
              </div>
            )}
            {selected.map((day) => {
              const lessons = items.filter((l) => l.date === day)
              if (!lessons.length) return null
              return (
                <section key={day} className="week-day">
                  <h3>
                    {fullDate(day)}
                    {day === today && <span>Сегодня</span>}
                  </h3>
                  {lessons.map((l) => {
                    const canMark = !readOnly && l.mine && !l.cancelled && started(l, now)
                    const canEdit = !readOnly && l.mine && !l.cancelled && !l.mark
                    return (
                      <article key={l.id} className={l.cancelled ? 'week-cancelled' : ''}>
                        <div className="week-time">
                          <b>{l.start}</b>
                          <small>до {endTime(l)}</small>
                        </div>
                        <div className="week-info">
                          <strong>{l.title}</strong>
                          <small>
                            {roles[l.role]}
                            {l.mine ? ' · Вы' : ''}
                          </small>
                          {l.room && (
                            <span className="week-room">
                              <MapPin size={15} />
                              {l.room}
                            </span>
                          )}
                          {canEdit && (
                            <div className="week-tools">
                              <button
                                disabled={busy}
                                className="back"
                                onClick={() => open({ kind: 'edit', lesson: l })}
                              >
                                Изменить
                              </button>
                              <button
                                disabled={busy}
                                className="back"
                                onClick={() => open({ kind: 'cancel', lesson: l })}
                              >
                                Отменить занятие
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="week-mark">
                          {canMark ? (
                            <>
                              <select
                                aria-label="Посещаемость"
                                value={l.mark ?? ''}
                                disabled={busy}
                                onChange={(event) => {
                                  const mark = event.target.value as Mark | ''
                                  void request({ kind: 'attendance', ...target(l), mark: mark || null })
                                }}
                              >
                                <option value="">{l.mark ? 'Снять отметку' : 'Нет отметки'}</option>
                                {marks.map((m) => (
                                  <option key={m} value={m}>
                                    {attendance[m]}
                                  </option>
                                ))}
                              </select>
                              {l.mark && <small>Для изменения занятия снимите отметку.</small>}
                            </>
                          ) : (
                            <span className={l.cancelled ? 'week-off' : 'week-status'}>
                              {l.cancelled
                                ? 'Отменено'
                                : l.mark
                                  ? attendance[l.mark]
                                  : started(l, now)
                                    ? 'Нет отметки'
                                    : 'Запланировано'}
                            </span>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </section>
              )
            })}
          </div>
          <aside className="panel">
            <h3>Посещаемость за неделю</h3>
            <small>
              {pupil.name} · {pupil.className}
            </small>
            <dl>
              {marks.map((mark) => (
                <div key={mark}>
                  <dt>{attendance[mark]}</dt>
                  <dd>{active.filter((l) => l.mark === mark).length}</dd>
                </div>
              ))}
              <div>
                <dt>Без отметки</dt>
                <dd>{pending}</dd>
              </div>
              <div>
                <dt>Предстоит</dt>
                <dd>{future}</dd>
              </div>
            </dl>
            <p>
              {readOnly
                ? 'Отметки ставят педагоги после начала занятий.'
                : 'Отмечайте посещаемость своих занятий с момента их начала.'}{' '}
              Отменённые занятия не учитываются.
            </p>
          </aside>
        </div>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="week-title"
        onCancel={(e) => {
          e.preventDefault()
          if (!busy) open()
        }}
      >
        {editor && (
          <form onSubmit={save}>
            <h2 id="week-title">
              {editor.kind === 'create'
                ? 'Новое занятие'
                : editor.kind === 'edit'
                  ? 'Изменить занятие'
                  : 'Отменить занятие?'}
            </h2>
            <small>
              {pupil.name} · {pupil.className}
            </small>
            {editor.kind === 'cancel' ? (
              <p>
                «{editor.lesson.title}», {fullDate(editor.lesson.date)}, {editor.lesson.start}. Семья
                увидит отметку об отмене.
              </p>
            ) : (
              <>
                <label>
                  Название занятия
                  <input autoFocus required name="title" maxLength={120} defaultValue={initial?.title} />
                </label>
                <label>
                  Дата
                  <input
                    required
                    name="date"
                    type="date"
                    min={firstDay}
                    max={lastDay}
                    defaultValue={editor.kind === 'create' ? editor.date : initial?.date}
                  />
                </label>
                <div className="week-times">
                  <label>
                    Начало
                    <input required type="time" name="start" defaultValue={initial?.start ?? '09:00'} />
                  </label>
                  <label>
                    Длительность, мин
                    <input
                      required
                      name="minutes"
                      type="number"
                      min={5}
                      max={180}
                      defaultValue={initial?.minutes ?? 30}
                    />
                  </label>
                </div>
                <label>
                  Кабинет
                  <input
                    name="room"
                    maxLength={80}
                    placeholder="Необязательно"
                    defaultValue={initial?.room}
                  />
                </label>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="week-tools">
              <button type="button" className="back" disabled={busy} onClick={() => open()}>
                Закрыть
              </button>
              <button className="primary" disabled={busy}>
                {editor.kind === 'cancel' ? 'Да, отменить' : 'Сохранить занятие'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  )
}
