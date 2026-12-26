import '../../packages/offline/nativeVoice'
import {
  packaged,
  publicPractice,
  training,
  localJournal,
  recordCompletion,
  syncCompletions,
} from '../../packages/offline/client'
import { OfflineTools, useConnectivity } from './Mobile'
import { PersonalCards, type PersonalCard } from '../../packages/lesson-engine/personal'
import { AACProfile } from '../../packages/lesson-engine/AAC'
import { personalCards } from './cardMedia'
import LessonPicker from './LessonPicker'
import foxPicture from '../../art/characters/luchik/quiet.webp'
import './island.css'
const Island = lazy(() => import('./Island'))
const CardEditor = lazy(() => import('./CardEditor'))
import type { Created } from '../../packages/contracts/builder'
import Learning, { applyProfile, profileFor } from './Learning'
import { preferencesStorageKey } from '../../packages/lesson-engine/preferences'
import { Footprints } from 'lucide-react'
const Catalog = lazy(() => import('./Catalog'))
const Builder = lazy(() => import('./Builder'))
const CustomLesson = lazy(() => import('../../packages/lesson-engine/CustomLesson'))
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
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
import './pilot-ui.css'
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
const SpecialistDesk = lazy(() => import('./SpecialistDesk'))
const Specialist = lazy(() => import('./Specialist'))
const Admin = lazy(() => import('./Admin'))
const Lesson = lazy(() => import('../../packages/lesson-engine/Lesson'))
import { library } from '../../content/lessons/library'
import { Bell, X } from 'lucide-react'
import './library.css'
import { WelcomeArt, SectionGlyph, LessonMini, DeskArt } from './Studio'
const MoreLessons = lazy(() => import('../../packages/lesson-engine/MoreLessons'))
const Messages = lazy(() => import('./Messages'))
const PilotLesson = lazy(() => import('../../packages/lesson-engine/PilotLesson'))
const profiles = [
  { id: 'teacher', Icon: Presentation, copy: 'Провести урок и назначить задание' },
  { id: 'parent', Icon: Heart, copy: 'Посмотреть дневник и заниматься дома' },
  { id: 'expert', Icon: Sprout, copy: 'Изучить результаты и дать рекомендации' },
] as const
const templates = {
  tutor: 'Предложите выбрать, какое дело выполнить самостоятельно, а какое вместе.',
  speech: 'Назовите знакомый предмет и дайте ребёнку время ответить словом или жестом.',
  psychologist: 'Обсудите вместе, что сегодня порадовало ребёнка.',
  expert: 'Предложите ребёнку разложить яблоки и морковь по двум мискам. Сначала покажите один пример.',
  parent: 'Дома повторили счёт с настоящими яблоками.',
}
const schoolHost = location.pathname === '/school'
const schoolMode = schoolHost && !publicPractice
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
  const online = useConnectivity()
  const [queued, setQueued] = useState(false)
  const changedDraft = useRef(false)
  const discardDraft = () =>
    !changedDraft.current || confirm('Перейти в другой раздел без сохранения урока?')
  const [pupilQuery, findPupil] = useState('')
  const [tab, setTab] = useState('Дневник')
  const pupils = profile
    ? profile.pupils
    : children.map((name, child) => ({ name, child, className: '' }))
  const [role, setRole] = useState<Role | undefined>(profile?.role)
  const [custom, setCustom] = useState<Created>()
  const [conflict, stale] = useState(false)
  function chooseCreated(item: Created) {
    setCustom(item)
    choose('custom')
    finish(false)
    stale(false)
    setTab('Дневник')
  }
  const [activeCards, provide] = useState<PersonalCard[]>([])
  const [demoCards, storeDemo] = useState<Record<string, PersonalCard[]>>({})
  const [choice, choose] = useState('harvest')
  const [announce, showAlert] = useState(false)
  const [unread, countUnread] = useState(0)
  const [classNotice, setClassNotice] = useState('')
  const [attempt, setAttempt] = useState<number>()
  const [child, pick] = useState(pupils[0]?.child ?? 0)
  const selected = pupils.find((p) => p.child === child)
  const [entries, setEntries] = useState<Entry[]>([])
  const [screen, show] = useState<'desk' | 'detail' | 'lesson' | 'gate'>('desk')
  const [text, write] = useState('')
  const [help, setHelp] = useState('Самостоятельно')
  const [error, fail] = useState(false)
  const [fileError, fileWarning] = useState(false)
  const [island, explore] = useState(false)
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
    setClassNotice('')
    try {
      const request = {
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
              ...((kind === 'task' || kind === 'school') && lesson.id === 'custom'
                ? { customId: material?.id, customVersion: material?.version }
                : {}),
              assignment: kind === 'result' ? attempt : undefined,
            })
          : undefined,
      }
      const r = training
        ? localJournal(request.body ? JSON.parse(request.body) : undefined)
        : await fetch(session ? '/api/journal' : '/api/demo', request)
      if (options?.classTask && [403, 409].includes(r.status)) {
        setClassNotice(
          r.status === 403
            ? 'Нужен доступ ко всем ученикам класса. Задание никому не назначено.'
            : 'Есть незавершённое задание или версия урока изменилась. Новое задание никому не назначено.',
        )
        return false
      }
      if (session && [401, 403].includes(r.status)) {
        expire?.()
        return false
      }
      stale(false)
      if (r.status === 409 && kind === 'task') {
        stale(true)
        return false
      }
      fileWarning(false)
      if ((r.status === 400 || r.status === 413) && options?.attachments?.length) {
        fileWarning(true)
        return false
      }
      if (!r.ok) throw Error()
      const records: Entry[] = await r.json()
      setEntries(
        profile && current?.context ? await syncCompletions(profile, current.context, records) : records,
      )
      setQueued(false)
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
  const selectedId = home && open && screen === 'desk' ? (last.lesson ?? 'harvest') : choice
  const material =
    selectedId === 'custom' ? (home && open && screen === 'desk' ? last.custom : custom) : undefined
  const lesson = material
    ? {
        id: 'custom',
        draft: false,
        sample: '',
        title: material.title,
        world: 'Авторский урок',
        topic: material.topic || 'Урок педагога',
        description: 'Заданий · ' + material.scenes.length,
      }
    : (library.find((l) => l.id === selectedId) ?? library[0])
  const preferenceId =
    (profile?.preferenceScope ?? profile?.schoolId ?? 'demo') +
    '-' +
    (practice ? 'practice' : home ? 'home-' + child : 'board-' + child)
  const storage = preferencesStorageKey(home || practice, preferenceId)
  const title = lesson.title
  const sample = material ? 'Прошли занятие «' + material.title + '».' : lesson.sample
  const msg = conflict ? (
    <p role="alert">
      Задание или версия урока изменились. Обновите дневник и выберите урок заново.{' '}
      <button onClick={() => sync()}>Обновить дневник</button>
    </p>
  ) : (
    error && (
      <div role="alert">
        Дневник недоступен. Проверьте подключение к серверу.{' '}
        <button onClick={() => sync()}>Обновить</button>
      </div>
    )
  )
  function leave(completed: boolean) {
    if (island) {
      show('desk')
      return
    }
    provide([])
    if (practice) {
      train(false)
      show('desk')
      return
    }
    if (completed && home && session) setQueued(recordCompletion(profile, attempt))
    finish(completed)
    show('gate')
  }
  async function startLesson(toIsland = false) {
    if (session) {
      lock(true)
      try {
        const cards = profile ? await personalCards({ ...session, profile }, child) : []
        if (profile) {
          const current = await profileFor({ ...session, profile }, child)
          if (current) applyProfile(storage, current.settings)
        }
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
        provide(cards)
        refresh?.({ ...session, context: '' })
        setEntries([])
        fail(false)
      } catch {
        fail(true)
        return
      } finally {
        lock(false)
      }
    } else provide(demoCards[storage] ?? [])
    if (toIsland) {
      finish(false)
      explore(true)
    } else show('lesson')
  }
  const islandProfile = session ? preferenceId : 'demo-island'
  const cardProfile = island ? preferencesStorageKey(home, islandProfile) : storage
  if (island && screen !== 'lesson')
    return (
      <Suspense fallback={<p>Открываем остров…</p>}>
        <AACProfile.Provider value={cardProfile}>
          <PersonalCards.Provider value={activeCards}>
            <Island
              storage={cardProfile}
              exit={() => {
                provide([])
                explore(false)
                choose('harvest')
                if (session) show('gate')
              }}
              open={(id) => {
                choose(id)
                show('lesson')
              }}
            />
          </PersonalCards.Provider>
        </AACProfile.Provider>
      </Suspense>
    )
  if (screen === 'lesson') {
    const Player = lesson.id === 'harvest' ? Lesson : lesson.draft ? PilotLesson : MoreLessons
    const id = island
      ? 'island-' + islandProfile
      : practice
        ? 'practice'
        : home
          ? 'home-' + child + '-' + attempt
          : 'board-' + child
    const shared = {
      progressKey: 'mm-' + (profile ? profile.schoolId + '-' : '') + id,
      preferencesKey: island ? islandProfile : preferenceId,
      home: home || practice,
      onExit: () => leave(false),
      onFinish: () => leave(true),
    }
    return (
      <Suspense fallback={<p>Открываем урок…</p>}>
        <AACProfile.Provider value={cardProfile}>
          <PersonalCards.Provider value={activeCards}>
            {material ? (
              <CustomLesson key={id} lesson={material} {...shared} />
            ) : (
              <Player id={lesson.id} key={id} {...shared} />
            )}
          </PersonalCards.Provider>
        </AACProfile.Provider>
      </Suspense>
    )
  }
  if (screen === 'gate' && session)
    return (
      <main className="mm gate">
        <Brand />
        <h1>{done ? 'Занятие завершено' : 'Перерыв'}</h1>
        {queued && (
          <p role="status">
            Результат ожидает входа взрослого. При подключении к сети он появится в дневнике после входа
            в тот же профиль.
          </p>
        )}
        {!online && (
          <p className="net-note">Нет подключения. Можно вернуться после восстановления связи.</p>
        )}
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
    <main className="mm hub" data-role={role ?? 'start'} data-tab={tab}>
      <header>
        <Brand />
        <span className="badge">{profile ? profile.school : training ? 'Тренировка' : 'Деморежим'}</span>
        {publicPractice && !role && (
          <button
            className="back"
            onClick={() => {
              location.hash = ''
              location.reload()
            }}
          >
            Вход в школу
          </button>
        )}
        {account && (
          <button
            className="back school-account"
            disabled={busy}
            onClick={() => {
              if (discardDraft()) account()
            }}
          >
            Аккаунт
          </button>
        )}
        {role && (
          <button
            className="back"
            disabled={busy}
            onClick={() => {
              if (!discardDraft()) return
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
          <section className="hero entry-art">
            <WelcomeArt />
            <div>
              <span className="over">Школа и дом</span>
              <h1>
                Давайте учиться <br />
                вместе!
              </h1>
              <p>Я Лучик. На острове нас ждут 12 миров и 100 занятий для школы и дома.</p>
              <button className="island-entry" onClick={() => explore(true)}>
                Остров приключений <ArrowRight />
              </button>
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
          <OfflineTools />
          <footer>Данные вымышлены. Для демонстрации всех ролей используйте один браузер.</footer>
        </>
      ) : screen === 'detail' ? (
        <>
          <button className="back" onClick={() => show('desk')}>
            <ArrowLeft />К урокам
          </button>
          <section className={'hero lesson-' + lesson.id}>
            <LessonMini id={lesson.id} large />
            <div>
              <span className="over">
                {lesson.world}
                {lesson.draft && ' · Черновик'}
              </span>
              <h1>{title}</h1>
            </div>
          </section>
          <h2>{lesson.topic}</h2>
          <p>
            1 класс ·{' '}
            {material
              ? 'Авторский урок'
              : lesson.id === 'harvest'
                ? '8 сцен · 10–15 минут'
                : '5–7 минут'}
          </p>
          <p>{lesson.description} Темп можно менять по ходу занятия.</p>
          <button className="primary" disabled={busy} onClick={() => startLesson()}>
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
            <DeskArt role={role} />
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
              {pupils.length > 4 && (
                <input
                  type="search"
                  className="pupil-search"
                  aria-label="Поиск по ученику или классу"
                  placeholder="Ученик или класс"
                  value={pupilQuery}
                  onChange={(e) => findPupil(e.target.value)}
                />
              )}
              {pupils
                .filter(
                  (p) =>
                    p.child === child ||
                    [p.name, p.className]
                      .join(' ')
                      .toLowerCase()
                      .includes(pupilQuery.trim().toLowerCase()),
                )
                .map(({ name, className, child: i }) => (
                  <button
                    key={i}
                    aria-label={name}
                    aria-description={className ? 'Класс ' + className : undefined}
                    disabled={busy}
                    aria-pressed={i === child}
                    onClick={() => {
                      fileWarning(false)
                      stale(false)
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
          {session && selected && (teacher || home) && (
            <button className="island-entry" disabled={busy} onClick={() => startLesson(true)}>
              <img src={foxPicture} alt="" />
              Остров приключений
              <ArrowRight />
            </button>
          )}
          {!session && selected && (teacher || home) && (
            <details className="demo-preferences">
              <summary>Настройки ребёнка</summary>
              <Learning key={storage} pupil={selected} storage={storage} />
            </details>
          )}
          {!session && selected && (teacher || home) && (
            <details className="demo-preferences">
              <summary>Личные карточки</summary>
              <Suspense fallback="Открываем карточки…">
                <CardEditor
                  storage={storage}
                  key={storage}
                  pupil={selected}
                  demo={demoCards[storage] ?? []}
                  saveDemo={(items) => storeDemo((old) => ({ ...old, [storage]: items }))}
                />
              </Suspense>
            </details>
          )}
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
          <div className={session && selected ? 'hub-grid' : 'demo-grid'}>
            {selected && session && (
              <nav className="switch sections" aria-label="Разделы ученика">
                {[
                  'Дневник',
                  ...(teacher ? ['Конструктор', 'Библиотека школы'] : []),
                  ...(teacher || home ? ['Настройки ребёнка', 'Личные карточки', 'Упражнения'] : []),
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
                        if (!discardDraft()) return
                        if (text && !confirm('Перейти в другой раздел и удалить черновик записи?'))
                          return
                        write('')
                        setTab(name)
                      }
                    }}
                  >
                    <SectionGlyph name={name} />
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
            <div className="hub-page" aria-busy={busy}>
              {session && selected && (
                <div className="hub-trail">
                  <span>
                    <SectionGlyph name={tab} />
                    {tab}
                  </span>
                  <span>
                    {selected.name} · {selected.className}
                  </span>
                  <time>
                    {new Date().toLocaleDateString('ru-RU', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                  </time>
                </div>
              )}
              {selected && session && announce && unread > 0 && tab !== 'Сообщения' && (
                <div className="notice-banner" role="status">
                  <Bell aria-hidden /> <span>Есть обновления · Непрочитано {unread}</span>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (!discardDraft()) return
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
                  {tab === 'Конструктор' && teacher ? (
                    <Builder
                      changedDraft={changedDraft}
                      session={{ ...session, profile }}
                      expire={expire}
                      select={chooseCreated}
                    />
                  ) : tab === 'Библиотека школы' && teacher ? (
                    <Catalog session={{ ...session, profile }} expire={expire} select={chooseCreated} />
                  ) : tab === 'Упражнения' ? (
                    <SpecialistDesk
                      session={{ ...session, profile }}
                      pupil={selected}
                      key={child}
                      expire={expire}
                    />
                  ) : tab === 'Личные карточки' ? (
                    <CardEditor
                      storage={storage}
                      key={storage}
                      session={{ ...session, profile }}
                      pupil={selected}
                      demo={[]}
                      saveDemo={() => {}}
                      expire={expire}
                    />
                  ) : tab === 'Настройки ребёнка' ? (
                    <Learning
                      key={child}
                      session={{ ...session, profile }}
                      pupil={selected}
                      storage={storage}
                      expire={expire}
                    />
                  ) : tab === 'Сообщения' ? (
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
                    <Routes
                      key={child}
                      session={{ ...session, profile }}
                      pupil={selected}
                      expire={expire}
                    />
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
                          <LessonPicker
                            selected={lesson.id}
                            disabled={busy}
                            onSelect={(id) => {
                              stale(false)
                              choose(id)
                              finish(false)
                            }}
                          />
                        )}
                        <button
                          className="tile"
                          disabled={busy}
                          onClick={() => {
                            if (material) setCustom(material)
                            choose(lesson.id)
                            setAttempt(last?.id)
                            if (teacher) show('detail')
                            else void startLesson()
                          }}
                        >
                          <div className={'cover lesson-' + lesson.id}>
                            <LessonMini id={lesson.id} />
                          </div>
                          <div>
                            <span className="over">
                              {lesson.world}
                              {lesson.draft && ' · Черновик'}
                            </span>
                            <strong>{title}</strong>
                            <span>
                              <Clock size={17} />
                              {material
                                ? 'Заданий · ' + material.scenes.length
                                : teacher && lesson.id === 'harvest'
                                  ? '10–15 минут'
                                  : '5–7 минут'}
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
                        onClick={() =>
                          sync(
                            'task',
                            title + (material ? ' · Заданий ' + material.scenes.length : ' · 5–7 минут'),
                          )
                        }
                      >
                        <House />
                        {open ? 'Задание назначено' : 'Назначить на дом'}
                      </button>
                    )}
                    {teacher && session && selected && (
                      <details className="assign-class" key={child + '-' + lesson.id}>
                        <summary>Назначить классу · {selected.className}</summary>
                        <p>
                          Урок «{title}» получат все активные ученики класса. Если хотя бы у одного уже
                          есть задание или нет доступа, дневники останутся без изменений.
                        </p>
                        <button
                          type="button"
                          className="primary"
                          disabled={busy || open || error}
                          onClick={async () => {
                            if (await sync('task', title, session, { classTask: true }))
                              setClassNotice('Задание назначено классу ' + selected.className)
                          }}
                        >
                          Подтвердить назначение всему классу
                        </button>
                        {classNotice && <p role="status">{classNotice}</p>}
                      </details>
                    )}
                    {home && !open && (
                      <p className="success">
                        {last ? 'Все задания выполнены' : 'Пока нет домашних заданий'}
                      </p>
                    )}
                    <h2>
                      <NotebookPen />{' '}
                      {teacher ? 'Новая запись' : home ? 'Наблюдение дома' : 'Рекомендация'}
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
            </div>
          </div>
          <footer>Тестовые профили · Не вводите сведения о реальных детях.</footer>
        </>
      )}
    </main>
  )
}
if (schoolHost && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker
    .register('/push.js', { scope: '/school' })
    .catch(() => console.warn('Push недоступен'))
if (!schoolHost && !packaged && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Офлайн-режим недоступен'))
// Preserve the lesson and stop speech when a mobile app goes into the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !document.querySelector('dialog[open]')) {
    document.querySelector<HTMLButtonElement>('.mm-lesson [aria-label="Пауза и настройки"]')?.click()
  }
})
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
