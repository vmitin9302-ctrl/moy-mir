import { type SchoolClosure, closedOn, lessonDates } from '../../packages/contracts/calendar'
import './calendar.css'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Plus, RefreshCw } from 'lucide-react'
import { roles, type SchoolSession, type Pupil } from '../../packages/contracts'
import {
  attendance,
  grades,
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

function GroupOptions({
  pupil,
  pupils,
  day,
  periods,
}: {
  pupil: Pupil
  pupils: Pupil[]
  day: string
  periods: SchoolClosure[]
}) {
  const peers = pupils.filter((p) => p.className === pupil.className && p.child !== pupil.child)
  const [added, setAdded] = useState<number[]>([])
  const [count, setCount] = useState('1')
  const [interval, setIntervalWeeks] = useState('1')
  const all = added.length === peers.length
  const n = Number(count)
  const until =
    day && Number.isInteger(n) && n > 1 && n <= 16
      ? (lessonDates(day, n, Number(interval), periods)[n - 1] ?? '2100-01-01')
      : undefined
  return (
    <>
      <fieldset className="week-series">
        <legend>Повторение</legend>
        <div className="week-times">
          <label>
            Число занятий
            <input
              type="number"
              name="count"
              required
              min={1}
              max={16}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
          {n > 1 && (
            <label>
              Интервал
              <select
                name="interval"
                value={interval}
                onChange={(e) => setIntervalWeeks(e.target.value)}
              >
                <option value="1">Каждую неделю</option>
                <option value="2">Через неделю</option>
              </select>
            </label>
          )}
        </div>
        {n > 1 && <small>Пропускаем каникулы и праздники, сохраняя интервал.</small>}
        <small aria-live="polite">
          {until
            ? until > lastDay
              ? 'Серия выходит за пределы 2099 года.'
              : 'Последнее занятие — ' +
                asDate(until).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }) +
                '.'
            : 'От 1 до 16 занятий, включая первое.'}
        </small>
      </fieldset>
      {peers.length > 0 && (
        <fieldset className="week-series">
          <legend>Участники · {pupil.className}</legend>
          <div className="week-members-head">
            <span aria-live="polite">
              Выбрано {added.length + 1} из {peers.length + 1}
            </span>
            {peers.length < 40 && (
              <button
                type="button"
                className="back"
                onClick={() => setAdded(all ? [] : peers.map((p) => p.child))}
              >
                {all ? 'Только текущий ученик' : 'Выбрать всех'}
              </button>
            )}
          </div>
          {peers.length >= 40 && <small>В группе может быть до 40 учеников.</small>}
          <div className="week-people">
            <label>
              <input type="checkbox" checked disabled />
              {pupil.name}
            </label>
            {peers.map((p) => {
              const checked = added.includes(p.child)
              return (
                <label key={p.child}>
                  <input
                    type="checkbox"
                    name="pupils"
                    value={p.child}
                    checked={checked}
                    disabled={!checked && added.length >= 39}
                    onChange={() =>
                      setAdded(checked ? added.filter((id) => id !== p.child) : [...added, p.child])
                    }
                  />
                  {p.name}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}
    </>
  )
}

function PupilWeek({ session, pupil, expire }: Props) {
  const { child } = pupil
  const readOnly = ['parent', 'director', 'admin'].includes(session.profile.role)
  const [now, setNow] = useState(Date.now)
  const today = local(new Date(now))
  const [week, setWeek] = useState(() => monday(today))
  const [filter, choose] = useState('')
  const [periods, setPeriods] = useState<SchoolClosure[]>([])
  const [list, setList] = useState<ScheduledLesson[]>([])
  const [blocked, setBlocked] = useState<Set<string>>(new Set())
  const [ready, setReady] = useState(false)
  const [busy, lock] = useState(true)
  const [editor, edit] = useState<Editor>()
  const [dayInput, changeDay] = useState('')
  const [error, warn] = useState('')
  const [message, notify] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const pendingRequest = useRef<AbortController | null>(null)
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
    if (next?.kind === 'create') changeDay(next.date)
    edit(next)
  }
  function showWeek(day: string) {
    clear()
    choose('')
    setWeek(monday(day))
  }
  async function request(action?: ScheduleAction) {
    if (pendingRequest.current) return
    const controller = new AbortController()
    pendingRequest.current = controller
    const { signal } = controller
    clear()
    lock(true)
    try {
      if (!action) {
        const daysOff = await fetch('/api/calendar', {
          signal,
          cache: 'no-store',
          headers: { 'X-School': String(session.profile.schoolId), 'X-Context': session.context },
        })
        if (daysOff.status === 401 || daysOff.status === 403) {
          if (!signal.aborted) expire()
          return
        }
        if (!daysOff.ok) throw Error()
        const calendar = await daysOff.json()
        if (signal.aborted) return
        setPeriods(calendar)
      }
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
      if (signal.aborted) return
      if (response.status === 401 || response.status === 403) {
        expire()
        return
      }
      if (response.status === 409) {
        warn(
          action?.kind === 'create' || action?.kind === 'edit'
            ? 'Время занято, школа закрыта, расписание или состав класса изменились. Изменения не сохранены ни для одного участника. Проверьте даты, отметки и доступность всех учеников.'
            : 'Изменения не сохранены. Обновите расписание и проверьте время занятия и отметки участников.',
        )
        return
      }
      if (response.status === 400) {
        warn('Проверьте название, дату, время и длительность занятия.')
        return
      }
      if (!response.ok) throw Error()
      const data: ScheduledLesson[] = await response.json()
      if (signal.aborted) return
      setBlocked(new Set(data.filter((l) => l.mark || l.grade || l.feedback).map((l) => l.occurrence)))
      setList(
        data
          .filter((l) => l.child === child)
          .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.id - b.id),
      )
      setReady(true)
      setNow(Date.now())
      if (action) {
        if (action.kind === 'create') {
          const first = lessonDates(action.date, action.count ?? 1, action.interval ?? 1, periods)[0]
          showWeek(first ?? action.date)
        } else if (action.kind === 'edit') showWeek(action.date)
        edit(undefined)
        notify(
          action.kind === 'create'
            ? 'Занятие добавлено.'
            : action.kind === 'edit'
              ? 'Занятие изменено.'
              : action.kind === 'cancel'
                ? 'Занятие отменено.'
                : action.kind === 'attendance' && action.mark
                  ? 'Отметка сохранена.'
                  : 'Отметка снята.',
        )
      }
    } catch {
      if (!signal.aborted)
        warn('Не удалось обновить расписание. Проверьте соединение и повторите попытку.')
    } finally {
      if (pendingRequest.current === controller) pendingRequest.current = null
      if (!signal.aborted) lock(false)
    }
  }
  useEffect(() => {
    void request()
    const timer = window.setInterval(() => setNow(Date.now()), 10000)
    return () => {
      pendingRequest.current?.abort()
      pendingRequest.current = null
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
    const fields = new FormData(event.currentTarget)
    const scope = fields.has('following')
      ? { following: true, followingVersions: later.map(({ id, version }) => ({ id, version })) }
      : {}
    if (editor.kind === 'cancel') {
      void request({ kind: 'cancel', ...target(editor.lesson), ...scope })
      return
    }
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const lesson = {
      child,
      title: value('title'),
      date: value('date'),
      start: value('start'),
      minutes: Number(value('minutes')),
      room: value('room'),
      subject: value('subject'),
    }
    if (!lesson.title) {
      warn('Введите название занятия.')
      return
    }
    if (startMinute(lesson.start) + lesson.minutes > 1440) {
      warn('Занятие должно закончиться не позднее полуночи.')
      return
    }
    if (editor.kind === 'create') {
      const count = Number(fields.get('count'))
      const interval: 1 | 2 = value('interval') === '2' ? 2 : 1
      if (count === 1 && closedOn(periods, lesson.date)) {
        warn('Школа закрыта в этот день. Выберите другую дату.')
        return
      }
      if (lessonDates(lesson.date, count, interval, periods).length !== count) {
        warn('Последнее занятие должно состояться до конца 2099 года.')
        return
      }
      const children = [child, ...fields.getAll('pupils').map(Number)]
      void request({
        kind: 'create',
        ...lesson,
        ...(children.length > 1 ? { children, expectedClass: pupil.className } : {}),
        ...(count > 1 ? { count, interval } : {}),
      })
    } else void request({ kind: 'edit', ...lesson, ...target(editor.lesson), ...scope })
  }
  const initial = editor?.kind === 'edit' ? editor.lesson : undefined
  const changing = editor && editor.kind !== 'create' ? editor.lesson : undefined
  const later = changing
    ? list.filter((l) => l.series === changing.series && l.position > changing.position && !l.cancelled)
    : []
  const seriesBlocked = later.some((l) => blocked.has(l.occurrence))
  function participants(lesson: ScheduledLesson) {
    if (readOnly) return ''
    return session.profile.pupils
      .filter((p) => lesson.participants?.includes(p.child))
      .map((p) => p.name)
      .join(', ')
  }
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
                const closure = closedOn(periods, day)
                const count = active.filter((l) => l.date === day).length
                return (
                  <button
                    key={day}
                    disabled={busy || day < firstDay || day > lastDay}
                    className={closure ? 'week-closed' : ''}
                    aria-label={fullDate(day) + (closure ? ', ' + closure.name : ', занятий ' + count)}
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
            {periods
              .filter((p) => p.from <= selected.at(-1)! && p.to >= selected[0])
              .map((p) => (
                <div className="week-holiday" key={p.id}>
                  <b>{p.name}</b>
                  {p.type === 'holiday' ? 'Праздник' : 'Каникулы'} ·{' '}
                  {asDate(p.from).toLocaleDateString('ru-RU')}
                  {p.from !== p.to ? ' — ' + asDate(p.to).toLocaleDateString('ru-RU') : ''}
                </div>
              ))}
            {filter && (
              <button disabled={busy} className="back" onClick={() => choose('')}>
                Показать всю неделю
              </button>
            )}
            {empty && !(filter && closedOn(periods, filter)) && (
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
                    const canEdit = !readOnly && l.mine && !l.cancelled && !blocked.has(l.occurrence)
                    const graded = !!(l.grade || l.feedback)
                    const names = participants(l)
                    return (
                      <article key={l.id} className={l.cancelled ? 'week-cancelled' : ''}>
                        <div className="week-time">
                          <b>{l.start}</b>
                          <small>до {endTime(l)}</small>
                        </div>
                        <div className="week-info">
                          {l.subject && <span className="week-subject">{l.subject}</span>}
                          <strong>{l.title}</strong>
                          {l.group && (
                            <div className="week-group">
                              <b>Групповое занятие</b>
                              {names && <span>{names}</span>}
                            </div>
                          )}
                          {l.count > 1 && (
                            <div className="week-repeat">
                              Занятие {l.position} из {l.count} ·{' '}
                              {l.interval === 2 ? 'через неделю' : 'каждую неделю'}
                            </div>
                          )}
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
                          {graded && (
                            <div className="week-feedback">
                              {l.grade && <b>{grades[l.grade]}</b>}
                              {l.feedback && <div>{l.feedback}</div>}
                            </div>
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
                                  void request({
                                    kind: 'attendance',
                                    ...target(l),
                                    mark: mark || null,
                                  })
                                }}
                              >
                                <option value="">{l.mark ? 'Снять отметку' : 'Нет отметки'}</option>
                                {marks.map((m) => (
                                  <option
                                    key={m}
                                    value={m}
                                    disabled={graded && (m === 'absent' || m === 'excused')}
                                  >
                                    {attendance[m]}
                                  </option>
                                ))}
                              </select>
                              {l.group && <small>Посещаемость · {pupil.name}</small>}
                              {!canEdit && (
                                <small>
                                  {l.group
                                    ? 'Для изменения занятия снимите оценки, комментарии и отметки о посещении у всей группы.'
                                    : graded
                                      ? 'Сначала удалите оценку и комментарий в журнале, затем снимите отметку о посещении.'
                                      : 'Для изменения занятия снимите отметку.'}
                                </small>
                              )}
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
            {active.length > 0 && (
              <div className="week-summary">
                <b>Занятий · {active.length}</b>
                <div aria-hidden className="week-chart">
                  {[
                    ...marks.map((mark) => active.filter((l) => l.mark === mark).length),
                    pending,
                    future,
                  ].map((count, i) => (
                    <i key={i} style={{ flex: count }} />
                  ))}
                </div>
              </div>
            )}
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
                  Предмет
                  <input
                    name="subject"
                    maxLength={80}
                    placeholder="Необязательно"
                    defaultValue={initial?.subject}
                  />
                </label>
                <label>
                  Дата
                  <input
                    required
                    name="date"
                    type="date"
                    onChange={(e) => changeDay(e.currentTarget.value)}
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
            {editor.kind === 'create' && (
              <GroupOptions
                pupil={pupil}
                pupils={session.profile.pupils}
                day={dayInput}
                periods={periods}
              />
            )}
            {changing?.group && (
              <p className="week-group-note">
                Изменения коснутся всей группы.
                {participants(changing) && <span>{participants(changing)}</span>}
              </p>
            )}
            {!!later.length && (
              <fieldset className="week-series">
                <legend>Занятия серии</legend>
                <label className="week-follow">
                  <input type="checkbox" name="following" disabled={seriesBlocked} />
                  Это и следующие занятия
                </label>
                <small>
                  {seriesBlocked
                    ? 'Сначала снимите отметки в следующих занятиях. Сейчас можно изменить только одно занятие.'
                    : 'Занятий в серии с этой даты — ' +
                      (1 + later.length) +
                      '. Отменённые занятия пропускаются.' +
                      (editor.kind === 'edit'
                        ? ' При переносе все даты сдвинутся на одинаковое число дней.'
                        : '')}
                </small>
              </fieldset>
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
