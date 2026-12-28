import { NotebookPen, Send, LockKeyhole, UsersRound } from 'lucide-react'
import type { Category, Role } from '../../packages/contracts'
import { AttachmentPicker } from './Attachments'
import { categoryOptions } from './Diary'

export type NoteDraft = {
  text: string
  help: string
  category: Category
  visibility: 'staff' | 'family'
  needsFile?: boolean
}

const hints: Partial<Record<Role, string>> = {
  teacher: 'Что получилось на уроке? Что попробовать дома?',
  parent: 'Что получилось дома? Что было трудно?',
  expert: 'Предложите одно действие и подскажите, как помочь ребёнку.',
  psychologist: 'Как поддержать ребёнка в знакомой ситуации?',
}

export function DiaryNote({
  role,
  school,
  busy,
  note,
  change,
  template,
}: {
  role: Role
  school: boolean
  busy: boolean
  note: NoteDraft
  change: (value: Partial<NoteDraft>) => void
  template: string
}) {
  const teacher = role === 'teacher',
    home = role === 'parent'
  const staff = note.visibility === 'staff'
  return (
    <>
      <h2>
        <NotebookPen aria-hidden />
        {teacher ? 'Новая запись' : home ? 'Наблюдение дома' : 'Рекомендация'}
      </h2>
      <div className="note-audience" data-staff={staff}>
        {staff ? <LockKeyhole size={17} aria-hidden /> : <UsersRound size={17} aria-hidden />}
        {school && !home ? (
          <select
            name="visibility"
            aria-label="Видимость"
            disabled={busy}
            value={note.visibility}
            onChange={(e) => change({ visibility: e.target.value === 'staff' ? 'staff' : 'family' })}
          >
            <option value="family">Семья и сотрудники</option>
            <option value="staff">Только сотрудники</option>
          </select>
        ) : school ? (
          'Видно семье и сотрудникам школы'
        ) : (
          'Общий учебный дневник'
        )}
      </div>
      {!teacher && !home && school && <small>Личные наблюдения сохраняйте в разделе «Практика».</small>}
      <textarea
        aria-label="Текст записи"
        disabled={busy}
        maxLength={900}
        placeholder={hints[role] ?? hints.expert}
        value={note.text}
        onChange={(e) => change({ text: e.target.value })}
      />
      {(school || teacher) && (
        <div className="note-options">
          {school && (
            <label>
              Категория
              <select
                name="category"
                disabled={busy}
                value={note.category}
                onChange={(e) => change({ category: e.target.value as Category })}
              >
                {categoryOptions}
              </select>
            </label>
          )}
          {teacher && (
            <label>
              Уровень помощи
              <select
                disabled={busy}
                value={note.help}
                onChange={(e) => change({ help: e.target.value })}
              >
                <option value="">Не указывать</option>
                {['Самостоятельно', 'С подсказкой', 'Вместе со взрослым'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {school && <AttachmentPicker disabled={busy} compact />}
      {note.needsFile && (
        <p role="status">
          После перехода прикрепите файлы заново.
          <button type="button" className="back" onClick={() => change({ needsFile: false })}>
            Продолжить без файлов
          </button>
        </p>
      )}
      <div className="row">
        {!note.text && template && (
          <button
            type="button"
            disabled={busy}
            className="back"
            onClick={() => change({ text: template })}
          >
            Вставить шаблон
          </button>
        )}
        <button disabled={!note.text.trim() || busy || note.needsFile} className="primary">
          <Send size={17} aria-hidden />
          Сохранить
        </button>
      </div>
    </>
  )
}
