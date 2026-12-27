import History from './History'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpenCheck, Check, Pencil, Plus, RefreshCw } from 'lucide-react'
import { roles, type Pupil, type SchoolSession } from '../../packages/contracts'
import {
  attendance,
  grades,
  type Grade,
  type Mark,
  type ScheduleAction,
  type ScheduledLesson,
} from '../../packages/contracts/schedule'
import './classbook.css'

type Props = { session: SchoolSession; pupil: Pupil; expire: () => void }
const dayKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
const dayLabel = (day: string) =>
  new Date(day + 'T12:00:00').toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
const target = ({ id, child, version }: ScheduledLesson) => ({ id, child, version })
const hasResult = (lesson: ScheduledLesson) => !!(lesson.grade || lesson.feedback)
const missed = (mark: Mark | null) => mark === 'absent' || mark === 'excused'
const staff = new Set(['teacher', 'expert', 'speech', 'psychologist', 'tutor'])

export default function Classbook(props: Props) {
  const { session, pupil } = props
  const { profile } = session
  if (!profile.children.includes(pupil.child) || (!staff.has(profile.role) && profile.role !== 'parent'))
    return null
  return <Journal key={JSON.stringify([session.context, profile.schoolId, pupil.child])} {...props} />
}

function Journal({ session, pupil, expire }: Props) {
  const { profile } = session
  const family = profile.role === 'parent'
  const [group, setGroup] = useState(pupil.className)
  const [student, setStudent] = useState('')
  const [subject, setSubject] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [list, setList] = useState<ScheduledLesson[]>([])
  const [busy, lock] = useState(true)
  const [ready, loaded] = useState(false)
  const [error, warn] = useState('')
  const [notice, notify] = useState('')
  const [now, setNow] = useState(Date.now)
  const [editing, edit] = useState<ScheduledLesson>()
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef<AbortController | null>(null)
  const assigned = profile.pupils.filter(
    (p) => profile.children.includes(p.child) && (!family || p.child === pupil.child),
  )
  const classes = Array.from(new Set(assigned.map((p) => p.className)))
  const roster = assigned.filter((p) => p.className === group)
  const names = new Map(roster.map((p) => [p.child, p.name]))
  const lessons = list.filter((l) => names.has(l.child) && (!student || String(l.child) === student))
  const subjects = Array.from(new Set(lessons.flatMap((l) => (l.subject ? [l.subject] : []))))
  const invalidRange = !!(from && to && from > to)
  const rows = lessons.filter(
    (l) => (!from || from <= l.date) && (!to || l.date <= to) && (!subject || l.subject === subject),
  )
  const today = dayKey(new Date(now))
  const start = new Date(today + 'T12:00:00')
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const monday = dayKey(start)
  start.setDate(start.getDate() + 6)
  const sunday = dayKey(start)
  const periods = [
    ['Сегодня', today, today],
    ['За неделю', monday, sunday],
    ['Весь период', '', ''],
  ]

  function open(lesson?: ScheduledLesson) {
    warn('')
    notify('')
    edit(lesson)
  }

  async function sync(action?: ScheduleAction) {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    lock(true)
    warn('')
    notify('')
    try {
      const response = await fetch('/api/schedule', {
        method: action ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-School': String(profile.schoolId),
          'X-Context': session.context,
        },
        signal,
        cache: 'no-store',
        body: action && JSON.stringify(action),
      })
      if (signal.aborted) return
      if ([401, 403].includes(response.status)) return expire()
      if (response.status === 409) {
        warn('Запись изменилась или занятие ещё не началось. Обновите журнал и проверьте данные.')
        return
      }
      if (response.status === 400) {
        warn('Проверьте отметку и текст комментария.')
        return
      }
      if (!response.ok) throw Error()
      const incoming: ScheduledLesson[] = await response.json()
      if (signal.aborted) return
      const permitted = new Set(assigned.map((p) => p.child))
      setList(
        incoming
          .filter((l) => permitted.has(l.child))
          .sort(
            (a, b) =>
              (b.date + b.start).localeCompare(a.date + a.start) || a.child - b.child || a.id - b.id,
          ),
      )
      loaded(true)
      setNow(Date.now())
      edit(undefined)
      if (action?.kind === 'grade')
        notify(action.grade || action.feedback ? 'Оценка сохранена.' : 'Результат удалён.')
      if (action?.kind === 'attendance') notify('Посещаемость сохранена.')
    } catch {
      if (!signal.aborted) warn('Не удалось получить журнал. Проверьте соединение и обновите данные.')
    } finally {
      if (pending.current === controller) pending.current = null
      if (!signal.aborted) lock(false)
    }
  }

  useEffect(() => {
    void sync()
    const timer = window.setInterval(() => setNow(Date.now()), 10000)
    return () => {
      pending.current?.abort()
      pending.current = null
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (editing) dialog.current?.showModal()
    else dialog.current?.close()
  }, [editing])
  useEffect(() => {
    if (subject && !subjects.includes(subject)) setSubject('')
  }, [subject, list, group, student])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editing || family || busy) return
    const fields = new FormData(e.currentTarget)
    const grade = (fields.get('grade') || null) as Grade | null
    const feedback = String(fields.get('feedback') ?? '').trim()
    if (!grade && !feedback && !hasResult(editing)) {
      warn('Выберите оценку или напишите комментарий для семьи.')
      return
    }
    void sync({ kind: 'grade', ...target(editing), grade, feedback })
  }

  return (
    <section className="classbook" aria-label="Электронный журнал">
      <div className="row">
        <h2>
          <BookOpenCheck size={24} />
          Электронный журнал
        </h2>
        <button className="back" disabled={busy} onClick={() => void sync()}>
          <RefreshCw size={17} />
          Обновить журнал
        </button>
      </div>
      <div className="panel cb-filter">
        <div className="row">
          {family ? (
            <strong>
              {pupil.name} · {group}
            </strong>
          ) : (
            <strong>
              Класс {group} · учеников в журнале {roster.length}
            </strong>
          )}
          <div className="cb-period">
            {periods.map(([label, first, last]) => (
              <button
                key={label}
                aria-pressed={from === first && to === last}
                onClick={() => {
                  setFrom(first)
                  setTo(last)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className={'cb-fields' + (family ? ' cb-single' : '')}>
          {!family && (
            <>
              <label>
                Класс
                <select
                  aria-label="Класс"
                  value={group}
                  onChange={(e) => {
                    setGroup(e.target.value)
                    setStudent('')
                    setSubject('')
                  }}
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ученик
                <select
                  aria-label="Ученик"
                  value={student}
                  onChange={(e) => {
                    setStudent(e.target.value)
                    setSubject('')
                  }}
                >
                  <option value="">Все ученики</option>
                  {roster.map((p) => (
                    <option key={p.child} value={p.child}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label>
            Предмет
            <select aria-label="Предмет" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">Все предметы</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Дата начала
            <input
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            Дата окончания
            <input
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
        {invalidRange && <p role="alert">Дата начала должна быть не позже даты окончания.</p>}
      </div>
      {error && !editing && <p role="alert">{error}</p>}
      {notice && (
        <p className="success" role="status">
          <Check size={18} />
          {notice}
        </p>
      )}
      {busy && !ready && <p role="status">Загружаем журнал…</p>}
      {ready && !invalidRange && (
        <div className="cb-ledger" aria-busy={busy}>
          <div className="row cb-intro">
            <strong>Записей за период · {rows.length}</strong>
            <small>
              {family
                ? 'Отметки и комментарии педагогов'
                : 'После начала занятия вы можете редактировать свои записи.'}
            </small>
          </div>
          {rows.length === 0 ? (
            <div className="panel cb-empty">
              <strong>За этот период занятий нет</strong>
              <p>Измените даты или проверьте расписание.</p>
            </div>
          ) : (
            <table aria-label="Занятия и результаты">
              <thead>
                <tr>
                  <th scope="col">Дата</th>
                  {!family && <th scope="col">Ученик</th>}
                  <th scope="col">Занятие</th>
                  <th scope="col">Посещаемость</th>
                  <th scope="col">Результат</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lesson) => {
                  const begun = new Date(lesson.date + 'T' + lesson.start).getTime() <= now
                  const writable = !family && lesson.mine && begun && !lesson.cancelled
                  const result = hasResult(lesson)
                  return (
                    <tr
                      key={lesson.id + ':' + lesson.child}
                      className={lesson.cancelled ? 'cb-off' : ''}
                    >
                      <td className="cb-date">
                        <time dateTime={lesson.date + 'T' + lesson.start}>{dayLabel(lesson.date)}</time>
                        <small>{lesson.start}</small>
                      </td>
                      {!family && <td className="cb-name">{names.get(lesson.child)}</td>}
                      <th scope="row">
                        {lesson.subject && <small>{lesson.subject}</small>}
                        <strong>{lesson.title}</strong>
                        <small>
                          {roles[lesson.role]}
                          {!family && lesson.mine && ' · Вы'}
                          {lesson.group && !family && ' · Группа'}
                        </small>
                      </th>
                      <td className="cb-attendance">
                        {writable ? (
                          <>
                            <select
                              aria-label="Посещаемость"
                              value={lesson.mark ?? ''}
                              disabled={busy}
                              onChange={(e) =>
                                void sync({
                                  kind: 'attendance',
                                  ...target(lesson),
                                  mark: (e.target.value || null) as Mark | null,
                                })
                              }
                            >
                              <option value="">{lesson.mark ? 'Снять отметку' : 'Нет отметки'}</option>
                              {Object.entries(attendance).map(([id, label]) => (
                                <option key={id} value={id} disabled={result && missed(id as Mark)}>
                                  {label}
                                </option>
                              ))}
                            </select>
                            {result && (
                              <small>Чтобы отметить отсутствие, сначала удалите результат.</small>
                            )}
                          </>
                        ) : (
                          <span>
                            {lesson.cancelled
                              ? 'Отменено'
                              : lesson.mark
                                ? attendance[lesson.mark]
                                : begun
                                  ? 'Нет отметки'
                                  : 'Запланировано'}
                          </span>
                        )}
                      </td>
                      <td className="cb-result">
                        {lesson.grade && <b>{grades[lesson.grade]}</b>}
                        {lesson.feedback && <div>{lesson.feedback}</div>}
                        {writable && !missed(lesson.mark) ? (
                          <button className="back" disabled={busy} onClick={() => open(lesson)}>
                            {result ? <Pencil size={16} /> : <Plus size={18} />}
                            {result ? 'Изменить оценку' : 'Оценить'}
                          </button>
                        ) : (
                          !result && <small>Без оценки</small>
                        )}
                        {!family && (
                          <History
                            session={session}
                            lesson={lesson}
                            name={names.get(lesson.child)}
                            expire={expire}
                          />
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="cb-editor-title"
        onCancel={(e) => {
          e.preventDefault()
          if (!busy) open()
        }}
      >
        {editing && (
          <form key={editing.id} onSubmit={submit}>
            <h2 id="cb-editor-title">Результат занятия</h2>
            <strong>
              {names.get(editing.child)} · {editing.title}
            </strong>
            <small>
              {dayLabel(editing.date)} · {editing.start}
            </small>
            <label>
              Оценка
              <select
                autoFocus
                name="grade"
                aria-label="Оценка"
                defaultValue={editing.grade ?? ''}
                disabled={busy}
              >
                <option value="">Без оценки</option>
                <optgroup label="Освоение навыка">
                  <option value="mastered">{grades.mastered}</option>
                  <option value="practice">{grades.practice}</option>
                  <option value="support">{grades.support}</option>
                </optgroup>
                <optgroup label="Отметка">
                  {['5', '4', '3', '2'].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label>
              Комментарий для семьи
              <textarea
                aria-label="Комментарий для семьи"
                name="feedback"
                defaultValue={editing.feedback}
                disabled={busy}
                maxLength={500}
                placeholder="Необязательно. Что получилось на занятии?"
              />
            </label>
            <small>
              Оценку и комментарий увидит семья ученика.{' '}
              {hasResult(editing) &&
                'Для удаления результата выберите «Без оценки», очистите комментарий и сохраните.'}
            </small>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button type="button" className="back" disabled={busy} onClick={() => open()}>
                Закрыть
              </button>
              <button className="primary" disabled={busy}>
                Сохранить оценку
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  )
}
