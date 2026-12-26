import { AttachmentPicker, DownloadFile, readAttachments } from './Attachments'
import { useState } from 'react'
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
  busy: boolean
  school: boolean
  context?: string
  schoolId?: number
  submit: (kind: Kind, body: string, options: DiaryOptions) => Promise<boolean>
}

export function Diary({ list, busy, school, context, schoolId, submit }: Props) {
  const [query, search] = useState('')
  const [filter, select] = useState('')
  const [draft, compose] = useState<{ id: number; edit: boolean }>()
  const threads = new Map<number, Entry[]>()
  const lookup = new Map(list.map((entry) => [entry.id, entry]))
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
        (!filter || group[0].category === filter) &&
        group.some((e) => e.body.toLowerCase().includes(query.toLowerCase().trim())),
    )
  return (
    <div className="panel feed diary">
      {school && (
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
          <p>Здесь появятся записи и результаты занятий.</p>
        </div>
      )}
      {!!list.length && !groups.length && <p role="status">Таких записей нет.</p>}
      {groups.map((group) => (
        <div className="diary-thread" key={group[0].id}>
          {group.map((e) => (
            <article key={e.id} className={e.replyTo ? 'diary-answer' : ''}>
              <small>
                {roles[e.role]} · {date(e.created)}
              </small>
              {school && (
                <div className="diary-tags">
                  {e.category && <span>{categories[e.category]}</span>}
                  {e.visibility === 'staff' && <b>Только сотрудники</b>}
                </div>
              )}
              <strong>
                <EntryStamp kind={e.kind} />
                {e.replyTo ? 'Ответ' : labels[e.kind]}
              </strong>
              {e.replyTo && <blockquote>{lookup.get(e.replyTo)?.body.slice(0, 100)}</blockquote>}
              <div>{e.body}</div>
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
              {school &&
                (draft?.id === e.id ? (
                  <form
                    key={e.id}
                    onSubmit={async (event) => {
                      event.preventDefault()
                      const body = String(new FormData(event.currentTarget).get('body')).trim()
                      const attachments = draft.edit ? [] : await readAttachments(event.currentTarget)
                      if (
                        attachments &&
                        body &&
                        (await submit(
                          draft.edit ? e.kind : 'reply',
                          body,
                          draft.edit ? { editId: e.id } : { replyTo: e.id, attachments },
                        ))
                      )
                        compose(undefined)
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
                      aria-label={draft.edit ? 'Исправленный текст' : 'Текст ответа'}
                      required
                      maxLength={1000}
                      defaultValue={draft.edit ? e.body : ''}
                    />
                    {!draft.edit && <AttachmentPicker disabled={busy} />}
                    <div className="row">
                      <button
                        disabled={busy}
                        className="back"
                        type="button"
                        onClick={() => compose(undefined)}
                      >
                        Отмена
                      </button>
                      <button disabled={busy} className="primary">
                        {draft.edit ? 'Сохранить изменения' : 'Отправить ответ'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="diary-actions">
                    <button
                      disabled={busy || !!draft}
                      className="back"
                      onClick={() => compose({ id: e.id, edit: false })}
                    >
                      Ответить
                    </button>
                    {e.mine && ['note', 'reply', 'tip'].includes(e.kind) && (
                      <button
                        disabled={busy || !!draft}
                        className="back"
                        onClick={() => compose({ id: e.id, edit: true })}
                      >
                        Изменить
                      </button>
                    )}
                  </div>
                ))}
            </article>
          ))}
        </div>
      ))}
    </div>
  )
}
