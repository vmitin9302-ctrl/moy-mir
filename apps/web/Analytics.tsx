import { useEffect, useMemo, useState } from 'react'
import { ChartNoAxesCombined, RefreshCw } from 'lucide-react'
import type { Pupil, SchoolSession } from '../../packages/contracts'
import { grades, type Grade, type ScheduledLesson } from '../../packages/contracts/schedule'
import type { RouteGoal } from '../../packages/contracts/routes'
import { analytics, coveredChildren, type Scope } from '../../packages/report/analytics'
import { calendarDay } from '../../packages/report/progress'
import './analytics.css'
function Gauge({ value }: { value: number | null }) {
  if (value === null) return null
  return (
    <svg
      aria-hidden
      className="an-gauge"
      viewBox="0 0 50 50"
      fill="none"
      stroke="currentColor"
      strokeWidth="5.5"
    >
      <circle cx="25" cy="25" r="20" opacity=".12" />
      <circle
        cx="25"
        cy="25"
        r="20"
        pathLength="100"
        strokeDasharray={value + ' 100'}
        transform="rotate(-90 25 25)"
      />
    </svg>
  )
}

type Props = { session: SchoolSession; pupil: Pupil; expire: () => void }
type Data = { lessons: ScheduledLesson[]; goals: RouteGoal[] }
type Report = NonNullable<ReturnType<typeof analytics>>
const numbers: Grade[] = ['2', '3', '4', '5']
const qualities: Grade[] = ['mastered', 'support', 'practice']
const date = (value: string) => value.split('-').reverse().join('.')
const amount = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
const percent = (value: number | null) => (value === null ? '—' : Math.round(value) + '%')
const steps = (route: Report['current']['routes']) =>
  route.steps ? route.completed + ' из ' + route.steps : '—'

