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
import foxPicture from '../../art/paper/cast/luchik.webp'
import './island.css'
const Island = lazy(() => import('./Island'))
const CardEditor = lazy(() => import('./CardEditor'))
import type { Created } from '../../packages/contracts/builder'
import Learning, { applyProfile, profileFor } from './Learning'
import { preferencesStorageKey } from '../../packages/lesson-engine/preferences'
const Catalog = lazy(() => import('./Catalog'))
const Builder = lazy(() => import('./Builder'))
const CustomLesson = lazy(() => import('../../packages/lesson-engine/CustomLesson'))
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { MessageDrafts } from './Messages'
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
  type Category,
} from '../../packages/contracts'
import { AttachmentPicker, readAttachments } from './Attachments'
const Classbook = lazy(() => import('./Classbook'))
const Analytics = lazy(() => import('./Analytics'))
const Schedule = lazy(() => import('./Schedule'))
const Routes = lazy(() => import('./Routes'))
const SpecialistDesk = lazy(() => import('./SpecialistDesk'))
const Specialist = lazy(() => import('./Specialist'))
const TeacherRoster = lazy(() => import('./TeacherRoster'))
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
type NoteDraft = {
  text: string
  help: string
  category: Category
  visibility: 'staff' | 'family'
  needsFile?: boolean
}
type GroupLesson = { expectedClass: string; expectedChildren: number[]; body: string }
function App({
  session,
  logout,
  account,
  expire: endSession,
  refresh,
  replaceTemporary,
}: Partial<SchoolActions>) {
  const profile = session?.profile
  const [managing, manageClass] = useState(profile?.role === 'teacher' && profile.pupils.length === 0)
  const [refreshFailed, showRetry] = useState(false)
  const savedDrafts = useMemo<MessageDrafts>(() => new Map(), [session?.context])
  const online = useConnectivity()
  const [queued, setQueued] = useState(false)
  const changedDraft = useRef(false)
  const discardDraft = () =>
    !changedDraft.current || confirm('Перейти в другой раздел без сохранения урока?')
  const [pupilQuery, findPupil] = useState('')
  const [selectedClass, filterClass] = useState('')
  const [tab, setTab] = useState('Дневник')
  const pupils = profile
    ? profile.pupils
    : children.map((name, child) => ({ name, child, className: '' }))
  const [role, setRole] = useState<Role | undefined>(profile?.role)
  const teacher = role === 'teacher',
    home = role === 'parent'
  const classes = [...new Set(pupils.map((p) => p.className))]
  const [custom, setCustom] = useState<Created>()
  const [conflict, stale] = useState<false | 'note' | 'task' | 'profile' | 'group'>(false)
  const [group, setGroup] = useState<GroupLesson>()
  function chooseCreated(item: Created) {
    setCustom(item)
    choose('custom')
    finish(false)
    stale(false)
    setClassNotice('')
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
  const roster = pupils.filter((p) => p.className === selected?.className)
  const [entries, setEntries] = useState<Entry[]>([])
  const [screen, show] = useState<'desk' | 'detail' | 'lesson' | 'gate'>('desk')
  const [notes, setNotes] = useState<Record<number, NoteDraft>>({})
  const blank: NoteDraft = {
    text: '',
    help: 'Самостоятельно',
    category: teacher ? 'study' : home ? 'home' : 'advice',
    visibility: 'family',
    needsFile: false,
  }
  const note = notes[child] ?? blank
  const { text, help } = note
  const noteForm = useRef<HTMLFormElement>(null)
  function editNote(patch: Partial<NoteDraft>) {
    setNotes((prev) => ({ ...prev, [child]: { ...(prev[child] ?? blank), ...patch } }))
  }
  const write = (value: string) => editNote({ text: value })
  function detachFiles() {
    const input = noteForm.current?.elements.namedItem('materials')
    if (input instanceof HTMLInputElement && input.files?.length) editNote({ needsFile: true })
  }
  const [error, fail] = useState(false)
  const [fileError, fileWarning] = useState(false)
  const [island, explore] = useState(false)
  const [games, quickStart] = useState(false)
  const [practice, train] = useState(false)
  const [busy, lock] = useState(false)
  const [done, finish] = useState(false)
  const [gate, setGate] = useState('')
  const [wrong, miss] = useState(false)
  // An unmounted section may finish an async operation after a newer section
  // has opened, including a return to the same pupil. Use the actual lifetime.
  const view = useMemo(() => ({}), [child, tab, screen, island, session?.context])
  const visible = useRef<object | null>(view)
  useLayoutEffect(() => {
    visible.current = view
    return () => {
      visible.current = null
    }
  }, [view])
  const expire =
    endSession &&
    (() => {
      if (visible.current === view) endSession()
    })
  const currentChild = useRef<number | null>(child)
  const journal = useRef<AbortController | null>(null)
  const launching = useRef<AbortController | null>(null)
  const returning = useRef<AbortController | null>(null)
  const savingNote = useRef(false)
  const receipts = useRef(new Map<string, string>())
  useLayoutEffect(() => {
    currentChild.current = child
    return () => {
      currentChild.current = null
      journal.current?.abort()
      launching.current?.abort()
      returning.current?.abort()
      journal.current = launching.current = returning.current = null
    }
  }, [child])
  function selectPupil(next: number) {
    if (child === next || busy) return
    detachFiles()
    fileWarning(false)
    stale(false)
    setClassNotice('')
    setAttempt(undefined)
    setGroup(undefined)
    if (home) {
      choose('harvest')
      setCustom(undefined)
    }
    pick(next)
    finish(false)
  }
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
        if (!controller.signal.aborted && [401, 403].includes(response.status)) {
          endSession?.(session?.context)
          return
        }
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
    if (currentChild.current !== child || journal.current || launching.current) return false
    const controller = new AbortController()
    journal.current = controller
    const { signal } = controller
    lock(true)
    setClassNotice('')
    try {
      const includeLesson =
        kind === 'school' ||
        kind === 'result' ||
        (kind === 'task' && (!options?.taskAction || options.taskAction === 'replace'))
      const action = kind && {
        role: session ? undefined : role,
        child,
        body,
        kind,
        ...options,
        lesson: includeLesson ? lesson.id : undefined,
        ...(includeLesson && kind !== 'result' && lesson.id === 'custom'
          ? { customId: material?.id, customVersion: material?.version }
          : {}),
        assignment: kind === 'result' ? attempt : undefined,
      }
      // Keep outstanding requests independent across pupils, replies and class
      // assignments. Only a fingerprint and UUID survive a lost response.
      let fingerprint: string | undefined
      if (session && action) {
        const bytes = new TextEncoder().encode(JSON.stringify(action))
        const digest = await crypto.subtle.digest('SHA-256', bytes)
        if (signal.aborted) return false
        fingerprint = new Uint8Array(digest).join(',')
        action.requestId = receipts.current.get(fingerprint) ?? crypto.randomUUID()
        receipts.current.set(fingerprint, action.requestId)
      }
      const request = {
        method: kind ? 'POST' : 'GET',
        signal,
        headers: {
          ...(session
            ? { 'X-Context': current!.context, 'X-School': String(profile!.schoolId) }
            : { 'X-Demo': key }),
          'Content-Type': 'application/json',
        },
        body: action ? JSON.stringify(action) : undefined,
      }
      const url = session ? '/api/journal' : '/api/demo'
      let r = training
        ? localJournal(request.body ? JSON.parse(request.body) : undefined)
        : await fetch(url, request)
      if (signal.aborted) return false
      if (fingerprint && r.status >= 400 && r.status < 500) receipts.current.delete(fingerprint)
      if (options?.classTask && [403, 409].includes(r.status)) {
        setClassNotice(
          r.status === 403
            ? 'Нужен доступ ко всем ученикам класса. Задание никому не назначено.'
            : 'Изменился класс, версия урока или есть незавершённое задание. Новое задание никому не назначено. Обновите страницу и проверьте класс.',
        )
        return false
      }
      const groupRejected = options?.classLesson && [403, 409].includes(r.status)
      const outdated = groupRejected || (r.status === 409 && (kind === 'result' || kind === 'school'))
      if (outdated) {
        // A changed assignment is a terminal outcome for this attempt. Fetch
        // the current diary without ever resubmitting against its replacement.
        r = training ? localJournal() : await fetch(url, { headers: request.headers, signal })
        if (signal.aborted) return false
      }
      if (session && [401, 403].includes(r.status)) {
        endSession?.(current?.context)
        return false
      }
      stale(false)
      if (r.status === 409) {
        stale(kind === 'task' ? 'task' : 'note')
        return false
      }
      fileWarning(false)
      if ((r.status === 400 || r.status === 413) && options?.attachments?.length) {
        fileWarning(true)
        return false
      }
      if (!r.ok) throw Error()
      const records: Entry[] = await r.json()
      if (signal.aborted) return false
      const fresh =
        profile && current?.context
          ? await syncCompletions(profile, current.context, records, signal)
          : records
      if (signal.aborted) return false
      if (fingerprint) receipts.current.delete(fingerprint)
      setEntries(fresh)
      setQueued(false)
      fail(false)
      if (outdated) {
        finish(false)
        stale(groupRejected ? 'group' : 'task')
        filterClass('')
        findPupil('')
        setAttempt(undefined)
        setGate('')
        show('desk')
        return false
      }
      return true
    } catch {
      if (!signal.aborted) fail(true)
      return false
    } finally {
      if (journal.current === controller) {
        journal.current = null
        lock(false)
      }
    }
  }
  useEffect(() => {
    // Refresh after React commits the new child. Starting a request before
    // that makes the previous profile's cleanup abort it and strand the lock.
    if (!managing) void sync()
  }, [managing])
  const list = entries.filter((e) => e.child === child)
  const last = list.find((e) => e.kind === 'task' || e.kind === 'result')
  const open = last?.kind === 'task' && !last.cancelled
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
    (group && screen === 'lesson'
      ? 'class-board'
      : practice
        ? 'practice'
        : home
          ? 'home-' + child
          : 'board-' + child)
  const storage = preferencesStorageKey(home || practice, preferenceId)
  const title = lesson.title
  const groupPlan =
    teacher && session && selected
      ? {
          expectedClass: selected.className,
          expectedChildren: roster.map((p) => p.child),
          body:
            'Занятие класса ' +
            selected.className +
            ' · «' +
            title +
            '». Посещаемость и индивидуальные результаты не отмечались.',
        }
      : undefined
  const sample = material ? 'Прошли занятие «' + material.title + '».' : lesson.sample
  const msg = conflict ? (
    <p role="alert">
      {conflict === 'note'
        ? 'Запись уже изменена. Обновите дневник и проверьте актуальный текст перед сохранением.'
        : conflict === 'group'
          ? 'Состав класса, доступ или версия урока изменились. Запись об уроке не добавлена ни одному ученику.'
          : conflict === 'profile'
            ? 'Доступ к ученику изменился. Результат не отправлен. Обновите дневник и проверьте профиль.'
            : 'Задание или версия урока изменились. Обновите дневник и выберите урок заново.'}{' '}
      <button disabled={busy} onClick={() => sync()}>
        Обновить дневник
      </button>
    </p>
  ) : (
    error && (
      <div role="alert">
        Дневник недоступен. Проверьте подключение к серверу.{' '}
        <button disabled={busy} onClick={() => sync()}>
          Обновить
        </button>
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
  async function startLesson(toIsland = false, plan?: GroupLesson) {
    if (busy || launching.current || journal.current || !discardDraft()) return
    if (session) {
      const controller = new AbortController()
      launching.current = controller
      const { signal } = controller
      lock(true)
      try {
        let cards: PersonalCard[] = []
        if (!plan) {
          const scope = { ...session, profile: profile! }
          const [personal, current] = await Promise.all([
            personalCards(scope, child, undefined, signal),
            profileFor(scope, child, undefined, signal),
          ])
          if (signal.aborted) return
          if (current) applyProfile(storage, current.settings)
          cards = personal
        }
        const r = await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Context': session.context },
          body: '{}',
          signal,
        })
        if (signal.aborted) return
        if (!r.ok) {
          if ([401, 403].includes(r.status)) expire?.()
          else fail(true)
          return
        }
        provide(cards)
        refresh?.({ ...session, context: '' })
        setEntries([])
        countUnread(0)
        showAlert(false)
        fail(false)
      } catch (e) {
        if (signal.aborted) return
        controller.abort()
        if (e === 401 || e === 403) expire?.()
        else fail(true)
        return
      } finally {
        if (launching.current === controller) {
          launching.current = null
          lock(false)
        }
      }
    } else provide(demoCards[storage] ?? [])
    detachFiles()
    setGroup(plan)
    if (toIsland) {
      finish(false)
      explore(true)
    } else show('lesson')
  }
  const islandProfile = session ? preferenceId : 'demo-island'
  const cardProfile = island ? preferencesStorageKey(home, islandProfile) : storage
  if (managing && teacher && session && endSession && refresh && screen === 'desk') {
    const dismiss = async (changed: boolean) => {
      if (changed || refreshFailed) {
        try {
          const response = await fetch('/api/session', { cache: 'no-store' })
          if ([401, 403].includes(response.status)) return endSession(session.context)
          if (!response.ok) throw Error()
          const next: SchoolSession = await response.json()
          if (next.context !== session.context || next.profile.role !== 'teacher')
            return endSession(session.context)
          const fresh = next.profile.pupils.find((p) => !profile?.children.includes(p.child))
          if (fresh) {
            filterClass('')
            findPupil('')
            selectPupil(fresh.child)
            setTab('Дневник')
          }
          refresh(next)
          showRetry(false)
          setEntries([])
        } catch {
          showRetry(true)
          return
        }
      }
      manageClass(false)
    }
    return (
      <Suspense fallback={<p>Открываем класс…</p>}>
        {refreshFailed && (
          <p role="alert">
            Не удалось обновить класс. Восстановите соединение и нажмите «В кабинет» ещё раз.
          </p>
        )}
        <TeacherRoster session={session} expire={() => endSession(session.context)} close={dismiss} />
      </Suspense>
    )
  }
  if (island && screen !== 'lesson')
    return (
      <Suspense fallback={<p>Открываем остров…</p>}>
        <AACProfile.Provider value={cardProfile}>
          <PersonalCards.Provider value={activeCards}>
            <Island
              storage={cardProfile}
              games={games}
              exit={() => {
                provide([])
                quickStart(false)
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
      : group
        ? 'class-board-' + group.expectedChildren.join('-')
        : practice
          ? 'practice'
          : home
            ? 'home-' + child + '-' + attempt
            : 'board-' + child
    const shared = {
      progressKey: 'mm-' + (profile ? (profile.preferenceScope ?? profile.schoolId) + '-' : '') + id,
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
            if (returning.current || busy) return
            const controller = new AbortController()
            returning.current = controller
            const fields = new FormData(e.currentTarget)
            const password = String(fields.get('password'))
            e.currentTarget.reset()
            lock(true)
            miss(false)
            fail(false)
            try {
              const response = await fetch('/api/login', {
                method: 'POST',
                signal: controller.signal,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  login: session.login,
                  password,
                  otp: session.mfa ? String(fields.get('otp')) : undefined,
                }),
              })
              if (controller.signal.aborted) return
              if (response.status !== 200) {
                if (response.status === 428 && replaceTemporary) replaceTemporary(password)
                else if (response.status === 401 || response.status === 429) miss(true)
                else fail(true)
                return
              }
              const next: SchoolSession = await response.json()
              if (controller.signal.aborted) return
              const resumed = next.profile
              if (
                resumed.schoolId !== profile?.schoolId ||
                resumed.preferenceScope !== profile.preferenceScope ||
                resumed.role !== role ||
                !resumed.children.includes(child)
              ) {
                // Access may have changed while the adult was signed out.
                refresh?.(next)
                finish(false)
                setNotes({})
                setGroup(undefined)
                setQueued(false)
                setCustom(undefined)
                choose('harvest')
                setTab('Дневник')
                filterClass('')
                findPupil('')
                pick(resumed.pupils[0]?.child ?? 0)
                show('desk')
                stale('profile')
                return
              }
              refresh?.(next)
              if (
                !(await sync(
                  done ? (teacher ? 'school' : 'result') : undefined,
                  teacher ? (group?.body ?? title) : 'Домашний урок «' + title + '» пройден.',
                  next,
                  group && done
                    ? {
                        classLesson: true,
                        expectedClass: group.expectedClass,
                        expectedChildren: group.expectedChildren,
                      }
                    : undefined,
                ))
              )
                return
              if (done && teacher && !group && !text.trim()) write(sample)
              show('desk')
            } catch {
              if (!controller.signal.aborted) fail(true)
            } finally {
              if (returning.current === controller) {
                returning.current = null
                lock(false)
              }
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
              if (!text.trim()) write(sample)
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
            className="primary practice-login"
            onClick={() => {
              location.hash = ''
              location.reload()
            }}
          >
            Войти в школу
          </button>
        )}
        {teacher && session && screen === 'desk' && (
          <button
            className="back teacher-class"
            disabled={busy}
            onClick={() => {
              if (discardDraft()) manageClass(true)
            }}
          >
            Мой класс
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
              setNotes({})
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
          {packaged && <OfflineTools />}
          <section className="hero entry-art">
            <WelcomeArt />
            <div>
              <span className="over">1 класс · Школа и дом</span>
              <h1>
                Давайте учиться <br />
                вместе!
              </h1>
              <p>Я Лучик. Выбирай из 100 уроков и 96 коротких заданий для первого класса.</p>
              <div className="entry-buttons">
                <button className="island-entry" onClick={() => explore(true)}>
                  Остров приключений <ArrowRight />
                </button>
                <button
                  className="island-entry quick-start"
                  onClick={() => {
                    quickStart(true)
                    explore(true)
                  }}
                >
                  Игры по шагам <ArrowRight />
                </button>
              </div>
            </div>
          </section>
          <h2>{packaged ? 'Попробовать без входа' : 'Выберите роль'}</h2>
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
          {!packaged && <OfflineTools />}
          <footer>Данные вымышлены. Для демонстрации всех ролей используйте один браузер.</footer>
        </>
      ) : screen === 'detail' ? (
        <>
          <button className="back" disabled={busy} onClick={() => show('desk')}>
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
          {groupPlan && (
            <details className="assign-class class-lesson">
              <summary>Групповой урок · {groupPlan.expectedClass}</summary>
              <p>
                Проверьте список до включения трансляции. На доске не будет личных карточек и настроек
                ученика.
              </p>
              <p>
                <strong>Получатели записи</strong> · {roster.map((p) => p.name).join(', ')}
              </p>
              <p>После завершения и повторного входа в каждый дневник добавится запись</p>
              <blockquote>{groupPlan.body}</blockquote>
              <p>
                Если состав класса изменится или доступ есть не ко всему классу, запись не получит никто.
              </p>
              <button className="primary" disabled={busy} onClick={() => startLesson(false, groupPlan)}>
                <Presentation /> Начать для всего класса
              </button>
            </details>
          )}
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
              {profile && !home && classes.length > 1 && (
                <select
                  aria-label="Выбрать класс"
                  className="pupil-search"
                  value={selectedClass}
                  disabled={busy}
                  onChange={(e) => {
                    const name = e.target.value
                    filterClass(name)
                    findPupil('')
                    if (name && selected?.className !== name) {
                      const first = pupils.find((p) => p.className === name)
                      if (first) selectPupil(first.child)
                    }
                  }}
                >
                  <option value="">Все классы</option>
                  {classes.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              )}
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
                .filter((p) => !selectedClass || p.className === selectedClass)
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
                    onClick={() => selectPupil(i)}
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
                        editNote(blank)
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
                      editNote(blank)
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
                      savedDrafts={savedDrafts}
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
              {!selected && (
                <p>
                  {teacher
                    ? 'Откройте «Мой класс» и добавьте первого ученика.'
                    : 'Попросите учителя проверить доступ к дневнику.'}
                </p>
              )}
              {selected && done && (
                <p className="success" role="status">
                  <CheckCircle />{' '}
                  {home
                    ? 'Домашнее занятие сохранено'
                    : group
                      ? 'Запись об уроке добавлена в дневники класса ' + group.expectedClass + '.'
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
                              setClassNotice('')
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
                            if (teacher) {
                              detachFiles()
                              show('detail')
                            } else void startLesson()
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
                            if (
                              await sync('task', title, session, {
                                classTask: true,
                                expectedClass: selected.className,
                                expectedChildren: roster.map((p) => p.child),
                              })
                            )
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
                        {last?.cancelled
                          ? 'Задание отменено учителем'
                          : last
                            ? 'Все задания выполнены'
                            : 'Пока нет домашних заданий'}
                      </p>
                    )}
                    <h2>
                      <NotebookPen />{' '}
                      {teacher ? 'Новая запись' : home ? 'Наблюдение дома' : 'Рекомендация'}
                    </h2>
                    <form
                      ref={noteForm}
                      key={child}
                      className="panel"
                      onSubmit={async (e) => {
                        e.preventDefault()
                        if (busy || savingNote.current || !text.trim() || note.needsFile) return
                        savingNote.current = true
                        const form = e.currentTarget
                        lock(true)
                        const attachments = profile ? await readAttachments(form) : []
                        if (!attachments || !form.isConnected) {
                          savingNote.current = false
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
                                  category: note.category,
                                  visibility: note.visibility,
                                }
                              : undefined,
                          )
                        ) {
                          form.reset()
                          editNote({ ...blank, needsFile: false })
                        }
                        savingNote.current = false
                      }}
                      onChange={(e) => {
                        if (e.target instanceof HTMLInputElement && e.target.name === 'materials')
                          editNote({ needsFile: false })
                      }}
                    >
                      {profile && (
                        <>
                          <label>
                            Категория
                            <select
                              name="category"
                              disabled={busy}
                              value={note.category}
                              onChange={(e) => editNote({ category: e.target.value as Category })}
                            >
                              {categoryOptions}
                            </select>
                          </label>
                          {!home && (
                            <label>
                              Видимость
                              <select
                                name="visibility"
                                disabled={busy}
                                value={note.visibility}
                                onChange={(e) =>
                                  editNote({
                                    visibility: e.target.value === 'staff' ? 'staff' : 'family',
                                  })
                                }
                              >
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
                          <select
                            disabled={busy}
                            value={help}
                            onChange={(e) => editNote({ help: e.target.value })}
                          >
                            {['Самостоятельно', 'С подсказкой', 'Вместе со взрослым'].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </label>
                      )}
                      {profile && <AttachmentPicker disabled={busy} />}
                      {note.needsFile && (
                        <p role="status">
                          После перехода прикрепите файлы заново.
                          <button
                            type="button"
                            className="back"
                            onClick={() => editNote({ needsFile: false })}
                          >
                            Продолжить без файлов
                          </button>
                        </p>
                      )}
                      <textarea
                        aria-label="Текст записи"
                        disabled={busy}
                        maxLength={900}
                        placeholder="Что получилось? Что стоит повторить?"
                        value={text}
                        onChange={(e) => write(e.target.value)}
                      />
                      <div className="row">
                        <button
                          type="button"
                          disabled={busy}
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
                        <button disabled={!text.trim() || busy || note.needsFile} className="primary">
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
                      selectedTask={
                        teacher
                          ? {
                              title,
                              lesson: lesson.id,
                              customId: material?.id,
                              customVersion: material?.version,
                            }
                          : undefined
                      }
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
          <App key={actions.session.profile.preferenceScope} {...actions} />
        )
      }
    </School>
  ) : (
    <App />
  ),
)
