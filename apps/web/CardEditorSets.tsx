import { useState, useEffect, useRef } from 'react'
import { Check, Layers3 } from 'lucide-react'
import { cardCommand } from './cardMedia'
import {
  byId,
  dictionary,
  findCards,
  groupNames,
  emptySelection,
  type Picture,
  type Selection,
} from '../../packages/contracts/communication'
import { AACPicture } from '../../packages/lesson-engine/AACPicture'
import { demoSets } from '../../packages/lesson-engine/personal'
import type { SchoolSession } from '../../packages/contracts'

type Props = { session?: SchoolSession; child: number; storage: string; expire?: () => void }
export default function CardEditorSets({ session, child, storage, expire }: Props) {
  const [loaded, load] = useState<Selection>()
  const [chosen, pick] = useState(0)
  const [groups, replace] = useState<string[][]>(() => emptySelection().groups)
  const [topic, choose] = useState<string>(dictionary[0].id)
  const [query, search] = useState('')
  const [busy, lock] = useState(false)
  const [error, warn] = useState('')
  const [notice, saved] = useState(false)
  const current = groups[chosen]
  const dirty = !!loaded && loaded.groups !== groups
  const currentRequest = useRef<AbortController | null>(null)
  async function sync(write: boolean) {
    if (currentRequest.current) return
    const controller = new AbortController()
    currentRequest.current = controller
    const { signal } = controller
    lock(true)
    warn('')
    saved(false)
    try {
      const next = session
        ? await cardCommand<Selection>(
            session,
            child,
            write ? { kind: 'saveSets', version: loaded?.version, groups } : { kind: 'sets' },
            signal,
          )
        : {
            version: 0,
            groups: write ? groups : (demoSets.get(storage) ?? emptySelection().groups),
          }
      if (signal?.aborted) return
      if (write && !session) demoSets.set(storage, groups)
      load(next)
      replace(next.groups)
      saved(write)
    } catch (e) {
      if (signal?.aborted) return
      if (e === 401 || e === 403) expire?.()
      else
        warn(
          e === 409
            ? 'Набор изменён в другом окне. Обновите и повторите выбор.'
            : 'Не удалось получить или сохранить наборы. Проверьте подключение.',
        )
    } finally {
      if (currentRequest.current === controller) {
        currentRequest.current = null
        lock(false)
      }
    }
  }
  useEffect(() => {
    void sync(false)
    return () => {
      currentRequest.current?.abort()
      currentRequest.current = null
    }
  }, [storage, session?.context, session?.profile.schoolId, child])
  function toggle(id: string) {
    const next = current.includes(id) ? current.filter((k) => k !== id) : [...current, id]
    if (next.length > 24) return
    replace(groups.map((rows, i) => (i === chosen ? next : rows)))
    saved(false)
  }
  const visible = query.trim()
    ? findCards('', query)
    : topic
      ? findCards(topic, '')
      : current.flatMap((id) => byId.get(id) ?? [])
  function tile(card: Picture) {
    const active = current.includes(card.id)
    return (
      <button
        key={card.id}
        type="button"
        aria-pressed={active}
        onClick={() => toggle(card.id)}
        disabled={busy || !loaded || (!active && current.length >= 24)}
      >
        <AACPicture card={card} />
        {card.text}
        {active && <Check size={17} aria-hidden />}
      </button>
    )
  }
  return (
    <details className="panel card-sets">
      <summary>
        <Layers3 size={20} /> Индивидуальные наборы · выбрано {groups.flat().length}
      </summary>
      <p>
        Выберите набор и добавьте до 24 карточек из словаря. Повторное нажатие убирает карточку. После
        сохранения набор появится в разделе «Карточки общения» → «Мои наборы». Помощь и полный словарь
        остаются доступны.
      </p>
      <div className="switch">
        {groupNames.map((label, i) => (
          <button type="button" aria-pressed={chosen === i} key={label} onClick={() => pick(i)}>
            {label} · {groups[i].length}
          </button>
        ))}
      </div>
      <div className="card-sets-filter">
        <label>
          Тема словаря
          <select
            value={topic}
            onChange={(e) => {
              search('')
              choose(e.target.value)
            }}
          >
            <option value="">Только выбранные</option>
            {dictionary.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Найти во всех темах
          <input
            type="search"
            placeholder="Слово или фраза"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div key={chosen + ':' + topic + ':' + query} className="card-set-grid">
        {visible.map(tile)}
      </div>
      {!visible.length && (
        <p>{query ? 'Карточек не найдено.' : 'Набор пока пуст. Выберите тему или найдите карточку.'}</p>
      )}
      {current.length === 24 && <p>Набор заполнен. Уберите карточку, чтобы добавить другую.</p>}
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status" className="success">
          {session ? 'Наборы сохранены.' : 'Наборы доступны до перезагрузки страницы.'}
        </p>
      )}
      {busy && <p role="status">Обновляем наборы…</p>}
      <div className="row">
        <button
          type="button"
          disabled={busy || !dirty}
          className="primary"
          onClick={() => void sync(true)}
        >
          Сохранить наборы
        </button>
        <button
          type="button"
          disabled={busy}
          className="back"
          onClick={() => {
            if (!dirty || confirm('Сбросить несохранённый выбор?')) void sync(false)
          }}
        >
          Обновить наборы
        </button>
      </div>
    </details>
  )
}
