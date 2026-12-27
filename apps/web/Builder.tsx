import SetEditor from './SetEditor'
import { actions, actors, worlds } from '../../packages/contracts/scenery'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import {
  Plus,
  Copy,
  Undo2,
  Redo2,
  Eye,
  Trash2,
  BookOpen,
  Save,
  ArrowLeft,
  ArrowRight,
  Layers,
} from 'lucide-react'
import type { SchoolSession } from '../../packages/contracts'
import {
  validDraft,
  validScene,
  rearrange,
  nextScene,
  type Created,
  type Draft,
} from '../../packages/contracts/builder'
import History from './BuilderHistory'
import SceneMedia from './SceneMedia'
import './builder.css'
import { createPortal } from 'react-dom'
const CustomLesson = lazy(() => import('../../packages/lesson-engine/CustomLesson'))
type Scene = Draft['scenes'][number]
type Props = {
  changedDraft: { current: boolean }
  session: SchoolSession
  select: (lesson: Created) => void
  expire: () => void
}
const blank = (): Scene => ({
  question: '',
  hint: '',
  correct: 0,
  options: ['', ''],
  mode: 'single',
  action: 'still',
})
const templates: Draft[] = [
  { title: '', scenes: [blank()], hero: 'fox', world: 'forest' },
  {
    title: 'Чей след?',
    topic: 'Животные и их следы',
    hero: 'fox',
    world: 'forest',
    scenes: [
      {
        question: 'Найди пару для каждого животного.',
        mode: 'drag',
        options: ['🐦 Птица', '🐈 Кошка', '🐌 Улитка'],
        targets: ['Три пальца на песке', 'Отпечаток лапки', 'Блестящая дорожка'],
        correct: 0,
        hint: 'Улитка оставляет блестящую дорожку.',
        action: 'wave',
      },
      {
        question: 'Кто оставил дорожку на листе?',
        options: ['🐌 Улитка', '🐦 Птица'],
        correct: 0,
        hint: 'Её домик всегда с ней.',
        action: 'jump',
      },
    ],
  },
  {
    title: 'Лесная корзинка',
    topic: 'Сравнение и обобщение',
    world: 'forest',
    hero: 'fox',
    scenes: [
      {
        question: 'Какие ягоды положим в корзинку?',
        mode: 'multiple',
        options: ['🍓 Клубника', '🥕 Морковь', '🫐 Черника', '🥔 Картофель'],
        answers: [0, 2],
        correct: 0,
        hint: 'Одна ягода красная, другая синяя.',
        next: 2,
        support: 1,
        action: 'wave',
      },
      {
        question: 'Найди синюю ягоду.',
        options: ['🍓 Клубника', '🫐 Черника'],
        correct: 1,
        hint: 'Синяя ягода называется черникой.',
      },
      {
        question: 'Какую посуду возьмём для ягод?',
        options: ['🍽️ Тарелку', '🧦 Носки', '👒 Шляпу'],
        correct: 0,
        hint: 'На неё кладут еду.',
        action: 'jump',
      },
    ],
  },
  {
    title: 'Кто что ест?',
    topic: 'Окружающий мир',
    hero: 'fox',
    world: 'forest',
    scenes: [
      {
        question: 'Кто любит морковку?',
        hint: 'У него длинные уши.',
        options: ['🐇 Заяц', '🐟 Рыба', '🐞 Божья коровка'],
        correct: 0,
        action: 'wave',
      },
      {
        question: 'Чем угостим белку?',
        hint: 'Ищи плод в скорлупе.',
        options: ['🍋 Лимон', '🌰 Орех'],
        correct: 1,
        action: 'jump',
      },
    ],
  },
  {
    title: 'На старт!',
    topic: 'Счёт до трёх',
    world: 'space',
    hero: 'tractor',
    scenes: [
      {
        question: 'Расположи числа от меньшего к большему.',
        options: ['1', '2', '3'],
        mode: 'order',
        hint: 'Начни с единицы.',
        correct: 0,
        action: 'jump',
      },
      {
        question: 'Сколько звёзд? ⭐ ⭐',
        options: ['1', '2', '3'],
        hint: 'Посчитай по одной.',
        correct: 1,
        action: 'wave',
      },
    ],
  },
  {
    title: 'Морская прогулка',
    topic: 'Развитие речи',
    hero: 'fox',
    world: 'sea',
    scenes: [
      {
        question: 'Собери фразу. Начни со слова «По».',
        options: ['По', 'морю', 'плывёт', 'корабль'],
        mode: 'order',
        hint: 'Где плывёт корабль?',
        correct: 0,
        action: 'wave',
      },
    ],
  },
]
type Frame = { draft: Draft; pos: number }
function Preview({ draft, close }: { draft: Draft; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog className="builder-preview" ref={dialog} aria-label="Предпросмотр урока" onCancel={close}>
      <div className="row">
        <strong>Предпросмотр для учителя</strong>
        <button className="back" onClick={close}>
          Закрыть просмотр
        </button>
      </div>
      <Suspense fallback="Открываем урок…">
        <CustomLesson
          lesson={{ ...draft, id: 0, version: 0 }}
          home={false}
          preferencesKey="preview"
          progressKey="preview"
          onExit={close}
          onFinish={close}
        />
      </Suspense>
    </dialog>
  )
}
export default function Builder({ changedDraft, session, select, expire }: Props) {
  const [items, list] = useState<Created[]>([])
  const [editing, setEditing] = useState<Created>()
  const [frame, set] = useState<Frame>({ draft: templates[0], pos: 0 })
  const { draft, pos } = frame
  const { scenes } = draft
  const s = scenes[pos]
  const indices = scenes.map((_, i) => i)
  const reachable = new Set([0])
  for (const i of indices)
    if (reachable.has(i)) {
      reachable.add(nextScene(scenes, i, true))
      reachable.add(nextScene(scenes, i, false))
    }
  const skipped = indices.filter((i) => !reachable.has(i))
  const [past, back] = useState<Frame[]>([])
  const [future, forward] = useState<Frame[]>([])
  const [error, warn] = useState('')
  const [notice, tell] = useState('')
  const [busy, lock] = useState(true)
  const [preview, show] = useState(false)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [mediaKeys] = useState(() => new WeakMap<Scene, number>())
  const serial = useRef(0)
  if (!mediaKeys.has(s)) mediaKeys.set(s, ++serial.current)
  const mediaKey = mediaKeys.get(s)!
  const pending = useRef<AbortController | null>(null)
  const dirty = mediaBusy || past.length > 0 || (!editing && draft !== templates[0])
  const activeEditor = useRef(editing)
  activeEditor.current = dirty ? undefined : editing
  useEffect(() => {
    changedDraft.current = dirty
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    if (dirty) window.addEventListener('beforeunload', leave)
    return () => {
      changedDraft.current = false
      window.removeEventListener('beforeunload', leave)
    }
  }, [dirty, changedDraft])
  function clear() {
    warn('')
    tell('')
  }
  function change(patch: Partial<Draft>, index = pos) {
    clear()
    back([...past.slice(-79), frame])
    forward([])
    set({ draft: { ...draft, ...patch }, pos: index })
  }
  function scene(patch: Partial<Scene>) {
    const replacement = { ...s, ...patch }
    mediaKeys.set(replacement, mediaKey)
    change({ scenes: scenes.map((item, i) => (i === pos ? replacement : item)) })
  }
  const applyMedia = useRef({ mediaKey, scene })
  applyMedia.current = { mediaKey, scene }
  function reorder(order: number[], index: number, append?: Scene) {
    const result = rearrange(scenes, order, append)
    change({ scenes: result.scenes }, index)
    if (result.reset)
      tell(
        'Часть переходов сброшена, чтобы исключить возврат назад или переход к удалённой сцене. Проверьте маршрут или отмените изменение.',
      )
  }
  function shift(step: number) {
    const order = indices.slice()
    order.splice(pos, 1)
    order.splice(pos + step, 0, pos)
    reorder(order, pos + step)
  }
  function setMode(mode: Scene['mode']) {
    if (mode === 'multiple')
      scene({
        mode,
        correct: 0,
        targets: undefined,
        answers: [0, 1],
        options: s.options.length === 2 ? [...s.options, ''] : s.options,
      })
    else
      scene({
        mode,
        correct: 0,
        answers: undefined,
        targets: mode === 'drag' ? s.options.map(() => '') : undefined,
      })
  }
  function toggleAnswer(i: number) {
    const selected = s.answers ?? []
    const answers = selected.includes(i)
      ? selected.filter((n) => n !== i)
      : [...selected, i].sort((a, b) => a - b)
    scene({ answers, correct: answers[0] ?? 0 })
  }
  function removeAnswer(i: number) {
    const answers = s.answers?.filter((n) => n !== i).map((n) => (n > i ? n - 1 : n))
    scene({
      answers,
      targets: s.targets?.filter((_, j) => j !== i),
      options: s.options.filter((_, j) => j !== i),
      correct: answers?.[0] ?? (s.correct === i ? 0 : s.correct > i ? s.correct - 1 : s.correct),
    })
  }
  function reset(data: Draft, source?: Created) {
    clear()
    setEditing(source)
    back([])
    forward([])
    const { title, scenes, topic, world, hero } = data
    set({ draft: data === templates[0] ? data : { title, scenes, topic, world, hero }, pos: 0 })
  }
  const discard = () => !mediaBusy && (!dirty || confirm('Отменить несохранённые изменения?'))
  function ready() {
    clear()
    if (!draft.title.trim() || (draft.topic && !draft.topic.trim())) {
      warn('Введите название урока. Тему можно оставить пустой.')
      return false
    }
    const invalid = scenes.findIndex((item, i) => !validScene(item, i, scenes.length))
    if (invalid >= 0) {
      set({ ...frame, pos: invalid })
      warn(
        'Сцена ' +
          (invalid + 1) +
          (scenes[invalid].photo && !scenes[invalid].alt?.trim()
            ? '. Добавьте описание фотографии.'
            : scenes[invalid].mode === 'drag'
              ? '. Заполните вопрос и каждую пару. Карточки и места должны быть без повторов.'
              : '. Проверьте вопрос и варианты ответа. Заполните все поля ответов без повторов.') +
          (scenes[invalid].mode === 'multiple'
            ? ' Отметьте хотя бы два правильных ответа и оставьте один неверный.'
            : ''),
      )
      return false
    }
    if (!validDraft(draft)) {
      warn('Проверьте название и тему урока.')
      return false
    }
    return true
  }
  async function sync(kind: 'load' | 'save' | 'delete', item?: Created) {
    if (pending.current || mediaBusy) return
    if (kind === 'save' && item && !dirty) return
    if (kind === 'save' && !ready()) return
    if (kind === 'delete' && !confirm('Удалить урок «' + item?.title + '» из личной библиотеки?')) return
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    lock(true)
    clear()
    try {
      const response = await fetch('/api/builder', {
        method: kind === 'load' ? 'GET' : 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
        },
        body:
          kind === 'load'
            ? undefined
            : JSON.stringify({
                kind,
                id: item?.id,
                version: item?.version,
                draft: kind === 'save' ? draft : undefined,
              }),
        signal,
      })
      if (signal.aborted) return
      if (response.status === 401 || response.status === 403) return expire()
      if (response.status === 409) {
        warn('Урок изменён в другой вкладке. Обновите список или сохраните копию.')
        return
      }
      if (!response.ok) throw Error()
      const result: Created[] = await response.json()
      if (signal.aborted) return
      list(result)
      if (kind === 'save') {
        const current = item
          ? result.find((row) => row.id === item.id)
          : result.find((row) => row.title === draft.title)
        if (current) reset(current, current)
        tell('Урок сохранён.')
      }
      if (kind === 'delete') {
        if (item?.id === editing?.id) reset(templates[0])
        tell('Урок удалён.')
      }
    } catch {
      if (!signal.aborted) warn('Не удалось выполнить действие. Проверьте поля и соединение.')
    } finally {
      if (!signal.aborted) {
        pending.current = null
        lock(false)
      }
    }
  }
  useEffect(() => {
    void sync('load')
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [])
  return (
    <section className="builder" aria-label="Конструктор уроков">
      <div className="row">
        <h2>
          <Layers />
          Конструктор уроков
        </h2>
        <div className="build-tools">
          {templates.map((t, i) => (
            <button
              key={i}
              disabled={busy || mediaBusy}
              onClick={() => {
                if (discard()) reset(t)
              }}
            >
              {i ? (
                t.title
              ) : (
                <>
                  <Plus size={17} /> Новый урок
                </>
              )}
            </button>
          ))}
        </div>
      </div>
      <p>
        Начните с пустого урока или выберите шаблон. На доске видны все тексты урока. Не указывайте
        личные данные.
      </p>
      <div className="build-grid">
        <fieldset disabled={busy} className="panel">
          <div className="row">
            <strong>{editing ? 'Редактирование · версия ' + editing.version : 'Новый урок'}</strong>
            <div className="build-tools">
              <button
                aria-label="Отменить изменение"
                disabled={mediaBusy || !past.length}
                onClick={() => {
                  clear()
                  forward([frame, ...future])
                  set(past.at(-1)!)
                  back(past.slice(0, -1))
                }}
              >
                <Undo2 />
              </button>
              <button
                aria-label="Повторить изменение"
                disabled={mediaBusy || !future.length}
                onClick={() => {
                  clear()
                  back([...past, frame])
                  set(future[0])
                  forward(future.slice(1))
                }}
              >
                <Redo2 />
              </button>
              <button
                disabled={mediaBusy}
                onClick={() => {
                  if (ready()) show(true)
                }}
              >
                <Eye size={18} />
                Предпросмотр
              </button>
            </div>
          </div>
          <div className="build-pair">
            <label>
              Название урока
              <input
                maxLength={80}
                value={draft.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </label>
            <label>
              Тема
              <input
                maxLength={60}
                value={draft.topic ?? ''}
                onChange={(e) => change({ topic: e.target.value || undefined })}
              />
            </label>
            <label>
              Мир
              <select
                value={draft.world ?? 'forest'}
                onChange={(e) => change({ world: e.target.value as Draft['world'] })}
              >
                {Object.entries(worlds).map(([v, name]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Герой
              <select
                value={draft.hero ?? 'none'}
                onChange={(e) => change({ hero: e.target.value as Draft['hero'] })}
              >
                {Object.entries(actors).map(([v, name]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="build-tools build-scenes">
            <strong>Сцены</strong>
            {scenes.map((v, i) => (
              <button
                key={i}
                aria-label={'Сцена ' + (i + 1)}
                disabled={mediaBusy}
                aria-pressed={i === pos}
                title={v.question}
                onClick={() => set({ ...frame, pos: i })}
              >
                {i + 1}
              </button>
            ))}
            <button
              disabled={mediaBusy || scenes.length >= 12}
              onClick={() => reorder(indices, scenes.length, blank())}
            >
              <Plus size={17} />
              Добавить сцену
            </button>
          </div>
          <div className="build-pair">
            <label>
              Задание
              <select
                value={s.mode ?? 'single'}
                onChange={(e) => setMode(e.target.value as Scene['mode'])}
              >
                <option value="single">Один ответ</option>
                <option value="order">По порядку</option>
                <option value="multiple">Несколько ответов</option>
                <option value="drag">Соединить пары</option>
              </select>
            </label>
            <label>
              Действие героя
              <select
                disabled={!draft.hero || draft.hero === 'none'}
                value={s.action ?? 'still'}
                onChange={(e) => scene({ action: e.target.value as Scene['action'] })}
              >
                {Object.entries(actions).map(([v, name]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <SetEditor scene={s} hero={draft.hero} world={draft.world} change={scene} key={'set-' + pos} />
          <label>
            Вопрос
            <input
              maxLength={180}
              value={s.question}
              onChange={(e) => scene({ question: e.target.value })}
            />
          </label>
          <small>
            {s.mode === 'drag'
              ? 'Слева введите карточку, справа её пару. Перед началом задания карточки перемешаются.'
              : s.mode === 'order'
                ? 'Введите ответы по порядку. В уроке карточки перемешаются.'
                : s.mode === 'multiple'
                  ? 'Отметьте два или три правильных ответа. Оставьте хотя бы один неверный.'
                  : 'Отметьте кружком правильный ответ. Можно добавить эмодзи.'}
          </small>
          <div className={s.mode === 'drag' ? 'build-matches' : 'build-pair'}>
            {s.options.map((option, i) => (
              <div className="build-option" key={i}>
                {s.mode === 'order' || s.mode === 'drag' ? (
                  <b>{i + 1}</b>
                ) : s.mode === 'multiple' ? (
                  <input
                    type="checkbox"
                    aria-label={'Правильный ответ ' + (i + 1)}
                    checked={s.answers?.includes(i) ?? false}
                    onChange={() => toggleAnswer(i)}
                  />
                ) : (
                  <input
                    aria-label={'Правильный ответ ' + (i + 1)}
                    type="radio"
                    name="correct"
                    checked={s.correct === i}
                    onChange={() => scene({ correct: i })}
                  />
                )}
                <input
                  aria-label={(s.mode === 'drag' ? 'Карточка ' : 'Ответ ') + (i + 1)}
                  placeholder={(s.mode === 'drag' ? 'Карточка ' : 'Ответ ') + (i + 1)}
                  maxLength={50}
                  value={option}
                  onChange={(e) =>
                    scene({ options: s.options.map((o, j) => (j === i ? e.target.value : o)) })
                  }
                />
                {s.mode === 'drag' && (
                  <>
                    <ArrowRight size={18} aria-hidden />
                    <input
                      maxLength={50}
                      aria-label={'Место ' + (i + 1)}
                      placeholder={'Место ' + (i + 1)}
                      value={s.targets?.[i] ?? ''}
                      onChange={(e) =>
                        scene({ targets: s.targets?.map((t, j) => (j === i ? e.target.value : t)) })
                      }
                    />
                  </>
                )}
                {s.options.length > (s.mode === 'multiple' ? 3 : 2) && (
                  <button aria-label={'Удалить ответ ' + (i + 1)} onClick={() => removeAnswer(i)}>
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {s.options.length < 4 && (
            <button
              className="back"
              onClick={() =>
                scene({
                  options: [...s.options, ''],
                  targets: s.targets ? [...s.targets, ''] : undefined,
                })
              }
            >
              <Plus size={17} />
              {s.mode === 'drag' ? 'Добавить пару' : 'Добавить ответ'}
            </button>
          )}
          <label>
            Подсказка
            <input
              maxLength={150}
              value={s.hint}
              placeholder="Если оставить пустым, покажем подходящий ответ"
              onChange={(e) => scene({ hint: e.target.value })}
            />
          </label>
          {pos < scenes.length - 1 && (
            <div className="build-branches">
              <strong>Куда перейти после верного ответа</strong>
              <div className="build-pair">
                {(['next', 'support'] as const).map((key) => (
                  <label key={key}>
                    {key === 'next' ? 'Самостоятельно' : 'После ошибки или подсказки'}
                    <select
                      aria-label={key === 'next' ? 'Самостоятельно' : 'После ошибки или подсказки'}
                      value={s[key] ?? ''}
                      onChange={(e) =>
                        scene({ [key]: e.target.value === '' ? undefined : Number(e.target.value) })
                      }
                    >
                      <option value="">{key === 'next' ? 'Следующая сцена' : 'Туда же'}</option>
                      {indices.slice(pos + 1).map((i) => (
                        <option key={i} value={i}>
                          {i + 1}. {scenes[i].question || 'Без вопроса'}
                        </option>
                      ))}
                      <option value={scenes.length}>Завершить урок</option>
                    </select>
                  </label>
                ))}
              </div>
              <small>
                Вторая ветка сработает, если ребёнок ошибся или нажал «Помоги мне». Переходы возможны
                только вперёд.
              </small>
            </div>
          )}
          {skipped.length > 0 && (
            <p className="build-skipped" role="status">
              Недоступные с начала урока сцены · {skipped.map((i) => i + 1).join(', ')}. Проверьте
              переходы.
            </p>
          )}
          <div className="build-tools">
            <button
              aria-label="Сдвинуть сцену влево"
              disabled={mediaBusy || !pos}
              onClick={() => shift(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Сдвинуть сцену вправо"
              disabled={mediaBusy || pos === scenes.length - 1}
              onClick={() => shift(1)}
            >
              <ArrowRight />
            </button>
            <button
              disabled={mediaBusy || scenes.length >= 12}
              onClick={() => reorder(indices, scenes.length, s)}
            >
              <Copy size={17} />
              Копировать сцену
            </button>
            <button
              disabled={mediaBusy || scenes.length === 1}
              onClick={() =>
                reorder(
                  indices.filter((i) => i !== pos),
                  Math.max(0, pos - 1),
                )
              }
            >
              <Trash2 size={17} />
              Удалить сцену
            </button>
          </div>
          <SceneMedia
            key={mediaKey}
            scene={s}
            suspended={preview || busy}
            onBusy={setMediaBusy}
            change={(patch) => {
              if (applyMedia.current.mediaKey === mediaKey) applyMedia.current.scene(patch)
            }}
          />
          {error && <p role="alert">{error}</p>}
          {notice && (
            <p role="status" className="success">
              {notice}
            </p>
          )}
          <div className="row build-save">
            {editing && (
              <button className="back" disabled={mediaBusy} onClick={() => void sync('save')}>
                Сохранить копию
              </button>
            )}
            <button
              className="primary"
              disabled={mediaBusy || (!!editing && !dirty)}
              onClick={() => void sync('save', editing)}
            >
              <Save size={18} />
              Сохранить урок
            </button>
          </div>
        </fieldset>
        <aside className="panel">
          <strong>
            <BookOpen size={20} /> Мои уроки · {items.length}
          </strong>
          <p>
            Выберите урок для доски или домашнего задания. Уже выданные задания сохранят свою версию.
          </p>
          <button className="back" disabled={busy || mediaBusy} onClick={() => void sync('load')}>
            Обновить список
          </button>
          {editing &&
            (dirty ? (
              <small>Сохраните изменения, чтобы открыть историю версий.</small>
            ) : (
              <History
                key={editing.id + '-' + editing.version}
                session={session}
                lesson={editing}
                expire={expire}
                restored={(rows) => {
                  if (activeEditor.current !== editing || pending.current) return
                  const current = rows.find((v) => v.id === editing.id)
                  list(rows)
                  if (current) reset(current, current)
                  tell('Версия урока восстановлена.')
                }}
              />
            ))}
          {items.map((row) => (
            <div key={row.id} className="build-item">
              <strong>{row.title}</strong>
              <small>
                Сцен · {row.scenes.length} · версия {row.version}
              </small>
              <button
                className="primary"
                disabled={busy || mediaBusy}
                onClick={() => {
                  if (discard()) select(row)
                }}
              >
                Выбрать урок
              </button>
              <div className="build-tools">
                <button
                  disabled={busy || mediaBusy}
                  onClick={() => {
                    if (discard()) reset(row, row)
                  }}
                >
                  Изменить
                </button>
                <button
                  disabled={busy || mediaBusy}
                  aria-label="Копировать урок"
                  onClick={() => {
                    if (discard()) reset({ ...row, title: 'Копия · ' + row.title.slice(0, 72) })
                  }}
                >
                  <Copy size={17} />
                </button>
                <button
                  disabled={busy || mediaBusy}
                  aria-label="Удалить урок"
                  onClick={() => void sync('delete', row)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </aside>
      </div>
      {preview && createPortal(<Preview draft={draft} close={() => show(false)} />, document.body)}
    </section>
  )
}