function Results({ data }: { data: Report }) {
  const { current, previous, trend, subjects } = data
  const [metric, setMetric] = useState<'average' | 'attendance'>('average')
  const score = metric === 'average'
  const show = score ? amount : percent
  return (
    <>
      {!current.scheduled && !current.routes.planned && (
        <p role="status">За этот период нет занятий или целей.</p>
      )}
      <div className="an-compare">
        Сравнение с предыдущим периодом · {date(data.previousFrom)} — {date(data.previousTo)}
      </div>
      <dl className="an-summary">
        {[
          ['Средний балл', amount(current.average), amount(previous.average)],
          ['Посещаемость', percent(current.attendance), percent(previous.attendance)],
          ['Освоено шагов', steps(current.routes), steps(previous.routes)],
          ['Занятий', current.events, previous.events],
        ].map(([title, now, before]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>
              {now}
              {title === 'Посещаемость' ? (
                <Gauge value={current.attendance} />
              ) : title === 'Освоено шагов' ? (
                <Gauge
                  value={
                    current.routes.steps ? (100 * current.routes.completed) / current.routes.steps : null
                  }
                />
              ) : null}
            </dd>
            <dd>Ранее · {before}</dd>
          </div>
        ))}
      </dl>
      <div className="an-columns">
        <div className="panel">
          <div className="row">
            <h3>Изменения за период</h3>
            <select
              aria-label="Показатель графика"
              value={metric}
              onChange={(e) => setMetric(e.target.value === 'average' ? 'average' : 'attendance')}
            >
              <option value="average">Средний балл</option>
              <option value="attendance">Посещаемость</option>
            </select>
          </div>
          <ol
            className="an-trend"
            aria-label={score ? 'Средний балл за период' : 'Посещаемость за период'}
          >
            {trend.map((point) => {
              const value = point[metric]
              const span =
                point.start === point.end
                  ? date(point.start)
                  : date(point.start) + ' — ' + date(point.end)
              return (
                <li
                  key={point.start}
                  title={span}
                  tabIndex={0}
                  aria-label={span + ' · ' + (score ? 'Средний балл ' : 'Посещаемость ') + show(value)}
                >
                  <b>{show(value)}</b>
                  <div aria-hidden="true">
                    <i style={{ height: ((value ?? 0) * 100) / (score ? 5 : 100) + '%' }} />
                  </div>
                  <span>
                    {date(point.start).slice(0, 5)}
                    {point.start !== point.end && (
                      <>
                        <br />– {date(point.end).slice(0, 5)}
                      </>
                    )}
                  </span>
                </li>
              )
            })}
          </ol>
          <small>
            Прочерк означает, что отметок нет. Для среднего балла учитываются только оценки от 2 до 5.
          </small>
        </div>
        <div className="panel an-distribution">
          {[
            { label: 'Числовые оценки', keys: numbers, n: current.numeric, old: previous.numeric },
            {
              label: 'Качественные оценки',
              keys: qualities,
              n: current.qualitative,
              old: previous.qualitative,
            },
          ].map((group) => (
            <div key={group.label}>
              <h3>{group.label}</h3>
              <small>
                Всего · {group.n} &nbsp; Ранее · {group.old}
              </small>
              {group.keys.map((key) => (
                <div key={key}>
                  <span>{grades[key]}</span>
                  <progress aria-label={grades[key]} max={group.n || 1} value={current.byGrade[key]} />
                  <b>{current.byGrade[key]}</b>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <section className="panel">
        <h3>По предметам</h3>
        {!subjects.length ? (
          <p>В расписании пока нет занятий за эти даты.</p>
        ) : (
          <>
            <div className="an-grid an-head" aria-hidden="true">
              <span>Предмет</span>
              <span>Средний балл</span>
              <span>Числовые</span>
              <span>Качественные</span>
              <span>Посещено</span>
            </div>
            {subjects.map((subject) => (
              <div className="an-grid analytics-subject" key={subject.name}>
                <strong>{subject.name}</strong>
                <span>
                  <small>Средний балл</small>
                  {amount(subject.average)}
                </span>
                <span>
                  <small>Числовые</small>
                  {subject.numeric}
                </span>
                <span>
                  <small>Качественные</small>
                  {subject.qualitative}
                </span>
                <span>
                  <small>Посещено</small>
                  {subject.marked ? subject.visited + ' из ' + subject.marked : '—'}
                </span>
              </div>
            ))}
          </>
        )}
      </section>
      <div className="an-columns">
        <section className="panel">
          <h3>Посещение занятий</h3>
          <p>
            Посещено {current.visited} из {current.marked} отмеченных. Опозданий · {current.byMark.late}.
          </p>
          <p>
            Пропущено · {current.byMark.absent}. По уважительной причине · {current.byMark.excused}. Без
            отметки · {current.scheduled - current.marked}.
          </p>
          <small>
            Опоздание считается посещением. В расчёт входят оба вида пропусков. Отменённые занятия
            исключены.
          </small>
        </section>
        <section className="panel">
          <h3>Индивидуальные цели</h3>
          <p>
            Целей с оценкой · {current.routes.assessed} из {current.routes.planned}.
          </p>
          <p>Освоено шагов · {steps(current.routes)}.</p>
          <small>
            По каждой цели взята последняя оценка за период. Цели без оценки не меняют число освоенных
            шагов.
          </small>
        </section>
      </div>
    </>
  )
}

export default function Analytics(props: Props) {
  return (
    <Panel
      key={JSON.stringify([props.session.context, props.session.profile.schoolId, props.pupil.child])}
      {...props}
    />
  )
}

function Panel({ session, pupil, expire }: Props) {
  const { profile, context } = session
  const [from, start] = useState(() => {
    const now = new Date()
    return calendarDay(now.setDate(now.getDate() - 29))
  })
  const [to, end] = useState(() => calendarDay(Date.now()))
  const [scope, choose] = useState<Scope>('pupil')
  const [data, set] = useState<Data>()
  const [error, fail] = useState(false)
  const [refresh, reload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const headers = { 'X-Context': context, 'X-School': String(profile.schoolId) }
    async function fetchAll() {
      try {
        const responses = await Promise.all(
          ['schedule', 'routes'].map((path) =>
            fetch('/api/' + path, { headers, signal, cache: 'no-store' }),
          ),
        )
        if (signal.aborted) return
        if (responses.some((r) => r.status === 401 || r.status === 403)) {
          expire()
          return
        }
        if (!responses.every((r) => r.ok)) throw Error()
        const [lessons, goals]: [ScheduledLesson[], RouteGoal[]] = await Promise.all([
          responses[0].json(),
          responses[1].json(),
        ])
        // Keep only this pupil or their assigned classmates; never display lesson feedback or names.
        const allowed = coveredChildren(profile, pupil.child, 'class')
        if (!signal.aborted)
          set({
            lessons: lessons.filter((l) => allowed.has(l.child)),
            goals: goals.filter((g) => allowed.has(g.child)),
          })
      } catch {
        if (!signal.aborted) fail(true)
      }
    }
    void fetchAll()
    return () => controller.abort()
  }, [refresh])
  const report = useMemo(
    () => data && analytics(data.lessons, data.goals, profile, pupil.child, scope, from, to),
    [data, profile, pupil.child, scope, from, to],
  )
  return (
    <section className="analytics">
      <div className="row">
        <h2>
          <ChartNoAxesCombined />
          Динамика обучения
        </h2>
        <button
          className="back"
          disabled={!error && !data}
          onClick={() => {
            set(undefined)
            fail(false)
            reload(refresh + 1)
          }}
        >
          <RefreshCw size={19} />
          Обновить
        </button>
      </div>
      <div className="an-filters">
        {profile.role === 'parent' ? (
          <strong>
            {pupil.name} · {pupil.className}
          </strong>
        ) : (
          <label>
            Охват
            <select
              value={scope}
              onChange={(e) => choose(e.target.value === 'class' ? 'class' : 'pupil')}
            >
              <option value="pupil">{pupil.name}</option>
              <option value="class">Класс · {pupil.className}</option>
            </select>
          </label>
        )}
        <label>
          Дата начала
          <input
            type="date"
            min="2000-01-01"
            max="2099-12-31"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          Дата окончания
          <input
            type="date"
            min="2000-01-01"
            max="2099-12-31"
            value={to}
            onChange={(e) => end(e.target.value)}
          />
        </label>
      </div>
      {error ? (
        <p role="alert">Не удалось загрузить данные. Проверьте соединение и нажмите «Обновить».</p>
      ) : !data ? (
        <p role="status">Загружаем показатели…</p>
      ) : !report ? (
        <p role="alert">Укажите даты с 2000 по 2099 год. Начало должно быть не позже окончания.</p>
      ) : (
        <>
          {scope === 'class' && (
            <p>
              Доступно учеников · {report.pupilCount}. Групповое занятие учитывается один раз, оценки и
              посещения — отдельно для каждого ученика.
            </p>
          )}
          <Results data={report} />
        </>
      )}
    </section>
  )
}
