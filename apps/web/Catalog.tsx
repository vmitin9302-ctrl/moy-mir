import Exchange from './Exchange'
import { photoUrl, wave } from '../../packages/lesson-engine/personal'
import { useLayoutEffect, useRef, useState } from 'react'
import type { SchoolSession } from '../../packages/contracts'
import type { Created, Review } from '../../packages/contracts/builder'
const names = {
  draft: 'Черновик',
  pending: 'На проверке',
  published: 'Опубликован',
  returned: 'Возвращён',
}
export default function Catalog({
  session,
  expire,
  select,
}: {
  session: SchoolSession
  expire: () => void
  select?: (lesson: Created) => void
}) {
  const [items, list] = useState<Review[]>([])
  const [busy, lock] = useState(true)
  const [error, warn] = useState('')
  const pending = useRef<AbortController | null>(null)
  const refreshQueued = useRef(false)
  async function sync(kind?: string, item?: Review) {
    if (pending.current) {
      if (!kind) refreshQueued.current = true
      return
    }
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    lock(true)
    warn('')
    try {
      const r = await fetch('/api/catalog', {
        signal,
        method: kind ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Context': session.context,
          'X-School': String(session.profile.schoolId),
        },
        body: kind ? JSON.stringify({ kind, id: item?.id, version: item?.version }) : undefined,
      })
      if (signal.aborted) return
      if (r.status === 401 || r.status === 403) return expire()
      if (!r.ok) throw Error()
      const rows = await r.json()
      if (!signal.aborted) list(rows)
    } catch {
      if (!signal.aborted) warn('Не удалось обновить список. Проверьте подключение и версию урока.')
    } finally {
      if (pending.current === controller) {
        pending.current = null
        if (refreshQueued.current) {
          refreshQueued.current = false
          void sync()
        } else lock(false)
      }
    }
  }
  useLayoutEffect(() => {
    void sync()
    return () => {
      pending.current?.abort()
      pending.current = null
      refreshQueued.current = false
    }
  }, [session.context])
  return (
    <section className="lesson-catalog">
      <h2>Школьная библиотека</h2>
      <p>
        {select
          ? 'Здесь видны ваши материалы и опубликованные уроки школы. Редактирование в конструкторе снимает урок с публикации.'
          : 'Проверьте содержание, подсказки и ответы. Публикация открывает урок учителям вашей школы.'}{' '}
        Не включайте данные учеников.
      </p>
      {select && <Exchange session={session} expire={expire} lessons={items} refresh={() => sync()} />}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} onClick={() => sync()}>
        Обновить список
      </button>
      {!busy && !items.length && (
        <p>{select ? 'Создайте первый урок в конструкторе.' : 'Пока нет материалов для проверки.'}</p>
      )}
      {items.map((item) => (
        <article className="panel" style={{ marginTop: 16, overflowWrap: 'anywhere' }} key={item.id}>
          <span className="over">
            {item.mine ? 'Мой урок · ' : ''}
            {names[item.state]} · версия {item.version}
          </span>
          <h3>{item.title}</h3>
          <details>
            <summary>Задания и ответы · {item.scenes.length}</summary>
            <p>{item.topic}</p>
            <ol>
              {item.scenes.map((s, i) => (
                <li key={i}>
                  <strong>{s.question}</strong>
                  {s.photo && (
                    <figure>
                      <img
                        style={{ maxWidth: '100%', maxHeight: 220 }}
                        src={photoUrl(s.photo)}
                        alt={s.alt}
                      />
                      <figcaption>{s.alt}</figcaption>
                    </figure>
                  )}
                  {s.pcm && (
                    <audio
                      style={{ display: 'block', maxWidth: '100%' }}
                      controls
                      preload="none"
                      aria-label={'Озвучка сцены ' + (i + 1)}
                      src={wave(s.pcm)}
                    />
                  )}
                  <p>
                    {s.mode === 'order' ? 'Порядок ответа' : 'Варианты'} ·{' '}
                    {s.options.join(s.mode === 'order' ? ' → ' : ' / ')}
                  </p>
                  {s.mode === 'drag' ? (
                    <p>Пары · {s.options.map((v, k) => v + ' → ' + s.targets?.[k]).join(', ')}</p>
                  ) : s.mode === 'multiple' ? (
                    <p>Ответы · {s.answers?.map((k) => s.options[k]).join(', ')}</p>
                  ) : (
                    s.mode !== 'order' && <p>Ответ · {s.options[s.correct]}</p>
                  )}
                  {s.next !== undefined && (
                    <p>Переход · {s.next === item.scenes.length ? 'Завершить' : s.next + 1}</p>
                  )}
                  {s.support !== undefined && (
                    <p>
                      После подсказки или ошибки ·{' '}
                      {s.support === item.scenes.length ? 'Завершить' : s.support + 1}
                    </p>
                  )}
                  {s.hint && <p>Подсказка · {s.hint}</p>}
                </li>
              ))}
            </ol>
          </details>
          <div className="row" style={{ marginTop: 16 }}>
            {select && (
              <button disabled={busy} className="primary" onClick={() => select(item)}>
                Выбрать для занятия
              </button>
            )}
            {item.mine && ['draft', 'returned'].includes(item.state) && (
              <button disabled={busy} onClick={() => sync('submit', item)}>
                Отправить на проверку
              </button>
            )}
            {!select && item.state === 'pending' && (
              <button className="primary" disabled={busy} onClick={() => sync('approve', item)}>
                Опубликовать в школе
              </button>
            )}
            {!select && (
              <button disabled={busy} onClick={() => sync('return', item)}>
                {item.state === 'pending' ? 'Вернуть автору' : 'Снять с публикации'}
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  )
}
