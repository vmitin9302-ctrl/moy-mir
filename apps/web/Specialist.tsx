import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  X,
  Check,
  LockKeyhole,
  MessageCircle,
  Puzzle,
  RefreshCw,
  Sprout,
} from 'lucide-react'
import type { Pupil, SchoolSession } from '../../packages/contracts'
import {
  programs,
  browse,
  levels,
  type Discipline,
  type Observation,
} from '../../packages/contracts/specialist'
import './specialist.css'

type Props = {
  session: SchoolSession
  pupil: Pupil
  expire: () => void
  recommend: (text: string) => void
}
const icons = { expert: Puzzle, speech: MessageCircle, psychologist: Sprout, tutor: ArrowRight }

export default function Specialist(props: Props) {
  const { session, pupil } = props
  if (
    !Object.hasOwn(programs, session.profile.role) ||
    !session.profile.children.includes(pupil.child)
  )
    return null
  // Discard unfinished private notes when switching pupil or account.
  return <Workspace key={session.context + ':' + pupil.child} {...props} />
}

function Library({
  role,
  pick,
}: {
  role: Discipline
  pick: (skill: string, exercise: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, search] = useState('')
  const [skillFilter, narrow] = useState('')
  const matches = browse(role, query, skillFilter)
  const Icon = icons[role]
  return (
    <>
      <button className="back" type="button" onClick={() => dialog.current?.showModal()}>
        <BookOpen size={20} />
        Библиотека упражнений
      </button>
      <dialog className="sp-library" aria-labelledby="library-title" ref={dialog}>
        <div className="sp-library-bar">
          <div className="row">
            <h2 id="library-title">Библиотека упражнений</h2>
            <button
              type="button"
              className="back"
              aria-label="Закрыть библиотеку"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className="sp-library-search">
            <input
              type="search"
              aria-label="Поиск упражнений"
              placeholder="Название или ключевые слова"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Фильтр по навыку"
              value={skillFilter}
              onChange={(e) => narrow(e.target.value)}
            >
              <option value="">Все навыки</option>
              {programs[role].map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <small role="status">
              {matches.length ? 'Найдено упражнений · ' + matches.length : 'Упражнений не найдено'}
            </small>
            {(query || skillFilter) && (
              <button
                type="button"
                className="back"
                onClick={() => {
                  search('')
                  narrow('')
                }}
              >
                Сбросить
              </button>
            )}
          </div>
        </div>
        <div className="sp-catalog" key={query + ':' + skillFilter}>
          {matches.map(({ skill, item }) => (
            <button
              key={skill.id + ':' + item.id}
              type="button"
              aria-label={item.name}
              onClick={() => {
                pick(skill.id, item.id)
                dialog.current?.close()
              }}
            >
              <span className="sp-tag">
                <Icon size={17} />
                {skill.title}
              </span>
              <strong>{item.name}</strong>
              <span>{item.focus}</span>
              <span className="sp-tag">
                Выбрать <ArrowRight size={17} />
              </span>
            </button>
          ))}
        </div>
      </dialog>
    </>
  )
}

function Workspace({ session, pupil, expire, recommend }: Props) {
  const role = session.profile.role as Discipline
  const skills = programs[role]
  const Icon = icons[role]
  const [skillId, chooseSkill] = useState(skills[0].id)
  const skill = skills.find((item) => item.id === skillId)!
  const [exerciseId, chooseTask] = useState(skill.exercises[0].id)
  const task = skill.exercises.find((item) => item.id === exerciseId)!
  const [level, rate] = useState<Observation['level']>('together')
  const [note, write] = useState('')
  const [rows, show] = useState<Observation[]>([])
  const [busy, lock] = useState(true)
  const [saved, mark] = useState(false)
  const [error, fail] = useState('')
  const [filter, filterRecords] = useState(false)
  const history = rows.filter((item) => item.skill === skillId)
  const visible = filter ? history : rows

  async function sync(save: boolean, signal?: AbortSignal) {
    lock(true)
    mark(false)
    fail('')
    try {
      const r = await fetch('/api/specialist', {
        method: save ? 'POST' : 'GET',
        cache: 'no-store',
        signal,
        headers: { 'Content-Type': 'application/json', 'X-Context': session.context },
        body: save
          ? JSON.stringify({
              child: pupil.child,
              skill: skillId,
              exercise: exerciseId,
              level,
              note: note.trim(),
            })
          : undefined,
      })
      if (signal?.aborted) return
      if (r.status === 401 || r.status === 403) return expire()
      if (r.status === 400) return fail('Проверьте упражнение и текст наблюдения.')
      if (!r.ok) throw Error()
      const result: Observation[] = await r.json()
      if (signal?.aborted) return
      show(result.filter((item) => item.child === pupil.child))
      if (save) {
        write('')
        mark(true)
      }
    } catch {
      if (!signal?.aborted)
        fail('Не удалось получить записи. Обновите список перед повторным сохранением.')
    } finally {
      if (!signal?.aborted) lock(false)
    }
  }

  useEffect(() => {
    const abort = new AbortController()
    void sync(false, abort.signal)
    return () => abort.abort()
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (note.trim() && !busy) void sync(true)
  }

  return (
    <section className="sp-work" aria-label="Рабочие записи">
      <div className="row">
        <h2>
          <LockKeyhole size={22} />
          Рабочие записи
        </h2>
        <button className="back" disabled={busy} onClick={() => void sync(false)}>
          <RefreshCw size={17} />
          Обновить наблюдения
        </button>
      </div>
      <p>
        Наблюдения за занятиями видны только вам. Для семьи можно подготовить отдельную
        рекомендацию.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="desk">
        <div>
          <form className="panel" onSubmit={submit}>
            <strong>
              {pupil.name} · {pupil.className}
            </strong>
            <fieldset disabled={busy || !!note.trim()} className="sp-open">
              <Library
                role={role}
                pick={(topic, exercise) => {
                  chooseSkill(topic)
                  chooseTask(exercise)
                  mark(false)
                }}
              />
            </fieldset>
            <label>
              Навык
              <select
                aria-label="Навык"
                disabled={busy}
                value={skillId}
                onChange={(e) => {
                  chooseSkill(e.target.value)
                  chooseTask(skills.find((s) => s.id === e.target.value)!.exercises[0].id)
                  mark(false)
                }}
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Упражнение
              <select
                aria-label="Упражнение"
                disabled={busy}
                value={exerciseId}
                onChange={(e) => {
                  chooseTask(e.target.value)
                  mark(false)
                }}
              >
                {skill.exercises.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <div className={'sp-instruction sp-' + role}>
              <Icon size={24} />
              {task.focus}
            </div>
            <label>
              Как получилось
              <select
                aria-label="Как получилось"
                disabled={busy}
                value={level}
                onChange={(e) => {
                  rate(e.target.value as Observation['level'])
                  mark(false)
                }}
              >
                {Object.entries(levels).map(([id, text]) => (
                  <option key={id} value={id}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Личное наблюдение
              <textarea
                required
                maxLength={900}
                value={note}
                disabled={busy}
                placeholder="Что получилось и какая поддержка помогла?"
                onChange={(e) => {
                  write(e.target.value)
                  mark(false)
                }}
              />
            </label>
            <button className="primary" disabled={busy || !note.trim()}>
              Сохранить наблюдение
            </button>
            {saved && (
              <p role="status" className="success">
                <Check size={18} />
                Наблюдение сохранено
              </p>
            )}
          </form>
        </div>
        <div>
          <div className="panel sp-family">
            <strong>Для семьи · {task.name}</strong>
            <p>{task.family}</p>
            <button
              disabled={busy || !!note.trim()}
              className="back"
              onClick={() => recommend(task.family)}
            >
              Подготовить рекомендацию
              <ArrowRight size={19} />
            </button>
            <small>
              {note.trim()
                ? 'Сохраните или очистите наблюдение перед переходом.'
                : 'Перед публикацией вы сможете изменить текст в дневнике.'}
            </small>
          </div>
          <div className="panel sp-log" aria-busy={busy}>
            <strong>Динамика навыка · {skill.title}</strong>
            {history.length ? (
              <ol aria-label="Последние занятия">
                {history
                  .slice(0, 3)
                  .reverse()
                  .map((item) => (
                    <li key={item.id}>
                      <time>{new Date(item.created).toLocaleDateString('ru-RU')}</time>
                      {levels[item.level]}
                    </li>
                  ))}
              </ol>
            ) : (
              <p>{busy ? 'Загрузка…' : 'По этому навыку ещё нет наблюдений.'}</p>
            )}
            <label>
              <input
                type="checkbox"
                checked={filter}
                onChange={(e) => filterRecords(e.target.checked)}
              />
              Только выбранный навык
            </label>
            {visible.map((item) => {
              const topic = skills.find((s) => s.id === item.skill)
              const activity = topic?.exercises.find((t) => t.id === item.exercise)
              return (
                <article key={item.id}>
                  <small>
                    {new Date(item.created).toLocaleString('ru-RU', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}{' '}
                    · {levels[item.level]}
                  </small>
                  <strong>
                    {topic?.title} · {activity?.name}
                  </strong>
                  <div>{item.note}</div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
