import { AttachmentPicker, DownloadFile, readAttachments } from './Attachments'
import { useEffect, useRef, useState } from 'react'
import { library } from '../../content/lessons/library'
import { categories, roles, type DiaryOptions, type Entry, type Kind } from '../../packages/contracts'
import './diary.css'
import { LessonMini } from './Studio'
import { BookOpenCheck, House, NotebookPen, CheckCheck, Lightbulb, MessageCircle } from 'lucide-react'
const stamps = {
  school: BookOpenCheck,
  task: House,
  note: NotebookPen,
  result: CheckCheck,
  tip: Lightbulb,
  reply: MessageCircle,
}
function EntryStamp({ kind }: { kind: Kind }) {
  const Icon = stamps[kind]
  return (
    <span className={'entry-stamp stamp-' + kind} aria-hidden>
      <Icon size={18} />
    </span>
  )
}

const labels = {
  school: 'Урок в классе',
  task: 'Домашнее задание',
  note: 'Запись в дневнике',
  result: 'Занятие дома · выполнено',
  tip: 'Рекомендация',
  reply: 'Наблюдение дома',
}
const date = (timestamp: number) =>
  new Date(timestamp).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
export const categoryOptions = Object.entries(categories).map(([id, label]) => (
  <option key={id} value={id}>
    {label}
  </option>
))

type Props = {
  list: Entry[]
  focusEntry?: number
  busy: boolean
  school: boolean
  context?: string
  schoolId?: number
  selectedTask?: { title: string; lesson: string; customId?: number; customVersion?: number }
  submit: (kind: Kind, body: string, options: DiaryOptions) => Promise<boolean>
}

type Draft = { id: number } & (
  | { mode: 'edit'; revision: number }
  | { mode: 'reply' | 'revise' | 'cancel' }
)

function AssignmentEditor({
  entry,
  selected,
  busy,
  cancel,
  close,
  submit,
}: {
  entry: Entry
  selected: Props['selectedTask']
  busy: boolean
  cancel: boolean
  close: () => void
  submit: Props['submit']
}) {
  const sending = useRef(false)
  const [body, write] = useState(entry.body)
  const [replacement, replace] = useState<{ selection: string; body: string }>()
  const lesson = entry.lesson ?? 'harvest'
  const current = entry.custom?.title ?? library.find((item) => item.id === lesson)?.title
  const different =
    selected &&
    (lesson !== selected.lesson ||
      (lesson === 'custom' &&
        (entry.custom?.id !== selected.customId || entry.custom?.version !== selected.customVersion)))
  const choice = JSON.stringify(selected)
  // A change in the library cannot silently switch an already confirmed replacement.
  const switching = !!different && replacement?.selection === choice
  const text = switching ? replacement.body : body
  const unchanged = !switching && text.trim() === entry.body
  return (
    <form
      className="task-editor"
      onSubmit={async (event) => {
        event.preventDefault()
        if (busy || sending.current || (!cancel && (unchanged || !text.trim()))) return
        sending.current = true
        try {
          if (
            await submit('task', cancel ? 'Задание отменено' : text.trim(), {
              editId: entry.id,
              taskAction: cancel ? 'cancel' : switching ? 'replace' : 'revise',
            })
          )
            close()
        } finally {
          sending.current = false
        }
      }}
    >
      {cancel ? (
        <p>
          Отменить задание «{current}» для этого ученика? Семья увидит отмену. Прежние результаты
          сохранятся.
        </p>
      ) : (
        <>
          <div>Выдан урок «{current}».</div>
          {different ? (
            <label className="task-replacement">
              <input
                type="checkbox"
                checked={switching}
                disabled={busy}
                onChange={(event) =>
                  replace(event.target.checked ? { selection: choice, body: selected.title } : undefined)
                }
              />
              Заменить урок на «{selected.title}»
            </label>
          ) : (
            <small>Чтобы заменить урок, выберите другой в библиотеке.</small>
          )}
          <label>
            Текст задания
            <textarea
              autoFocus
              maxLength={1000}
              required
              disabled={busy}
              value={text}
              onChange={(event) =>
                switching
                  ? replace({ selection: choice, body: event.target.value })
                  : write(event.target.value)
              }
            />
          </label>
          <small>
            Только для этого ученика. Семья увидит новую версию. Если урок уже начат, его придётся начать
            заново.
          </small>
        </>
      )}
      <div className="row">
        <button type="button" className="back" onClick={close} disabled={busy}>
          {cancel ? 'Оставить задание' : 'Отмена'}
        </button>
        <button className="primary" disabled={busy || (!cancel && (unchanged || !text.trim()))}>
          {cancel ? 'Подтвердить отмену' : 'Сохранить задание'}
        </button>
      </div>
    </form>
  )
}

