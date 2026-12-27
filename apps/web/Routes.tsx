import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Circle, FileText, ListChecks, Pencil, Plus, Send, Sprout } from 'lucide-react'
import RouteReport from './RouteReport'
import { roles, type SchoolSession, type Pupil } from '../../packages/contracts'
import type { RouteGoal, RouteAction } from '../../packages/contracts/routes'
import { applicableReview } from '../../packages/report/progress'
import './routes.css'

type Props = { session: SchoolSession; pupil: Pupil; expire: () => void }

function localDate(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
const formatted = (date: string) => date.split('-').reverse().join('.')
const progress = (goal: RouteGoal) => applicableReview(goal)?.completed ?? 0

export default function Routes(props: Props) {
  return (
    <PupilRoute
      key={JSON.stringify([props.session.context, props.session.profile.schoolId, props.pupil.child])}
      {...props}
    />
  )
}

function PupilRoute({ session, pupil, expire }: Props) {
  const [goals, setGoals] = useState<RouteGoal[]>([])
  const [chosen, select] = useState<number>()
  const [editor, edit] = useState<'new' | 'revise'>()
  const pending = useRef<AbortController | null>(null)
  const retry = useRef<{ payload: string; id: string } | null>(null)
  const [conflict, stale] = useState(false)
  const [savedDraft, retain] = useState<{ goal: number; body: string; recommendation?: string }>()
  const [loading, load] = useState(true)
  const [saving, save] = useState(false)
  const [problem, warn] = useState('')
  const [notice, notify] = useState('')
  const [ready, mark] = useState(false)
  const [report, showReport] = useState(false)
  const parent = session.profile.role === 'parent'
  const goal = goals.find((g) => g.id === chosen) ?? goals[0]
  const draft = savedDraft?.goal === goal?.id ? savedDraft : undefined
  const editing = editor === 'revise' && goal?.mine ? goal : undefined
  const count = goal ? progress(goal) : 0
  const child = pupil.child

  async function sync(action?: RouteAction) {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    warn('')
    notify('')
    save(true)
    if (!action) load(true)
    try {
      if (action && action.kind !== 'revise') {
        const payload = JSON.stringify(action)
        if (retry.current?.payload !== payload) retry.current = { payload, id: crypto.randomUUID() }
        action = { ...action, requestId: retry.current.id }
      }
      const res = await fetch('/api/routes', {
        method: action ? 'POST' : 'GET',
        headers: {
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        body: action ? JSON.stringify(action) : undefined,
        signal,
      })
      if (signal.aborted) return
      if (res.status === 401 || res.status === 403) {
        expire()
        return
      }
      if (res.status === 400) {
        warn('Проверьте даты и текст. Нужно от 1 до 20 шагов, не более 240 символов в каждом.')
        return
      }
      if (res.status === 409) {
        if (action?.kind === 'review' || action?.kind === 'observation') {
          retain({
            goal: action.goal,
            body: action.body,
            recommendation: action.kind === 'review' ? action.recommendation : undefined,
          })
        }
        stale(true)
        warn('Цель изменилась. Проверьте новую версию перед сохранением.')
        return
      }
      if (!res.ok) throw Error()
      const data: RouteGoal[] = await res.json()
      if (signal.aborted) return
      const own = data.filter((g) => g.child === child)
      retry.current = null
      stale(false)
      edit(undefined)
      setGoals(own)
      mark(true)
      if (goal) select(goal.id)
      if (action) {
        retain(undefined)
        if (action.kind === 'goal') {
          select(own[0]?.id)
        } else if (action.kind === 'revise') {
          select(action.goal)
        }
        notify(
          action.kind === 'goal'
            ? 'Цель добавлена.'
            : action.kind === 'revise'
              ? 'Цель изменена. Прежние оценки и наблюдения сохранены.'
              : parent
                ? 'Наблюдение добавлено.'
                : 'Оценка сохранена.',
        )
        return true
      }
    } catch {
      if (!signal.aborted) warn('Маршрут недоступен. Проверьте соединение и попробуйте ещё раз.')
    } finally {
      if (pending.current === controller) pending.current = null
      if (!signal.aborted) {
        load(false)
        save(false)
      }
    }
  }
  useEffect(() => {
    void sync()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [])
  function resetMessages() {
    stale(false)
    retain(undefined)
    retry.current = null
    notify('')
    warn('')
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const steps = value('steps')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (
      !value('title') ||
      !steps.length ||
      steps.length > 20 ||
      steps.some((step) => step.length > 240)
    ) {
      warn('Укажите цель и от 1 до 20 шагов, до 240 символов в каждом.')
      return
    }
    if (value('end') < value('start')) {
      warn('Завершение должно быть не раньше начала.')
      return
    }
    const changes = {
      child,
      title: value('title'),
      steps,
      start: value('start'),
      end: value('end'),
    }
    if (
      editing &&
      editing.title === changes.title &&
      editing.start === changes.start &&
      editing.end === changes.end &&
      editing.steps.join('\n') === changes.steps.join('\n')
    ) {
      warn('Внесите изменения в цель, шаги или даты.')
      return
    }
    await sync(
      editing
        ? { ...changes, kind: 'revise', goal: editing.id, version: editing.version ?? 1 }
        : { ...changes, kind: 'goal' },
    )
  }
  async function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (conflict || saving) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const body = String(fields.get('body') ?? '').trim()
    const recommendation = String(fields.get('recommendation') ?? '').trim()
    if (!body || (!parent && !recommendation)) {
      warn('Заполните текстовые поля.')
      return
    }
    const target = { child, goal: goal.id, body, version: goal.version ?? 1 }
    if (
      await sync(
        parent
          ? { ...target, kind: 'observation' }
          : {
              ...target,
              kind: 'review',
              completed: Number(fields.get('completed')),
              recommendation,
            },
      )
    ) {
      form.reset()
    }
  }
  if (!ready)
    return (
      <div className="panel" role="status">
        {loading ? 'Открываем маршрут…' : problem}
        {!loading && (
          <button className="back" onClick={() => void sync()}>
            Повторить
          </button>
        )}
      </div>
    )
  const creating = !parent && (editor !== undefined || !goal)
  const message = problem && (
    <div role="alert">
      {problem}
      {conflict && (
        <button className="back" type="button" disabled={saving} onClick={() => void sync()}>
          Загрузить актуальную цель
        </button>
      )}
    </div>
  )
  return (
    <section className="routes">
      {report && (
        <RouteReport
          school={session.profile.school}
          pupil={pupil}
          goals={goals}
          close={() => showReport(false)}
        />
      )}
      <div hidden={report}>
        <div className="row route-header">
          <h2>
            <Sprout />
            Маршрут · {pupil.name}
          </h2>
          <div className="row">
            <button className="back" disabled={saving} onClick={() => showReport(true)}>
              <FileText />
              Отчёт
            </button>
            {!parent && goal && !creating && (
              <button
                className="primary"
                onClick={() => {
                  edit('new')
                  resetMessages()
                }}
                disabled={saving}
              >
                <Plus />
                Новая цель
              </button>
            )}
          </div>
        </div>
        {notice && (
          <p className="success" role="status">
            <Check />
            {notice}
          </p>
        )}
        <div className={goals.length ? 'route-columns' : 'route-empty'}>
          {!!goals.length && (
            <nav aria-label="Цели ученика">
              {goals.map((g) => (
                <button
                  key={g.id}
                  aria-pressed={!creating && goal.id === g.id}
                  disabled={saving}
                  onClick={() => {
                    select(g.id)
                    edit(undefined)
                    resetMessages()
                  }}
                >
                  <strong>{g.title}</strong>
                  <span>
                    {progress(g)} из {g.steps.length} · до {formatted(g.end)}
                  </span>
                </button>
              ))}
            </nav>
          )}
          {creating ? (
            <form className="panel" key={editing?.id ?? 'new'} onSubmit={create}>
              <h2>{editing ? 'Изменить цель' : 'Новая цель'}</h2>
              <label>
                Цель
                <input
                  name="title"
                  disabled={saving}
                  defaultValue={editing?.title}
                  maxLength={200}
                  placeholder="Например, различать фрукты и овощи"
                  required
                />
              </label>
              <label>
                Шаги
                <textarea
                  name="steps"
                  disabled={saving}
                  defaultValue={editing?.steps.join('\n')}
                  rows={4}
                  maxLength={4820}
                  placeholder="По одному шагу на строке"
                  required
                  aria-describedby="step-help"
                />
              </label>
              <small id="step-help">До 20 шагов. Каждый с новой строки, до 240 символов.</small>
              <div className="route-dates">
                <label>
                  Начало
                  <input
                    type="date"
                    name="start"
                    required
                    disabled={saving}
                    defaultValue={editing?.start ?? localDate(0)}
                  />
                </label>
                <label>
                  Завершение
                  <input
                    type="date"
                    name="end"
                    required
                    disabled={saving}
                    defaultValue={editing?.end ?? localDate(28)}
                  />
                </label>
              </div>
              <p>Цель и записи увидят семья и сотрудники, работающие с ребёнком.</p>
              {editing && (
                <p>
                  Если поменять шаги, их нужно будет оценить заново. Оценки и наблюдения останутся в
                  истории.
                </p>
              )}
              {message}
              <div className="row">
                {goal && (
                  <button
                    type="button"
                    disabled={saving}
                    className="back"
                    onClick={() => {
                      edit(undefined)
                      resetMessages()
                    }}
                  >
                    Отмена
                  </button>
                )}
                <button className="primary" disabled={saving || conflict}>
                  {editing ? <Check /> : <Plus />}
                  {editing ? 'Сохранить цель' : 'Добавить цель'}
                </button>
              </div>
            </form>
          ) : !goal ? (
            <p className="panel">
              Когда педагог или специалист добавит первую цель, здесь появятся шаги и рекомендации.
            </p>
          ) : (
            <div key={goal.id} className="route-current">
              <div className="panel">
                <small>
                  {roles[goal.role]} · {formatted(goal.start)} — {formatted(goal.end)}
                </small>
                <h2>{goal.title}</h2>
                {goal.mine && !parent && (
                  <button
                    className="back"
                    disabled={saving}
                    onClick={() => {
                      edit('revise')
                      resetMessages()
                    }}
                  >
                    <Pencil size={18} />
                    Изменить цель
                  </button>
                )}
                <div className="route-count">
                  <ListChecks />
                  {goal.versions?.length && !applicableReview(goal)
                    ? 'Новые шаги ещё не оценены'
                    : 'Освоено ' + count + ' из ' + goal.steps.length}
                </div>
                <ol>
                  {goal.steps.map((step, i) => (
                    <li key={i}>
                      {i < count ? <Check aria-label="Освоено" /> : <Circle aria-label="В работе" />}
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                {!!goal.versions?.length && (
                  <details className="route-versions">
                    <summary>Прежние версии цели ({goal.versions.length})</summary>
                    {goal.versions.map((version) => (
                      <article key={version.version}>
                        <small>
                          Версия {version.version} · {formatted(version.start)} —{' '}
                          {formatted(version.end)}
                        </small>
                        <strong>{version.title}</strong>
                        <ol>
                          {version.steps.map((step, i) => (
                            <li key={i}>
                              {i + 1}. {step}
                            </li>
                          ))}
                        </ol>
                      </article>
                    ))}
                  </details>
                )}
              </div>
              <form className="panel" onSubmit={record} key={goal.version + '-' + goal.updates.length}>
                <h2>{parent ? 'Поделиться наблюдением' : 'Оценить прогресс'}</h2>
                {!parent && (
                  <label>
                    Освоено шагов
                    <select name="completed" defaultValue={count} disabled={saving || conflict}>
                      {Array.from({ length: goal.steps.length + 1 }, (_, i) => (
                        <option key={i} value={i}>
                          {i} из {goal.steps.length}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  {parent ? 'Наблюдение дома' : 'Результат'}
                  <textarea
                    name="body"
                    defaultValue={draft?.body}
                    disabled={saving || conflict}
                    required
                    maxLength={1000}
                    placeholder="Что получилось? Где понадобилась помощь?"
                  />
                </label>
                {!parent && (
                  <label>
                    Рекомендация
                    <textarea
                      name="recommendation"
                      defaultValue={draft?.recommendation}
                      disabled={saving || conflict}
                      maxLength={1000}
                      required
                      placeholder="Что попробовать дальше?"
                    />
                  </label>
                )}
                {message}
                {!conflict && draft && (
                  <label className="route-recheck">
                    <input type="checkbox" required disabled={saving} />
                    Черновик подходит к обновлённой цели
                  </label>
                )}
                <button className="primary" disabled={saving || conflict}>
                  <Send />
                  {parent ? 'Добавить наблюдение' : 'Сохранить оценку'}
                </button>
              </form>
              {!!goal.updates.length && (
                <div className="panel">
                  <h2>История работы</h2>
                  {goal.updates.map((u) => (
                    <article key={u.id}>
                      <small>
                        {roles[u.role]} ·{' '}
                        {!!goal.versions?.length && 'Версия ' + (u.version ?? 1) + ' · '}
                        {new Date(u.created).toLocaleString('ru-RU', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </small>
                      <strong>
                        {u.kind === 'review'
                          ? 'Освоено ' + u.completed + ' из ' + (u.total ?? goal.steps.length)
                          : 'Наблюдение дома'}
                      </strong>
                      <div>{u.body}</div>
                      {u.recommendation && (
                        <p>
                          <b>Рекомендация</b> · {u.recommendation}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
