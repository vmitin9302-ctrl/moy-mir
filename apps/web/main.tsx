import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState, useEffect } from 'react'
import {
  Presentation,
  Heart,
  Sprout,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Play,
  Clock,
  CheckCircle,
  House,
  Send,
  NotebookPen,
  ChevronRight,
} from 'lucide-react'
import '@fontsource-variable/nunito'
import './style.css'
import { School } from './School'
import {
  roles,
  children,
  type SchoolSession,
  type Entry,
  type Role,
  type Kind,
} from '../../packages/contracts'
const Lesson = lazy(() => import('../../packages/lesson-engine/Lesson'))
const title = 'Поможем Тоше собрать урожай'
const profiles = [
  { id: 'teacher', Icon: Presentation, copy: 'Провести урок и назначить задание' },
  { id: 'parent', Icon: Heart, copy: 'Посмотреть дневник и заниматься дома' },
  { id: 'expert', Icon: Sprout, copy: 'Изучить результаты и дать рекомендации' },
] as const
const labels = {
  school: 'Урок в классе',
  task: 'Домашнее задание',
  note: 'Запись в дневнике',
  result: 'Занятие дома',
  tip: 'Рекомендация',
  reply: 'Наблюдение дома',
}
const templates = {
  teacher: 'Сегодня различали фрукты и овощи, искали пары и считали до трёх.',
  expert: 'Предложите ребёнку разложить яблоки и морковь по двум мискам. Сначала покажите один пример.',
  parent: 'Дома повторили счёт с настоящими яблоками.',
}
const key = localStorage.getItem('mm-space') || crypto.randomUUID()
localStorage.setItem('mm-space', key)
function Brand() {
  return (
    <strong className="brand">
      <img width="43" src="/mark.svg" alt="" />
      Мой мир
    </strong>
  )
}
function App({ session, logout }: { session?: SchoolSession; logout?: () => Promise<void> }) {
  const profile = session?.profile
  const [role, setRole] = useState<Role | undefined>(profile?.role)
  const [attempt, setAttempt] = useState<number>()
  const [child, pick] = useState(profile?.children[0] ?? 0)
  const [entries, setEntries] = useState<Entry[]>([])
  const [screen, show] = useState<'desk' | 'detail' | 'lesson' | 'gate'>('desk')
  const [text, write] = useState('')
  const [help, setHelp] = useState('Самостоятельно')
  const [error, fail] = useState(false)
  const [practice, train] = useState(false)
  const [busy, lock] = useState(false)
  const [done, finish] = useState(false)
  const [gate, setGate] = useState('')
  const [wrong, miss] = useState(false)
  async function sync(kind?: Kind, body?: string) {
    lock(true)
    try {
      const r = await fetch(session ? '/api/journal' : '/api/demo', {
        method: kind ? 'POST' : 'GET',
        headers: {
          ...(session ? { 'X-Context': session.context } : { 'X-Demo': key }),
          'Content-Type': 'application/json',
        },
        body: kind
          ? JSON.stringify({
              role: session ? undefined : role,
              child,
              body,
              kind,
              assignment: kind === 'result' ? attempt : undefined,
            })
          : undefined,
      })
      if (session && [401, 403].includes(r.status)) {
        await logout?.()
        return false
      }
      if (!r.ok) throw Error()
      setEntries(await r.json())
      fail(false)
      return true
    } catch {
      fail(true)
      return false
    } finally {
      lock(false)
    }
  }
  useEffect(() => {
    void sync()
    if (session) {
      const timeout = setTimeout(() => void logout?.(), Math.max(0, session.until - Date.now()))
      return () => clearTimeout(timeout)
    }
  }, [])
  const teacher = role === 'teacher',
    home = role === 'parent'
  const list = entries.filter((e) => e.child === child)
  const last = list.find((e) => e.kind === 'task' || e.kind === 'result')
  const open = last?.kind === 'task'
  const msg = error && (
    <div role="alert">
      Дневник недоступен. Проверьте подключение к серверу.{' '}
      <button onClick={() => sync()}>Обновить</button>
    </div>
  )
  function leave(completed: boolean) {
    if (practice) {
      train(false)
      show('desk')
      return
    }
    finish(completed)
    show('gate')
  }
  if (screen === 'lesson') {
    const id = practice ? 'practice' : home ? 'home-' + child + '-' + attempt : 'board'
    return (
      <Suspense fallback={<p>Открываем ферму…</p>}>
        <Lesson
          key={id}
          progressKey={'mm-' + (profile ? profile.school + '-' : '') + id}
          preferencesKey={
            (profile?.school ?? 'demo') +
            '-' +
            (practice ? 'practice' : home ? 'home-' + child : 'board')
          }
          home={home || practice}
          onExit={() => leave(false)}
          onFinish={() => leave(true)}
        />
      </Suspense>
    )
  }
  if (screen === 'gate' && teacher)
    return (
      <main className="mm gate">
        <Brand />
        <h1>{done ? 'Урок завершён' : 'Урок на паузе'}</h1>
        <p>Отключите трансляцию на общую доску перед открытием дневника.</p>
        {msg}
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            if (done) {
              if (!(await sync('school', title))) return
              write(templates.teacher)
            }
            show('desk')
          }}
        >
          Открыть кабинет
        </button>
      </main>
    )
  if (screen === 'gate')
    return (
      <main className="mm gate">
        <Brand />
        <h1>{done ? 'Спасибо за помощь!' : 'До встречи!'}</h1>
        <p>Позови взрослого, чтобы вернуться в дневник.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (gate.trim() !== '42') {
              miss(true)
              return
            }
            if (done && !(await sync('result', 'Домашний урок «' + title + '» пройден.'))) return
            setGate('')
            miss(false)
            show('desk')
          }}
        >
          <label>
            Для взрослого · Сколько будет 6 × 7?
            <input value={gate} inputMode="numeric" onChange={(e) => setGate(e.target.value)} />
          </label>
          {wrong && <p>Проверьте ответ</p>}
          {msg}
          <button className="primary" disabled={busy}>
            Вернуться в дневник
          </button>
        </form>
      </main>
    )
  return (
    <main className="mm">
      <header>
        <Brand />
        <span className="badge">{profile ? 'Школа «' + profile.school + '»' : 'Деморежим'}</span>
        {role && (
          <button
            className="back"
            disabled={busy}
            onClick={() => {
              if (logout) {
                void logout()
                return
              }
              setRole(undefined)
              show('desk')
              write('')
              finish(false)
            }}
          >
            <ArrowLeft />
            {profile ? 'Выйти' : 'Сменить роль'}
          </button>
        )}
      </header>
      {msg}
      {error && !role && (
        <div>
          <p>Тренировка без записи в дневник</p>
          <button
            className="primary"
            onClick={() => {
              train(true)
              show('lesson')
            }}
          >
            Повторить без сети
          </button>
        </div>
      )}
      {!role ? (
        <>
          <section className="hero">
            <div>
              <span className="over">Школа и дом</span>
              <h1>
                Давайте учиться
                <br />
                вместе!
              </h1>
              <p>Я Лучик. Покажу, как проводить уроки и повторять их дома.</p>
            </div>
          </section>
          <h2>Выберите роль</h2>
          <section className="roles">
            {profiles.map(({ id, Icon, copy }) => (
              <button
                key={id}
                className={id}
                onClick={() => {
                  setRole(id)
                  void sync()
                }}
              >
                <span className="icon">
                  <Icon size={30} />
                </span>
                <ArrowRight className="go" />
                <strong>{roles[id]}</strong>
                <span>{copy}</span>
              </button>
            ))}
          </section>
          <footer>Данные вымышлены. Для демонстрации всех ролей используйте один браузер.</footer>
        </>
      ) : screen === 'detail' ? (
        <>
          <button className="back" onClick={() => show('desk')}>
            <ArrowLeft />К урокам
          </button>
          <section className="hero">
            <div>
              <span className="over">Весёлая ферма</span>
              <h1>{title}</h1>
            </div>
          </section>
          <h2>Цвет, счёт и сортировка</h2>
          <p>1 класс · 8 сцен · 10–15 минут</p>
          <p>
            Попросите детей помочь Тоше выбрать яблоки, разделить урожай и найти пары. Темп можно менять
            по ходу занятия.
          </p>
          <button className="primary" onClick={() => show('lesson')}>
            <Play />
            Начать урок
          </button>
          <p>На общей доске виден только урок. Перед возвратом в кабинет отключите трансляцию.</p>
        </>
      ) : (
        <>
          <div className="top">
            <h1>{teacher ? 'Кабинет учителя' : home ? 'Семейный дневник' : 'Кабинет дефектолога'}</h1>
            <div className="switch">
              {children.map(
                (name, i) =>
                  (!profile || profile.children.includes(i)) && (
                    <button
                      key={name}
                      disabled={busy}
                      aria-pressed={i === child}
                      onClick={() => {
                        pick(i)
                        write('')
                        finish(false)
                        setHelp('Самостоятельно')
                      }}
                    >
                      {name}
                    </button>
                  ),
              )}
            </div>
          </div>
          {done && (
            <p className="success" role="status">
              <CheckCircle />{' '}
              {home
                ? 'Домашнее занятие сохранено'
                : 'Урок завершён. Можно назначить задание и заполнить дневник.'}
            </p>
          )}
          <section className="desk">
            <div>
              {(teacher || (home && open)) && (
                <>
                  <h2>{teacher ? 'Библиотека уроков' : 'Занятие дома'}</h2>
                  <button
                    className="tile"
                    onClick={() => {
                      setAttempt(last?.id)
                      show(teacher ? 'detail' : 'lesson')
                    }}
                  >
                    <div className="cover" />
                    <div>
                      <span className="over">Весёлая ферма</span>
                      <strong>{title}</strong>
                      <span>
                        <Clock size={17} />
                        {teacher ? '10–15' : '5–7'} минут
                      </span>
                      <b>
                        {teacher ? 'Открыть урок' : 'Начать дома'} <ChevronRight />
                      </b>
                    </div>
                  </button>
                </>
              )}
              {teacher && (
                <button
                  disabled={busy || open || error}
                  className="primary assign"
                  onClick={() => sync('task', title + ' · 5–7 минут')}
                >
                  <House />
                  {open ? 'Задание назначено' : 'Назначить на дом'}
                </button>
              )}
              {home && !open && (
                <p className="success">{last ? 'Все задания выполнены' : 'Пока нет домашних заданий'}</p>
              )}
              <h2>
                <NotebookPen /> {teacher ? 'Новая запись' : home ? 'Наблюдение дома' : 'Рекомендация'}
              </h2>
              <form
                className="panel"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (
                    await sync(
                      teacher ? 'note' : home ? 'reply' : 'tip',
                      text.trim() + (teacher ? ' · ' + help : ''),
                    )
                  )
                    write('')
                }}
              >
                {teacher && (
                  <label>
                    Уровень помощи
                    <select value={help} onChange={(e) => setHelp(e.target.value)}>
                      {['Самостоятельно', 'С подсказкой', 'Вместе со взрослым'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                )}
                <textarea
                  aria-label="Текст записи"
                  maxLength={900}
                  placeholder="Что получилось? Что стоит повторить?"
                  value={text}
                  onChange={(e) => write(e.target.value)}
                />
                <div className="row">
                  <button type="button" className="back" onClick={() => write(templates[role])}>
                    Вставить шаблон
                  </button>
                  <button disabled={!text.trim() || busy} className="primary">
                    <Send size={18} />
                    Сохранить
                  </button>
                </div>
              </form>
            </div>
            <div>
              <h2>
                <BookOpen /> Дневник · {children[child]}
                {profile && (
                  <button className="back" disabled={busy} onClick={() => sync()}>
                    Обновить
                  </button>
                )}
              </h2>
              <div className="panel feed" aria-live="polite">
                {!list.length && <p>Здесь появятся записи и результаты занятий.</p>}
                {list.map((e) => (
                  <article key={e.id}>
                    <small>
                      {roles[e.role]} ·{' '}
                      {new Date(e.created).toLocaleString('ru-RU', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </small>
                    <strong>
                      {labels[e.kind]}
                      {e.kind === 'result' ? ' · выполнено' : ''}
                    </strong>
                    <div>{e.body}</div>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <footer>Тестовые профили · Не вводите сведения о реальных детях.</footer>
        </>
      )}
    </main>
  )
}
const schoolMode = location.pathname === '/school'
if (!schoolMode && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Офлайн-режим недоступен'))
createRoot(document.getElementById('root')!).render(
  schoolMode ? (
    <School>{(session, logout) => <App session={session} logout={logout} />}</School>
  ) : (
    <App />
  ),
)