export function Diary({
  list,
  busy,
  school,
  context,
  schoolId,
  submit,
  selectedTask,
  focusEntry,
}: Props) {
  const notice = useRef<HTMLElement>(null)
  const focused = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (busy || !focusEntry || focused.current === focusEntry || !notice.current) return
    focused.current = focusEntry
    notice.current.focus({ preventScroll: true })
    notice.current.scrollIntoView({ block: 'center' })
  }, [busy, focusEntry, list])
  const [query, search] = useState('')
  const [filter, select] = useState('')
  const lookup = new Map(list.map((entry) => [entry.id, entry]))
  const [editor, compose] = useState<Draft>()
  const draft = editor && lookup.has(editor.id) ? editor : undefined
  const changed =
    draft?.mode === 'edit' && draft.revision !== (lookup.get(draft.id)?.history?.length ?? 0)
  const sending = useRef(false)
  const [reading, read] = useState(false)
  const waiting = busy || reading
  const completed = new Set(list.filter((e) => e.kind === 'result').map((e) => e.assignment))
  const replaced = new Set(list.map((e) => e.replaces))
  const threads = new Map<number, Entry[]>()
  // References only target older entries. A flat thread keeps long discussions readable on phones.
  for (const entry of list.slice().reverse()) {
    const parent = entry.replyTo && threads.get(entry.replyTo)
    if (parent) {
      parent.push(entry)
      threads.set(entry.id, parent)
    } else threads.set(entry.id, [entry])
  }
  const groups = [...new Set(threads.values())]
    .sort((a, b) => b[b.length - 1].id - a[a.length - 1].id)
    .filter(
      (group) =>
        (draft && group.some((e) => e.id === draft.id)) ||
        ((!filter || group[0].category === filter) &&
          group.some((e) => e.body.toLowerCase().includes(query.toLowerCase().trim()))),
    )
  return (
    <div className="feed diary">
      {school && list.length > 0 && (
        <div className="diary-search">
          <input
            type="search"
            disabled={!!draft}
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label="Поиск по записям"
            placeholder="Найти запись"
          />
          <select
            aria-label="Фильтр по категории"
            disabled={!!draft}
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Все категории</option>
            {categoryOptions}
          </select>
        </div>
      )}
      {!list.length && (
        <div className="diary-empty">
          <LessonMini id="custom" />
          <strong>Пока нет записей</strong>
          <p>Здесь будут задания, результаты и рекомендации. Ответы сохранятся под каждой записью.</p>
        </div>
      )}
      {!!list.length && !groups.length && <p role="status">Таких записей нет.</p>}
      {groups.map((group) => (
        <div className="diary-thread" key={group[0].id}>
          {group.map((e, index) => (
            <article
              key={e.id}
              ref={focusEntry === e.id ? notice : undefined}
              tabIndex={-1}
              className={e.replyTo ? 'diary-answer' : ''}
            >
              <small>
                {roles[e.role]} · {date(e.created)}
              </small>
              {school && (
                <div className="diary-tags">
                  {!e.replyTo &&
                    e.category &&
                    !(e.kind === 'tip' && e.category === 'advice') &&
                    !(e.kind === 'task' && e.category === 'home') && (
                      <span>{categories[e.category]}</span>
                    )}
                  {e.visibility === 'staff' && <b>Только сотрудники</b>}
                  {e.kind === 'task' &&
                    (e.cancelled ? (
                      <b>{replaced.has(e.id) ? 'Прежняя версия' : 'Задание отменено'}</b>
                    ) : completed.has(e.id) ? (
                      <span>Выполнено</span>
                    ) : (
                      e.replaces && <span>Задание изменено</span>
                    ))}
                </div>
              )}
              <strong>
                <EntryStamp kind={e.kind} />
                {e.replyTo ? 'Ответ' : labels[e.kind]}
              </strong>
              {e.replyTo && group[index - 1]?.id !== e.replyTo && (
                <blockquote>{lookup.get(e.replyTo)?.body.slice(0, 100)}</blockquote>
              )}
              <div>{e.body}</div>
              {e.cancelledAt && (
                <small>
                  {replaced.has(e.id) ? 'Заменено' : 'Отменено'} · {date(e.cancelledAt)}
                </small>
              )}
              {context &&
                e.attachments?.map((file) => (
                  <DownloadFile key={file.id} file={file} context={context} schoolId={schoolId} />
                ))}
              {!!e.history?.length && (
                <details>
                  <summary>История изменений ({e.history.length})</summary>
                  {e.history.map((version, i) => (
                    <div key={i}>
                      <small>{date(version.created)}</small>
                      <div>{version.body}</div>
                    </div>
                  ))}
                </details>
              )}
              {draft?.id === e.id && (draft.mode === 'cancel' || draft.mode === 'revise') ? (
                e.cancelled || completed.has(e.id) ? (
                  <div role="status">
                    Задание уже закрыто.
                    <button className="back" onClick={() => compose(undefined)}>
                      Закрыть
                    </button>
                  </div>
                ) : (
                  <AssignmentEditor
                    entry={e}
                    selected={selectedTask}
                    busy={waiting}
                    cancel={draft.mode === 'cancel'}
                    submit={submit}
                    close={() => compose(undefined)}
                  />
                )
              ) : draft?.id === e.id ? (
                <form
                  key={e.id}
                  onSubmit={async (event) => {
                    event.preventDefault()
                    if (waiting || sending.current || changed) return
                    const form = event.currentTarget
                    const body = String(new FormData(form).get('body')).trim()
                    const editing = draft.mode === 'edit'
                    if (!body) return
                    sending.current = true
                    read(true)
                    try {
                      const attachments = editing ? [] : await readAttachments(form)
                      if (!form.isConnected || !attachments) return
                      if (
                        await submit(
                          editing ? e.kind : 'reply',
                          body,
                          editing
                            ? { editId: e.id, expectedRevision: draft.revision }
                            : { replyTo: e.id, attachments },
                        )
                      )
                        compose(undefined)
                    } finally {
                      sending.current = false
                      read(false)
                    }
                  }}
                >
                  <textarea
                    autoFocus
                    name="body"
                    onChange={(event) =>
                      event.currentTarget.setCustomValidity(
                        event.currentTarget.value.trim() ? '' : 'Введите текст записи.',
                      )
                    }
                    aria-label={draft.mode === 'edit' ? 'Исправленный текст' : 'Текст ответа'}
                    disabled={waiting}
                    required
                    maxLength={1000}
                    defaultValue={draft.mode === 'edit' ? e.body : ''}
                  />
                  {draft.mode === 'reply' && school && (
                    <>
                      <small>
                        {e.visibility === 'staff'
                          ? 'Ответ увидят только сотрудники'
                          : 'Ответ увидят семья и сотрудники'}
                      </small>
                      <AttachmentPicker disabled={waiting} compact />
                    </>
                  )}
                  {changed && (
                    <p role="alert">
                      В дневнике уже другая версия. Скопируйте нужный текст из черновика и откройте
                      запись заново.
                    </p>
                  )}
                  <div className="row">
                    <button
                      disabled={busy}
                      className="back"
                      type="button"
                      onClick={() => compose(undefined)}
                    >
                      Отмена
                    </button>
                    <button disabled={waiting || changed} className="primary">
                      {draft.mode === 'edit' ? 'Сохранить изменения' : 'Отправить ответ'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="diary-actions">
                  {index === group.length - 1 && (
                    <button
                      disabled={waiting || !!draft}
                      className="back"
                      onClick={() => compose({ id: e.id, mode: 'reply' })}
                    >
                      Ответить
                    </button>
                  )}
                  {e.mine && ['note', 'reply', 'tip'].includes(e.kind) && (
                    <button
                      disabled={waiting || !!draft}
                      className="back"
                      onClick={() =>
                        compose({ id: e.id, mode: 'edit', revision: e.history?.length ?? 0 })
                      }
                    >
                      Изменить
                    </button>
                  )}
                  {selectedTask &&
                    e.mine &&
                    e.kind === 'task' &&
                    !e.cancelled &&
                    !completed.has(e.id) && (
                      <>
                        <button
                          className="back"
                          disabled={waiting || !!draft}
                          onClick={() => compose({ id: e.id, mode: 'revise' })}
                        >
                          Изменить задание
                        </button>
                        <button
                          className="back"
                          disabled={waiting || !!draft}
                          onClick={() => compose({ id: e.id, mode: 'cancel' })}
                        >
                          Отменить задание
                        </button>
                      </>
                    )}
                </div>
              )}
            </article>
          ))}
        </div>
      ))}
    </div>
  )
}
