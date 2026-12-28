import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, ClipboardCheck, FileText, RefreshCw, ShieldCheck, X } from 'lucide-react'
import type { Pupil, SchoolSession } from '../../packages/contracts'
import {
  browse,
  disciplines,
  domains,
  exercises,
  levels,
  type Exercise,
  type Observation,
  type Discipline,
} from '../../packages/contracts/specialist'
import {
  difficulties,
  assistance,
  defaultPractice,
  responses,
  responseGuides,
  paces,
  paceGuides,
  type Practice,
  statuses,
  type Plan,
  type SupportAction,
  type SupportState,
  type Difficulty,
} from '../../packages/contracts/support'
import './specialist-desk.css'

type Props = { session: SchoolSession; pupil?: Pupil; expire: () => void }
const format = (d: number) => new Date(d).toLocaleDateString('ru-RU')
function isoDate(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

export function useSupport({ session, pupil, expire }: Props) {
  const [state, setState] = useState<SupportState>()
  const [action, setAction] = useState<SupportAction['kind']>('list')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, lock] = useState(true)
  const active = useRef<AbortController | null>(null)
  async function send(command: SupportAction, success = '') {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    lock(true)
    setAction(command.kind)
    setError('')
    setMessage('')
    try {
      const reply = await fetch('/api/support', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
        },
        body: JSON.stringify(command),
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (reply.status === 401 || reply.status === 403) return expire()
      if (reply.status === 409)
        return setError(
          command.kind === 'complete'
            ? 'Назначение, допуск или шаги цели изменились. Обновите список и ещё раз проверьте освоенные шаги.'
            : 'Состояние изменилось или упражнение уже назначено на эту цель. Обновите список и проверьте решение эксперта.',
        )
      if (reply.status === 400) return setError('Проверьте выбранный материал, даты и заполненные поля.')
      if (!reply.ok) throw Error()
      const next: SupportState = await reply.json()
      if (controller.signal.aborted) return
      setState(next)
      setMessage(success)
      return next
    } catch {
      if (!controller.signal.aborted)
        setError('Не удалось получить назначения. Обновите список перед повторной отправкой.')
    } finally {
      if (active.current === controller) {
        active.current = null
        lock(false)
      }
    }
  }
  const refresh = () => send({ kind: 'list', child: pupil?.child })
  useEffect(() => {
    setState(undefined)
    void refresh()
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [session.context, session.profile.schoolId, pupil?.child])
  const reviews = new Map(state?.reviews.map((r) => [r.exercise, r]))
  return { state, action, busy, send, error, message, refresh, reviews }
}
type Support = ReturnType<typeof useSupport>

function instructions(item: Exercise, mode: Practice['assistance']) {
  switch (mode) {
    case 'solo':
      return 'Дайте время для самостоятельного ответа. Не подсказывайте без просьбы.'
    case 'visual':
      return item.hint
    case 'model':
      return item.model + ' Затем предложите попробовать в своём темпе.'
    case 'together':
      return item.together
  }
}
function PracticeSummary({ item, choice }: { item: Exercise; choice: Practice }) {
  return (
    <div className="practice-summary">
      <strong>{assistance[choice.assistance]}</strong>
      <p>{item.solo}</p>
      <p>{instructions(item, choice.assistance)}</p>
      <b>Ответ · {responses[choice.response]}</b>
      <p>{responseGuides[choice.response]}</p>
      <b>Темп · {paces[choice.pace]}</b>
      <p>{paceGuides[choice.pace]}</p>
    </div>
  )
}

export function Guide({
  item,
  approved = false,
  home = false,
  difficulty = 'standard',
  practice,
}: {
  item: Exercise
  approved?: boolean
  home?: boolean
  difficulty?: Difficulty
  practice?: Practice
}) {
  return (
    <div className="support-guide">
      <div className="support-tags">
        <span>{domains[item.domain]}</span>
        <span data-verified={approved}>
          {approved ? 'Допущено школой' : 'Черновик · требуется экспертиза'}
        </span>
      </div>
      <dl>
        <dt>Цель</dt>
        <dd>{item.goal}</dd>
        <dt>Подготовьте</dt>
        <dd>{item.materials}</dd>
        <dt>Как провести</dt>
        <dd>{item.focus}</dd>
        {practice ? (
          <>
            <dt>Как договорились заниматься</dt>
            <dd>
              <PracticeSummary item={item} choice={practice} />
            </dd>
          </>
        ) : (
          <>
            <dt>Задание для ребёнка</dt>
            <dd>{item.solo}</dd>
            {(Object.keys(assistance) as Practice['assistance'][]).map((mode) => (
              <Fragment key={mode}>
                <dt>{assistance[mode]}</dt>
                <dd>{instructions(item, mode)}</dd>
              </Fragment>
            ))}
          </>
        )}
        {(!home || difficulty === 'easy') && (
          <>
            <dt>Как упростить</dt>
            <dd>{item.easy}</dd>
          </>
        )}
        {(!home || difficulty === 'stretch') && (
          <>
            <dt>Как усложнить</dt>
            <dd>{item.stretch}</dd>
          </>
        )}
        <dt>Что отметить</dt>
        <dd>{item.record}</dd>
        <dt>{home ? 'Вариант с домашними материалами' : 'Дома'}</dt>
        <dd>{item.family}</dd>
      </dl>
      <small>
        Для подсказки подготовьте рисунок или отметку, для показа можно взять другой знакомый пример.
        Если действие неудобно, взрослый выполнит его по указанию ребёнка. Способ ответа можно менять.
        Принимайте отказ и просьбу о перерыве, не считайте молчание согласием.
      </small>
    </div>
  )
}

function Verify({ support }: { support: Support }) {
  const [role, chooseRole] = useState<Discipline>('expert')
  const [domain, chooseDomain] = useState('')
  const [text, search] = useState('')
  const [status, filter] = useState('')
  const [selected, choose] = useState('')
  const { reviews, send, state, busy } = support
  const results = browse(role, text, '', domain).filter(
    ({ item }) => !status || status === (reviews.get(item.id)?.approved ? 'approved' : 'draft'),
  )
  const item = results.find(({ item }) => item.id === selected)?.item ?? results[0]?.item
  const review = reviews.get(item?.id)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    if (!item || !state || busy || !form.get('confirm')) return
    const approved = !review?.approved
    void send(
      {
        kind: 'review',
        edition: state.edition,
        exercise: item.id,
        approved,
        previous: review?.id ?? 0,
        basis: String(form.get('basis')),
      },
      approved
        ? 'Решение записано. Упражнение доступно для назначения.'
        : 'Допуск отозван. Активные назначения приостановлены.',
    )
  }
  return (
    <>
      <p>
        Записывайте только решения педагогического эксперта по результатам проверки содержания,
        доступности и условий применения. До допуска назначение заблокировано.
      </p>
      <div className="support-filters">
        <label>
          Специалист
          <select
            value={role}
            onChange={(e) => {
              chooseRole(e.target.value as Discipline)
              chooseDomain('')
              choose('')
            }}
          >
            {Object.entries(disciplines).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Направление
          <select value={domain} onChange={(e) => chooseDomain(e.target.value)}>
            <option value="">Все направления</option>
            {Object.entries(domains)
              .filter(([d]) => browse(role, '', '', d).length)
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
        <label>
          Решение
          <select value={status} onChange={(e) => filter(e.target.value)}>
            <option value="">Все материалы</option>
            <option value="draft">Без допуска</option>
            <option value="approved">Допущены</option>
          </select>
        </label>
        <label>
          Поиск
          <input
            type="search"
            placeholder="Тема или материал"
            value={text}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div className="support-review">
        <div className="support-list">
          <strong role="status">Найдено · {results.length}</strong>
          {results.map(({ skill, item: row }) => (
            <button
              type="button"
              aria-pressed={item?.id === row.id}
              key={row.id}
              onClick={() => choose(row.id)}
            >
              <small>
                {skill.title} · {reviews.get(row.id)?.approved ? 'Допущено' : 'Черновик'}
              </small>
              {row.name}
            </button>
          ))}
        </div>
        {item && (
          <div className="panel" key={item.id}>
            <h3>{item.name}</h3>
            <Guide item={item} approved={review?.approved} />
            {review && (
              <p>
                {review.approved ? 'Допуск' : 'Допуск отозван'} · {format(review.created)} ·{' '}
                {review.basis}
              </p>
            )}
            <form key={review?.id ?? 0} onSubmit={submit}>
              <label>
                Основание решения
                <input
                  name="basis"
                  maxLength={240}
                  required
                  placeholder="Номер и дата заключения без персональных данных"
                />
              </label>
              <label className="support-check">
                <input type="checkbox" name="confirm" required />
                {review?.approved
                  ? 'Подтверждаю отзыв допуска и приостановку назначений'
                  : 'Подтверждаю положительное заключение эксперта для этой редакции'}
              </label>
              <button className="primary" disabled={busy}>
                {review?.approved ? 'Отозвать допуск' : 'Записать допуск'}
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  )
}

export function Assign({ pupil, item, support }: { pupil: Pupil; item: Exercise; support: Support }) {
  const { state, busy, send, reviews } = support
  const [goal, select] = useState('')
  const [level, pick] = useState<Difficulty>('standard')
  const [practice, adapt] = useState<Practice>(defaultPractice)
  const review = reviews.get(item.id)
  const now = new Date(),
    end = new Date()
  end.setDate(now.getDate() + 14)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!review?.approved || !state || busy) return
    const form = new FormData(e.currentTarget)
    void send(
      {
        kind: 'assign',
        child: pupil.child,
        exercise: item.id,
        edition: state.edition,
        review: review.id,
        difficulty: level,
        practice,
        goal: goal ? Number(goal) : null,
        ...(!goal ? { start: String(form.get('start')), end: String(form.get('end')) } : {}),
      },
      'Упражнение назначено. Семья увидит его в разделе «Упражнения».',
    )
  }
  return (
    <div className="panel support-assign">
      <h3>
        <ClipboardCheck size={20} /> Назначить упражнение
      </h3>
      {review?.approved && state ? (
        <form onSubmit={submit}>
          <strong>
            {item.name} · {pupil.name}
          </strong>
          <label>
            Вариант
            <select value={level} onChange={(e) => pick(e.target.value as Difficulty)}>
              {Object.entries(difficulties).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <p>{level === 'easy' ? item.easy : level === 'stretch' ? item.stretch : item.family}</p>
          <fieldset className="practice-options" disabled={busy}>
            <legend>Как заниматься · {pupil.name}</legend>
            <label>
              Способ выполнения
              <select
                value={practice.assistance}
                onChange={(e) =>
                  adapt({ ...practice, assistance: e.target.value as Practice['assistance'] })
                }
              >
                {Object.entries(assistance).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Как ребёнку удобно ответить
              <select
                value={practice.response}
                onChange={(e) =>
                  adapt({ ...practice, response: e.target.value as Practice['response'] })
                }
              >
                {Object.entries(responses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Темп занятия
              <select
                value={practice.pace}
                onChange={(e) => adapt({ ...practice, pace: e.target.value as Practice['pace'] })}
              >
                {Object.entries(paces).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div aria-live="polite">
              <PracticeSummary item={item} choice={practice} />
            </div>
          </fieldset>
          <label>
            Цель маршрута
            <select value={goal} onChange={(e) => select(e.target.value)}>
              <option value="">Создать цель по упражнению</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} · {g.start}
                </option>
              ))}
            </select>
          </label>
          {!goal && (
            <>
              <div className="support-dates">
                <label>
                  Начало
                  <input
                    name="start"
                    type="date"
                    required
                    min="2000-01-01"
                    max="2099-12-31"
                    defaultValue={isoDate(now)}
                  />
                </label>
                <label>
                  Завершение
                  <input
                    name="end"
                    type="date"
                    required
                    min="2000-01-01"
                    max="2099-12-31"
                    defaultValue={isoDate(end)}
                  />
                </label>
              </div>
              <small>
                Цель «{item.goal}». Сначала договоритесь о способе ответа. Попробуйте выполнить задание.
                В конце обсудите результат.
              </small>
            </>
          )}
          <small>
            Цель, задание, способ выполнения, ответ семьи и итог будут видны участникам маршрута. Личное
            наблюдение останется у вас.
          </small>
          <button disabled={busy} className="primary">
            Назначить в маршрут
          </button>
        </form>
      ) : (
        <p>
          {!state
            ? 'Сверяем решение школы…'
            : 'Назначение доступно после регистрации заключения эксперта директором.'}
        </p>
      )}
      {support.action === 'assign' && <Feedback support={support} />}
    </div>
  )
}

function Feedback({ support }: { support: Support }) {
  return (
    <>
      {support.error && <p role="alert">{support.error}</p>}
      {support.message && (
        <p role="status" className="success">
          {support.message}
        </p>
      )}
    </>
  )
}

function PlanRow({
  plan,
  support,
  pupil,
  parent,
}: {
  plan: Plan
  support: Support
  pupil: Pupil
  parent: boolean
}) {
  const { state, busy, reviews, send } = support
  const goal = state?.goals.find((g) => g.id === plan.goal)
  const item = exercises.get(plan.exercise)?.item
  const current = reviews.get(plan.exercise)
  const approved = !!item && !!current?.approved && current.id === plan.review
  const practice =
    plan.assistance && plan.response && plan.pace
      ? { assistance: plan.assistance, response: plan.response, pace: plan.pace }
      : undefined
  const active = plan.state === 'assigned' || plan.state === 'reported'
  const answer = parent && plan.state === 'assigned'
  function action(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!state || busy || !approved || !goal) return
    const data = new FormData(e.currentTarget)
    const args = {
      child: pupil.child,
      id: plan.id,
      version: plan.version,
      edition: state.edition,
      body: String(data.get('body')),
    }
    void send(
      answer
        ? { ...args, kind: 'report' }
        : {
            ...args,
            kind: 'complete',
            completed: Number(data.get('completed')),
            expectedGoalVersion: goal.version,
          },
      answer ? 'Ответ добавлен в маршрут.' : 'Итог сохранён в маршруте.',
    )
  }
  return (
    <details className="support-row">
      <summary>
        <span>
          <small>
            {format(plan.created)} · {disciplines[plan.discipline]} · {difficulties[plan.difficulty]}
          </small>
          <strong>{item?.name ?? 'Архивное упражнение'}</strong>
        </span>
        <b>{active && !approved ? 'Приостановлено' : statuses[plan.state]}</b>
      </summary>
      <p>
        Цель · {goal?.title} · {goal?.start} — {goal?.end}
      </p>
      {item && approved && plan.state !== 'cancelled' && (
        <Guide item={item} approved home={parent} difficulty={plan.difficulty} practice={practice} />
      )}
      {!approved && active && (
        <p>
          Допуск материала изменился. Не выполняйте упражнение. Обратитесь к специалисту за новым
          назначением.
        </p>
      )}
      {plan.feedback && <p>Ответ семьи · {plan.feedback}</p>}
      {plan.result && <p>Итог специалиста · {plan.result}</p>}
      {active && approved && goal && (answer || plan.mine) && (
        <form onSubmit={action}>
          {!parent && (
            <label>
              Освоено шагов цели
              <select key={goal.version} required defaultValue="" name="completed">
                <option value="" disabled>
                  Выберите число шагов
                </option>
                <option value="0">0</option>
                {goal?.steps.map((s, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1} · {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {answer ? 'Как прошло дома' : 'Итог для семьи'}
            <textarea
              name="body"
              required
              maxLength={900}
              placeholder="Что получилось и какая поддержка пригодилась?"
            />
          </label>
          <small>
            Запись попадёт в индивидуальный маршрут. Её увидят семья и сотрудники, работающие с ребёнком.
          </small>
          <button className="primary" disabled={busy}>
            {answer ? 'Передать ответ' : 'Завершить и обновить маршрут'}
          </button>
        </form>
      )}
      {active && plan.mine && state && (
        <button
          className="back"
          disabled={busy}
          onClick={() => {
            if (confirm('Отменить назначение? Цель и уже внесённые записи сохранятся.'))
              void send(
                {
                  kind: 'cancel',
                  id: plan.id,
                  child: pupil.child,
                  version: plan.version,
                  edition: state.edition,
                },
                'Назначение отменено.',
              )
          }}
        >
          Отменить назначение
        </button>
      )}
    </details>
  )
}

export function Plans({
  support,
  pupil,
  parent = false,
}: {
  support: Support
  pupil: Pupil
  parent?: boolean
}) {
  const [history, show] = useState(false)
  const rows = support.state?.plans.filter((p) =>
    history ? ['completed', 'cancelled'].includes(p.state) : ['assigned', 'reported'].includes(p.state),
  )
  return (
    <section className="support-plans panel">
      <div className="row">
        <h3>Назначения · {pupil.name}</h3>
        <button className="back" disabled={support.busy} onClick={support.refresh}>
          <RefreshCw size={18} /> Обновить назначения
        </button>
      </div>
      <div className="switch">
        <button aria-pressed={!history} onClick={() => show(false)}>
          Текущие
        </button>
        <button aria-pressed={history} onClick={() => show(true)}>
          Завершённые и отменённые
        </button>
      </div>
      {support.action !== 'assign' && <Feedback support={support} />}
      {support.busy && <p role="status">Обновляем назначения…</p>}
      {!rows?.length && !support.busy && !support.error && (
        <p>{history ? 'В истории пока нет записей.' : 'Пока нет активных назначений.'}</p>
      )}
      {rows?.map((p) => (
        <PlanRow key={p.id + ':' + p.version} plan={p} support={support} pupil={pupil} parent={parent} />
      ))}
    </section>
  )
}

export function Report({
  support,
  rows,
  pupil,
  role,
  unavailable,
}: {
  unavailable: boolean
  support: Support
  rows: Observation[]
  pupil: Pupil
  role: Discipline
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [start, from] = useState('')
  const [end, until] = useState('')
  const includes = (value: number) => {
    const d = isoDate(new Date(value))
    return (!start || start <= d) && (!end || d <= end)
  }
  const plans = support.state?.plans.filter((p) => p.mine && includes(p.created)) ?? []
  const events = rows.filter((r) => includes(r.created))
  return (
    <>
      <button
        className="back"
        type="button"
        disabled={unavailable || support.busy || !support.state || !!support.error}
        onClick={() => dialog.current?.showModal()}
      >
        <FileText size={18} /> Отчёт специалиста
      </button>
      <dialog ref={dialog} aria-label="Отчёт специалиста" className="support-report">
        <div className="row">
          <h2>
            {disciplines[role]} · {pupil.name}
          </h2>
          <button className="back" onClick={() => dialog.current?.close()} aria-label="Закрыть отчёт">
            <X />
          </button>
        </div>
        <div className="support-dates">
          <label>
            С даты
            <input type="date" value={start} onChange={(e) => from(e.target.value)} />
          </label>
          <label>
            По дату
            <input type="date" value={end} onChange={(e) => until(e.target.value)} />
          </label>
        </div>
        {start && end && end < start ? (
          <p role="alert">Конец периода раньше начала.</p>
        ) : (
          <>
            <p>По дате создания. Только ваши записи, без личных заметок и сравнений с другими детьми.</p>
            <h3>Наблюдения · {events.length}</h3>
            {Object.entries(levels).map(([id, title]) => (
              <div key={id} className="support-level">
                <span>{title}</span>
                <progress
                  value={events.filter((e) => e.level === id).length}
                  max={events.length || 1}
                  aria-label={title}
                />
                <strong>{events.filter((e) => e.level === id).length}</strong>
              </div>
            ))}
            {Array.from(new Set(events.map((e) => e.exercise))).map((key) => {
              const group = events.filter((e) => e.exercise === key)
              return (
                <p key={key}>
                  <strong>{exercises.get(key)?.item.name}</strong> · {group.length}
                  <br />
                  {group
                    .map((e) => format(e.created) + ' · ' + levels[e.level])
                    .reverse()
                    .join(' → ')}
                </p>
              )
            })}
            <h3>Назначения · {plans.length}</h3>
            {plans.map((p) => (
              <p key={p.id}>
                {format(p.created)} · {exercises.get(p.exercise)?.item.name} ·{' '}
                {difficulties[p.difficulty]} ·{' '}
                {['assigned', 'reported'].includes(p.state) &&
                support.reviews.get(p.exercise)?.id !== p.review
                  ? 'Приостановлено'
                  : statuses[p.state]}
                {p.assistance &&
                  p.response &&
                  p.pace &&
                  ' · ' +
                    assistance[p.assistance] +
                    ' · ' +
                    responses[p.response] +
                    ' · ' +
                    paces[p.pace]}
                {p.result ? ' · ' + p.result : ''}
              </p>
            ))}
            <button className="primary" type="button" onClick={() => window.print()}>
              Печать отчёта
            </button>
          </>
        )}
      </dialog>
    </>
  )
}

export function ActivePlans({
  session,
  pupil,
  expire,
  disabled,
  openSection,
}: Props & {
  pupil: Pupil
  disabled: boolean
  openSection: (tab: string) => void
}) {
  const { state, reviews } = useSupport({ session, pupil, expire })
  const role = session.profile.role
  const staff = role !== 'parent' && role !== 'teacher'
  const active = state?.plans.filter(
    (plan) => (plan.state === 'assigned' || plan.state === 'reported') && (!staff || plan.mine),
  )
  if (!active?.length) return null
  const isReady = (plan: Plan) => {
    const review = reviews.get(plan.exercise)
    return !!review?.approved && review.id === plan.review && exercises.has(plan.exercise)
  }
  const home = role === 'parent'
  const next =
    active.find((plan) => isReady(plan) && plan.state === (home ? 'assigned' : 'reported')) ?? active[0]
  const status = !isReady(next)
    ? 'Приостановлено'
    : next.state === 'assigned'
      ? 'Упражнение для дома'
      : home
        ? 'Ответ отправлен специалисту'
        : 'Есть ответ семьи'
  return (
    <button
      className="active-plans"
      disabled={disabled}
      onClick={() => openSection(staff ? 'Практика' : 'Упражнения')}
    >
      <ClipboardCheck size={21} aria-hidden />
      <span>
        <small>{status}</small>
        {exercises.get(next.exercise)?.item.name ?? 'Назначения'}
        {active.length > 1 && ' · ещё ' + (active.length - 1)}
      </span>
      <ArrowRight size={18} aria-hidden />
    </button>
  )
}

export default function SpecialistDesk({ session, pupil, expire }: Props) {
  const support = useSupport({ session, pupil, expire })
  if (session.profile.role === 'director')
    return (
      <section className="support-desk">
        <div className="row">
          <h2>
            <ShieldCheck size={22} /> Проверка упражнений
          </h2>
          <button className="back" onClick={support.refresh} disabled={support.busy}>
            Обновить решения
          </button>
        </div>
        <Feedback support={support} />
        {support.state ? (
          <Verify support={support} />
        ) : support.busy ? (
          <p role="status">Загружаем решения школы…</p>
        ) : null}
      </section>
    )
  if (!pupil) return null
  return (
    <section className="support-desk">
      <h2>
        <BookOpen size={22} /> Упражнения специалистов
      </h2>
      <Plans
        key={session.profile.schoolId + ':' + pupil.child}
        support={support}
        pupil={pupil}
        parent={session.profile.role === 'parent'}
      />
    </section>
  )
}
