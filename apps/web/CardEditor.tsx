import { useEffect, useRef, useState } from 'react'
import { Camera, Mic, Square, Volume2, BookHeart } from 'lucide-react'
import type { SchoolSession, Pupil } from '../../packages/contracts'
import { photoUrl, wave, type PersonalCard } from '../../packages/lesson-engine/personal'
import { personalCards, photograph, samples } from './cardMedia'
import './card-editor.css'
import CardEditorSets from './CardEditorSets'

type Props = {
  storage: string
  session?: SchoolSession
  pupil: Pupil
  demo: PersonalCard[]
  saveDemo: (items: PersonalCard[]) => void
  expire?: () => void
}
type Form = Omit<PersonalCard, 'id' | 'version'> & { id?: number; version?: number }
const empty: Form = { phrase: '', photo: null, pcm: null }
export default function CardEditor({ session, pupil, demo, storage, saveDemo, expire }: Props) {
  const [items, list] = useState<PersonalCard[]>(demo)
  const [form, edit] = useState<Form>(empty)
  const [error, warn] = useState('')
  const [notice, tell] = useState('')
  const [busy, lock] = useState(!!session)
  const [recording, record] = useState(false)
  const [seconds, tick] = useState(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const clock = useRef<number | undefined>(undefined)
  const root = useRef<HTMLElement>(null)
  const active = useRef(true)
  const { phrase, photo, pcm } = form
  const ready = !!phrase.trim() && !busy && !recording
  const preview = useRef<HTMLAudioElement>(null)
  function stop() {
    window.clearInterval(clock.current)
    const rec = recorder.current
    if (rec && rec.state !== 'inactive') rec.stop()
    rec?.stream.getTracks().forEach((t) => t.stop())
  }
  useEffect(() => {
    active.current = true
    if (session) void sync('list')
    const panel = root.current?.closest('details')
    const hide = () => {
      if (document.hidden || panel?.open === false) {
        stop()
        preview.current?.pause()
      }
    }
    panel?.addEventListener('toggle', hide)
    document.addEventListener('visibilitychange', hide)
    return () => {
      active.current = false
      stop()
      panel?.removeEventListener('toggle', hide)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  async function sync(kind: 'list' | 'save' | 'delete', target: Form = form) {
    if (
      kind === 'delete' &&
      !confirm('Удалить карточку «' + target.phrase + '» вместе с фото и записью?')
    )
      return
    lock(true)
    warn('')
    tell('')
    try {
      let rows = items
      if (session)
        rows = await personalCards(
          session,
          pupil.child,
          kind === 'save' ? { kind, ...target } : { kind, id: target.id, version: target.version },
        )
      else {
        rows = items.filter((item) => item.id !== target.id)
        if (kind === 'save') {
          if (rows.length >= 12 || rows.some((item) => item.phrase === phrase.trim())) throw 409
          rows = [
            {
              ...target,
              phrase: phrase.trim(),
              id: target.id ?? Date.now(),
              version: (target.version ?? 0) + 1,
            },
            ...rows,
          ]
        }
        saveDemo(rows)
      }
      if (!active.current) return
      list(rows)
      if (kind !== 'list') {
        edit(empty)
        tell(kind === 'save' ? 'Карточка сохранена.' : 'Карточка удалена.')
      }
    } catch (e) {
      if (!active.current) return
      if (e === 401 || e === 403) expire?.()
      else
        warn(
          e === 409
            ? 'Проверьте, что фраза уникальна, свободно место и список актуален.'
            : 'Не удалось обновить карточки. Проверьте файл и соединение.',
        )
    } finally {
      if (active.current) lock(false)
    }
  }
  async function media(blob: Blob, image: boolean) {
    lock(true)
    warn('')
    tell('')
    try {
      const patch = image ? { photo: await photograph(blob as File) } : { pcm: await samples(blob) }
      if (active.current) edit((old) => ({ ...old, ...patch }))
    } catch {
      warn(
        image
          ? 'Выберите фото JPEG, PNG или WebP до 8 МБ.'
          : 'Выберите аудиофайл до 5 МБ и 15 секунд в поддерживаемом браузером формате.',
      )
    } finally {
      lock(false)
    }
  }
  async function begin() {
    lock(true)
    warn('')
    tell('')
    preview.current?.pause()
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!active.current || document.hidden || root.current?.closest('details')?.open === false) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = new MediaRecorder(stream)
      recorder.current = rec
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = () => {
        window.clearInterval(clock.current)
        rec.stream.getTracks().forEach((t) => t.stop())
        recorder.current = null
        if (active.current) {
          record(false)
          void media(new Blob(chunks, { type: rec.mimeType }), false)
        }
      }
      rec.onerror = () => stop()
      rec.start()
      record(true)
      tick(0)
      const started = performance.now()
      clock.current = window.setInterval(() => {
        const elapsed = (performance.now() - started) / 1000
        tick(Math.floor(elapsed))
        if (elapsed >= 14.8) stop()
      }, 100)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      warn('Микрофон недоступен. Проверьте разрешение или выберите аудиофайл.')
    } finally {
      lock(false)
    }
  }
  return (
    <section ref={root} className="card-editor">
      <h2>
        <BookHeart /> Личные карточки · {pupil.name}
      </h2>
      <p>
        {session
          ? 'Карточки сохраняются в вашем профиле для этого ребёнка.'
          : 'В деморежиме карточки действуют до перезагрузки страницы.'}{' '}
        Они видны в занятии, в том числе на общей доске. Используйте только материалы, которые можно
        показывать группе.
      </p>
      <CardEditorSets storage={storage} session={session} child={pupil.child} expire={expire} />
      <div className="learn-cols">
        <div className="panel">
          <label>
            Фраза карточки
            <input
              value={phrase}
              maxLength={80}
              placeholder="Например, я хочу на прогулку"
              onChange={(e) => {
                edit({ ...form, phrase: e.target.value })
                tell('')
              }}
            />
          </label>
          <fieldset disabled={busy || recording}>
            <legend>
              <Camera size={18} /> Фотография
            </legend>
            <input
              type="file"
              aria-label="Выбрать фотографию"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0]
                if (f) void media(f, true)
                e.currentTarget.value = ''
              }}
            />
            {photo && (
              <div className="row">
                <img src={photoUrl(photo)} alt="Предпросмотр фотографии" />
                <button onClick={() => edit({ ...form, photo: null })}>Убрать фото</button>
              </div>
            )}
          </fieldset>
          <fieldset disabled={busy}>
            <legend>
              <Mic size={18} /> Голос · до 15 секунд
            </legend>
            <p>
              Можно записать голос или выбрать короткий аудиофайл. Без записи доступен местный синтез
              речи.
            </p>
            {recording ? (
              <button className="primary" onClick={stop}>
                <Square size={16} />
                Остановить запись · {seconds} с
              </button>
            ) : (
              <>
                {typeof MediaRecorder !== 'undefined' &&
                  typeof navigator.mediaDevices?.getUserMedia === 'function' && (
                    <button onClick={begin}>
                      <Mic size={18} />
                      Записать голос
                    </button>
                  )}
                <input
                  type="file"
                  aria-label="Выбрать аудиофайл"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.currentTarget.files?.[0]
                    if (f) void media(f, false)
                    e.currentTarget.value = ''
                  }}
                />
                {pcm && (
                  <>
                    <audio ref={preview} controls aria-label="Прослушать запись" src={wave(pcm)} />
                    <button onClick={() => edit({ ...form, pcm: null })}>Убрать запись</button>
                  </>
                )}
              </>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          {notice && (
            <p role="status" className="success">
              {notice}
            </p>
          )}
          <div className="row">
            <button disabled={!ready} className="primary" onClick={() => sync('save')}>
              Сохранить карточку
            </button>
            <button
              disabled={busy || recording}
              onClick={() => {
                edit(empty)
                warn('')
                tell('')
              }}
            >
              Очистить
            </button>
          </div>
        </div>
        <aside className="panel">
          <h3>Мои карточки · {items.length} из 12</h3>
          <p>В уроке откройте «Пауза» → «Карточки общения» → «Мои карточки».</p>
          {items.map((item) => (
            <section key={item.id} className="saved-card">
              {item.photo ? <img src={photoUrl(item.photo)} alt="" /> : <BookHeart />}
              <div>
                <strong>{item.phrase}</strong>
                {item.pcm && <Volume2 size={16} />}
                <div className="row">
                  <button
                    disabled={busy || recording}
                    onClick={() => {
                      edit(item)
                      tell('')
                      warn('')
                    }}
                  >
                    Изменить
                  </button>
                  <button disabled={busy || recording} onClick={() => sync('delete', item)}>
                    Удалить
                  </button>
                </div>
              </div>
            </section>
          ))}
          {session && (
            <button className="back" disabled={busy || recording} onClick={() => sync('list')}>
              Обновить список
            </button>
          )}
        </aside>
      </div>
    </section>
  )
}
