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
import { School, type SchoolActions } from './School'
import { Diary, categoryOptions } from './Diary'
import {
  roles,
  children,
  type SchoolSession,
  type Entry,
  type Role,
  type Kind,
  type DiaryOptions,
} from '../../packages/contracts'
import { Family } from './Family'
import { AttachmentPicker, readAttachments } from './Attachments'
const Classbook = lazy(() => import('./Classbook'))
const Analytics = lazy(() => import('./Analytics'))
const Schedule = lazy(() => import('./Schedule'))
const Routes = lazy(() => import('./Routes'))
const Specialist = lazy(() => import('./Specialist'))
const Admin = lazy(() => import('./Admin'))
const Lesson = lazy(() => import('../../packages/lesson-engine/Lesson'))
import { library } from '../../content/lessons/library'
import { Rocket, Trees, Apple, CaseUpper, Dices, Bell, X, Smile, Backpack } from 'lucide-react'
import './library.css'
const MoreLessons = lazy(() => import('../../packages/lesson-engine/MoreLessons'))
const Messages = lazy(() => import('./Messages'))
const symbol = (id: string) =>
  id === 'emotions'
    ? Smile
    : id === 'routine'
      ? Backpack
      : id === 'letters'
        ? CaseUpper
        : id === 'counting'
          ? Dices
          : id === 'shapes'
            ? Rocket
            : id === 'habitats'
              ? Trees
              : Apple
const profiles = [
  { id: 'teacher', Icon: Presentation, copy: 'Провести урок и назначить задание' },
  { id: 'parent', Icon: Heart, copy: 'Посмотреть дневник и заниматься дома' },
  { id: 'expert', Icon: Sprout, copy: 'Изучить результаты и дать рекомендации' },
] as const
const templates = {
  teacher: 'Сегодня различали фрукты и овощи, искали пары и считали до трёх.',
  tutor: 'Предложите выбрать, какое дело выполнить самостоятельно, а какое вместе.',
  speech: 'Назовите знакомый предмет и дайте ребёнку время ответить словом или жестом.',
  psychologist: 'Обсудите вместе, что сегодня порадовало ребёнка.',
  expert: 'Предложите ребёнку разложить яблоки и морковь по двум мискам. Сначала покажите один пример.',
  parent: 'Дома повторили счёт с настоящими яблоками.',
}
const schoolMode = location.pathname === '/school'
const key = schoolMode ? '' : localStorage.getItem('mm-space') || crypto.randomUUID()
if (!schoolMode) localStorage.setItem('mm-space', key)
function Brand() {
  return (
    <strong className="brand">
      <img width="43" src="/mark.svg" alt="" />
      Мой мир
    </strong>
  )
}
function SchoolDesk(actions: SchoolActions) {
  const [school, change] = useState(actions.session.profile.schoolId)
  const profile = actions.session.family?.find((p) => p.schoolId === school) ?? actions.session.profile
  return <App key={profile.schoolId} {...actions} currentSchool={profile.schoolId} change={change} />
}
function App({
  session,
  logout,
  account,
  expire,
  refresh,
  currentSchool,
  change,
}: Partial<SchoolActions> & { currentSchool?: number; change?: (school: number) => void }) {
  const profile = session?.family?.find((p) => p.schoolId === currentSchool) ?? session?.profile
  const [tab, setTab] = useState('Дневник')
  const pupils = profile
    ? profile.pupils
    : children.map((name, child) => ({ name, child, className: '' }))
  const [role, setRole] = useState<Role | undefined>(profile?.role)
  const [choice, choose] = useState('harvest')
  const [announce, showAlert] = useState(false)
  const [unread, countUnread] = useState(0)
  const [attempt, setAttempt] = useState<number>()
  const [child, pick] = useState(pupils[0]?.child ?? 0)
  const selected = pupils.find((p) => p.child === child)
  const [entries, setEntries] = useState<Entry[]>([])
  const [screen, show] = useState<'desk' | 'detail' | 'lesson' | 'gate'>('desk')
  const [text, write] = useState('')
  const [help, setHelp] = useState('Самостоятельно')
  const [error, fail] = useState(false)
  const [fileError, fileWarning] = useState(false)
  const [practice, train] = useState(false)
  const [busy, lock] = useState(false)
  const [done, finish] = useState(false)
  const [gate, setGate] = useState('')
  const [wrong, miss] = useState(false)
  useEffect(() => {
    if (!session?.context || !profile || screen !== 'desk' || tab === 'Сообщения') return
    let previous: number | undefined
    let pending = false
    showAlert(false)
    const controller = new AbortController()
    const headers = { 'X-Context': session.context, 'X-School': String(profile.schoolId) }
    async function refreshUnread() {
      if (document.hidden || pending) return
      pending = true
      try {
        const response = await fetch('/api/unread', {
          headers,
          signal: controller.signal,
          cache: 'no-store',
        })
        if (response.ok) {
          const inbox = await response.json()
          if (!controller.signal.aborted) {
            if (previous !== undefined && inbox.unread > previous) showAlert(true)
            if (!inbox.unread) showAlert(false)
            previous = inbox.unread
            countUnread(inbox.unread)
          }
        }
      } catch {
        /* Keep last count during a temporary interruption. */
      } finally {
        pending = false
      }
    }
    void refreshUnread()
    document.addEventListener('visibilitychange', refreshUnread)
    window.addEventListener('focus', refreshUnread)
    const timer = window.setInterval(refreshUnread, 20000)
    return () => {
      document.removeEventListener('visibilitychange', refreshUnread)
      window.removeEventListener('focus', refreshUnread)
      controller.abort()
      window.clearInterval(timer)
    }
  }, [session?.context, profile?.schoolId, screen, tab])
  async function sync(kind?: Kind, body?: string, current = session, options?: DiaryOptions) {
    lock(true)
    try {
      const r = await fetch(session ? '/api/journal' : '/api/demo', {
        method: kind ? 'POST' : 'GET',
        headers: {
          ...(session
            ? { 'X-Context': current!.context, 'X-School': String(profile!.schoolId) }
            : { 'X-Demo': key }),
          'Content-Type': 'application/json',
        },
        body: kind
          ? JSON.stringify({
              role: session ? undefined : role,
              child,
              body,
              kind,
              ...options,
              lesson: ['task', 'school', 'result'].includes(kind) ? lesson.id : undefined,
              assignment: kind === 'result' ? attempt : undefined,
            })
          : undefined,
      })
      if (session && [401, 403].includes(r.status)) {
        expire?.()
        return false
      }
      fileWarning(false)
      if ((r.status === 400 || r.status === 413) && options?.attachments?.length) {
        fileWarning(true)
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
  }, [])
  const teacher = role === 'teacher',
    home = role === 'parent'
  const list = entries.filter((e) => e.child === child)
  const last = list.find((e) => e.kind === 'task' || e.kind === 'result')
  const open = last?.kind === 'task'
  const lesson =
    library.find(
      (l) => l.id === (home && open && screen === 'desk' ? (last.lesson ?? 'harvest') : choice),
    ) ?? library[0]
  const title = lesson.title
  const Cover = symbol(lesson.id)
  const sample =
    lesson.id === 'harvest'
      ? templates.teacher
      : lesson.id === 'shapes'
        ? 'Сегодня узнавали фигуры и продолжали узор на панели ракеты.'
        : lesson.id === 'letters'
          ? 'Сегодня находили первый звук в словах и подбирали букву.'
          : lesson.id === 'counting'
            ? 'Сегодня считали игрушки до пяти и выбирали цифру.'
            : lesson.id === 'emotions'
              ? 'Сегодня распознавали эмоции и учились просить о помощи.'
              : lesson.id === 'routine'
                ? 'Сегодня учились собираться на прогулку по порядку.'
                : 'Сегодня искали дома для рыбки, птенца и белочки.'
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
  async function startLesson() {
    if (session) {
      lock(true)
      try {
        const r = await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Context': session.context },
          body: '{}',
        })
        if (!r.ok) {
          if ([401, 403].includes(r.status)) expire?.()
          else fail(true)
          return
        }
        refresh?.({ ...session, context: '' })
        setEntries([])
        fail(false)
      } catch {
        fail(true)
        return
      } finally {
        lock(false)
      }
    }
    show('lesson')
  }
  if (screen === 'lesson') {
    const Player = lesson.id === 'harvest' ? Lesson : MoreLessons
    const id = practice ? 'practice' : home ? 'home-' + child + '-' + attempt : 'board'
    return (
      <Suspense fallback={<p>Открываем урок…</p>}>
        <Player
          id={lesson.id}
          key={id}
          progressKey={'mm-' + (profile ? profile.schoolId + '-' : '') + id}
          preferencesKey={
            (profile?.schoolId ?? 'demo') +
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
  if (screen === 'gate' && session)
    return (
      <main className="mm gate">
        <Brand />
        <h1>{done ? 'Занятие завершено' : 'Перерыв'}</h1>
        <p>
          {teacher
            ? 'Отключите трансляцию на доску перед входом.'
            : 'Позови взрослого, чтобы вернуться в дневник.'}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const fields = new FormData(e.currentTarget)
            const password = String(fields.get('password'))
            e.currentTarget.reset()
            lock(true)
            miss(false)
            fail(false)
            try {
              const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  login: session.login,
                  password,
                  otp: session.mfa ? String(fields.get('otp')) : undefined,
                }),
              })
              if (response.status !== 200) {
                if (response.status === 401 || response.status === 429) miss(true)
                else fail(true)
                return
              }
              const next: SchoolSession = await response.json()
              refresh?.(next)
              if (
                !(await sync(
                  done ? (teacher ? 'school' : 'result') : undefined,
                  teacher ? title : 'Домашний урок «' + title + '» пройден.',
                  next,
                ))
              )
                return
              if (done && teacher) write(sample)
              show('desk')
            } catch {
              fail(true)
            } finally {
              lock(false)
            }
          }}
        >
          <label>
            Пароль взрослого
            <input name="password" type="password" required autoComplete="off" />
          </label>
          {session.mfa && (
            <label>
              Код из приложения
              <input
                name="otp"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                required
              />
            </label>
          )}
          {wrong && (
            <p role="alert">
              Проверьте пароль{session.mfa ? ' и новый код' : ''}. После нескольких ошибок подождите
              минуту.
            </p>
          )}
          {error && <p role="alert">Не удалось обновить дневник. Попробуйте снова.</p>}
          <button disabled={busy} className="primary">
            {teacher ? 'Открыть кабинет' : 'Вернуться в дневник'}
          </button>
        </form>
        <button
          disabled={busy}
          className="back"
          onClick={() => (session.context ? void logout?.() : expire?.())}
        >
          Выйти без сохранения
        </button>
      </main>
    )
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
              write(sample)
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
        <span className="badge">{profile ? profile.school : 'Деморежим'}</span>
        {account && (
          <button className="back school-account" disabled={busy} onClick={account}>
            Аккаунт
          </button>
        )}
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
          <section className={'hero lesson-' + lesson.id}>
            {lesson.id !== 'harvest' && <Cover aria-hidden className="lesson-art" />}
            <div>
              <span className="over">{lesson.world}</span>
              <h1>{title}</h1>
            </div>
          </section>
          <h2>{lesson.topic}</h2>
          <p>1 класс · {lesson.id === 'harvest' ? '8 сцен · 10–15 минут' : '5–7 минут'}</p>
          <p>{lesson.description} Темп можно менять по ходу занятия.</p>
          <button className="primary" disabled={busy} onClick={startLesson}>
            <Play />
            Начать урок
          </button>
          <p>На общей доске виден только урок. Перед возвратом в кабинет отключите трансляцию.</p>
        </>
      ) : (
        <>
          {fileError && (
            <p role="alert">
              Запись не сохранена. Проверьте файлы. Нужен непустой текст UTF-8 или изображение до 8
              мегапикселей. Каждый файл должен занимать до 512 КБ после обработки.
            </p>
          )}
          <div className="top">
            <h1>
              {teacher
                ? 'Кабинет учителя'
                : home
                  ? 'Семейный дневник'
                  : role === 'tutor'
                    ? 'Кабинет тьютора'
                    : role === 'speech'
                      ? 'Кабинет логопеда'
                      : role === 'psychologist'
                        ? 'Кабинет психолога'
                        : 'Кабинет дефектолога'}
            </h1>
            <div className="switch">
              {pupils.map(({ name, className, child: i }) => (
                <button
                  key={i}
                  aria-label={name}
                  disabled={busy}
                  aria-pressed={i === child}
                  onClick={() => {
                    fileWarning(false)
                    pick(i)
                    write('')
                    finish(false)
                    setHelp('Самостоятельно')
                  }}
                >
                  {name}
                  {className && <small>{className}</small>}
                </button>
              ))}
            </div>
          </div>
          {home && session && profile && change && expire && refresh && (
            <Family
              session={session}
              current={profile.schoolId}
              busy={busy}
              change={change}
              expire={expire}
              refresh={refresh}
            />
          )}
          {selected && session && (
            <nav className="switch sections" aria-label="Разделы ученика">
              {[
                'Дневник',
                'Расписание',
                'Журнал',
                'Аналитика',
                'Сообщения',
                'Индивидуальный маршрут',
                ...(!teacher && !home ? ['Практика'] : []),
              ].map((name) => (
                <button
                  key={name}
                  disabled={busy}
                  aria-pressed={tab === name}
                  onClick={() => {
                    if (tab !== name) {
                      if (text && !confirm('Перейти в другой раздел и удалить черновик записи?')) return
                      write('')
                      setTab(name)
                    }
                  }}
                >
                  {name}
                  {name === 'Сообщения' && unread > 0 && (
                    <span className="unread-pill" aria-label={'Непрочитано ' + unread}>
                      {unread}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          )}
          {selected && session && announce && unread > 0 && tab !== 'Сообщения' && (
            <div className="notice-banner" role="status">
              <Bell aria-hidden /> <span>Есть обновления · Непрочитано {unread}</span>
              <button
                disabled={busy}
                onClick={() => {
                  if (text && !confirm('Открыть сообщения и удалить черновик записи?')) return
                  write('')
                  setTab('Сообщения')
                }}
              >
                Открыть сообщения
              </button>
              <button aria-label="Скрыть уведомление" onClick={() => showAlert(false)}>
                <X />
              </button>
            </div>
          )}
          {selected && session && profile && expire && tab !== 'Дневник' && (
            <Suspense fallback={<p>Открываем раздел…</p>}>
              {tab === 'Сообщения' ? (
                <Messages
                  key={child}
                  session={{ ...session, profile }}
                  pupil={selected}
                  expire={expire}
                  onUnread={countUnread}
                />
              ) : tab === 'Журнал' ? (
                <Classbook
                  key={child}
                  session={{ ...session, profile }}
                  pupil={selected}
                  expire={expire}
                />
              ) : tab === 'Аналитика' ? (
                <Analytics
                  key={child}
                  session={{ ...session, profile }}
                  pupil={selected}
                  expire={expire}
                />
              ) : tab === 'Расписание' ? (
                <Schedule
                  key={child}
                  session={{ ...session, profile }}
                  pupil={selected}
                  expire={expire}
                />
              ) : tab === 'Практика' ? (
                <Specialist
                  key={child}
                  session={{ ...session, profile }}
                  pupil={selected}
                  expire={expire}
                  recommend={(value) => {
                    write(value)
                    setTab('Дневник')
                  }}
                />
              ) : (
                <Routes key={child} session={{ ...session, profile }} pupil={selected} expire={expire} />
              )}
            </Suspense>
          )}
          {!selected && <p>Нет доступных учеников. Обратитесь к директору школы.</p>}
          {selected && done && (
            <p className="success" role="status">
              <CheckCircle />{' '}
              {home
                ? 'Домашнее занятие сохранено'
                : 'Урок завершён. Можно назначить задание и заполнить дневник.'}
            </p>
          )}
          {selected && tab === 'Дневник' && (
            <section className="desk">
              <div>
                {(teacher || (home && open)) && (
                  <>
                    <h2>{teacher ? 'Библиотека уроков' : 'Занятие дома'}</h2>
                    {teacher && (
                      <div className="lesson-options" role="group" aria-label="Выбор урока">
                        {library.map((item) => {
                          const Icon = symbol(item.id)
                          return (
                            <button
                              type="button"
                              key={item.id}
                              aria-pressed={item.id === lesson.id}
                              disabled={busy}
                              onClick={() => {
                                choose(item.id)
                                finish(false)
                              }}
                            >
                              <Icon aria-hidden size={23} />
                              {item.id === 'harvest'
                                ? 'Урожай'
                                : item.id === 'shapes'
                                  ? 'Фигуры'
                                  : item.id === 'letters'
                                    ? 'Буквы'
                                    : item.id === 'counting'
                                      ? 'Счёт'
                                      : item.id === 'emotions'
                                        ? 'Эмоции'
                                        : item.id === 'routine'
                                          ? 'Прогулка'
                                          : 'Животные'}
                            </button>
                          )
                        })}
                      </div>
                    )}
                    <button
                      className="tile"
                      disabled={busy}
                      onClick={() => {
                        choose(lesson.id)
                        setAttempt(last?.id)
                        if (teacher) show('detail')
                        else void startLesson()
                      }}
                    >
                      <div className={'cover lesson-' + lesson.id}>
                        {lesson.id !== 'harvest' && <Cover size={70} aria-hidden />}
                      </div>
                      <div>
                        <span className="over">{lesson.world}</span>
                        <strong>{title}</strong>
                        <span>
                          <Clock size={17} />
                          {teacher && lesson.id === 'harvest' ? '10–15' : '5–7'} минут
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
                  <p className="success">
                    {last ? 'Все задания выполнены' : 'Пока нет домашних заданий'}
                  </p>
                )}
                <h2>
                  <NotebookPen /> {teacher ? 'Новая запись' : home ? 'Наблюдение дома' : 'Рекомендация'}
                </h2>
                <form
                  key={child}
                  className="panel"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    const fields = new FormData(form)
                    lock(true)
                    const attachments = profile ? await readAttachments(form) : []
                    if (!attachments) {
                      lock(false)
                      return
                    }
                    if (
                      await sync(
                        teacher ? 'note' : home ? 'reply' : 'tip',
                        text.trim() + (teacher ? ' · ' + help : ''),
                        session,
                        profile
                          ? {
                              attachments,
                              category: fields.get('category') as DiaryOptions['category'],
                              visibility: fields.get('visibility') === 'staff' ? 'staff' : 'family',
                            }
                          : undefined,
                      )
                    ) {
                      form.reset()
                      write('')
                    }
                  }}
                >
                  {profile && (
                    <>
                      <label>
                        Категория
                        <select
                          name="category"
                          defaultValue={teacher ? 'study' : home ? 'home' : 'advice'}
                        >
                          {categoryOptions}
                        </select>
                      </label>
                      {!home && (
                        <label>
                          Видимость
                          <select name="visibility">
                            <option value="family">Семья и сотрудники</option>
                            <option value="staff">Только сотрудники</option>
                          </select>
                        </label>
                      )}
                    </>
                  )}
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
                  {profile && <AttachmentPicker disabled={busy} />}
                  <textarea
                    aria-label="Текст записи"
                    maxLength={900}
                    placeholder="Что получилось? Что стоит повторить?"
                    value={text}
                    onChange={(e) => write(e.target.value)}
                  />
                  <div className="row">
                    <button
                      type="button"
                      className="back"
                      onClick={() =>
                        write(
                          teacher
                            ? sample
                            : home
                              ? lesson.id === 'harvest'
                                ? templates.parent
                                : 'Дома повторили занятие «' + title + '». '
                              : role === 'tutor' || role === 'speech' || role === 'psychologist'
                                ? templates[role]
                                : templates.expert,
                        )
                      }
                    >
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
                  <BookOpen /> Дневник · {selected.name}
                  {profile && (
                    <button className="back" disabled={busy} onClick={() => sync()}>
                      Обновить
                    </button>
                  )}
                </h2>
                <Diary
                  key={child}
                  context={session?.context}
                  schoolId={profile?.schoolId}
                  school={!!profile}
                  list={list}
                  busy={busy}
                  submit={(kind, body, options) => sync(kind, body, session, options)}
                />
              </div>
            </section>
          )}
          <footer>Тестовые профили · Не вводите сведения о реальных детях.</footer>
        </>
      )}
    </main>
  )
}
if (schoolMode && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker
    .register('/push.js', { scope: '/school' })
    .catch(() => console.warn('Push недоступен'))
if (!schoolMode && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Офлайн-режим недоступен'))
createRoot(document.getElementById('root')!).render(
  schoolMode ? (
    <School>
      {(actions) =>
        ['admin', 'director'].includes(actions.session.profile.role) ? (
          <Suspense fallback={<p>Открываем управление школой…</p>}>
            <Admin {...actions} />
          </Suspense>
        ) : (
          <SchoolDesk {...actions} />
        )
      }
    </School>
  ) : (
    <App />
  ),
)
