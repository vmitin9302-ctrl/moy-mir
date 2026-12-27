import { useLayoutEffect, useRef, useState } from 'react'
import { Settings2, Check, Eye } from 'lucide-react'
import type { Pupil, SchoolSession } from '../../packages/contracts'
import { standard, type LearningProfile, type Settings } from '../../packages/contracts/learning'
import { loadPreferences, savePreferences } from '../../packages/lesson-engine/preferences'
import Graphics from '../../packages/lesson-engine/Graphics'
import './learning.css'
export async function profileFor(
  session: SchoolSession,
  child: number,
  update?: LearningProfile,
  signal?: AbortSignal,
) {
  const response = await fetch('/api/learning', {
    method: update ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-School': String(session.profile.schoolId),
      'X-Context': session.context,
    },
    body: update ? JSON.stringify(update) : undefined,
    cache: 'no-store',
    signal,
  })
  if (!response.ok) throw response.status
  return ((await response.json()) as LearningProfile[]).find((x) => x.child === child)
}
export function applyProfile(key: string, settings: Settings) {
  return savePreferences(key, { ...loadPreferences(key), ...settings })
}
const toggles = [
  ['large', 'Крупный текст'],
  ['simple', 'Подсказки с начала задания'],
  ['quiet', 'Без анимации'],
  ['board', 'Крупные кнопки и управление снизу'],
  ['narrate', 'Озвучивать задания'],
] as const
export default function Learning({
  session,
  pupil,
  storage,
  expire,
}: {
  session?: SchoolSession
  pupil: Pupil
  storage: string
  expire?: () => void
}) {
  const [settings, edit] = useState<Settings>(standard)
  const [version, setVersion] = useState(0)
  const [ready, loaded] = useState(false)
  const [busy, lock] = useState(false)
  const [status, note] = useState('')
  const [error, warn] = useState('')
  const [attempt, retry] = useState(0)
  const child = pupil.child
  const saving = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    const controller = new AbortController()
    const { voice, secondVoice, boardLeft, ...local } = loadPreferences(storage)
    loaded(false)
    lock(false)
    warn('')
    note('')
    if (!session) {
      edit(local)
      loaded(true)
      return
    }
    profileFor(session, child, undefined, controller.signal)
      .then((row) => {
        if (!controller.signal.aborted) {
          edit(row ? { ...standard, ...row.settings } : local)
          setVersion(row?.version ?? 0)
          loaded(true)
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          if (e === 401 || e === 403) expire?.()
          else warn('Не удалось загрузить настройки.')
        }
      })
    return () => {
      controller.abort()
      saving.current?.abort()
      saving.current = null
    }
  }, [child, storage, attempt, session?.context])
  function change(patch: Partial<Settings>) {
    edit({ ...settings, ...patch })
    note('')
    warn('')
  }
  async function save() {
    if (saving.current || !ready) return
    const controller = new AbortController()
    saving.current = controller
    lock(true)
    note('')
    warn('')
    try {
      if (session) {
        const row = await profileFor(session, child, { child, version, settings }, controller.signal)
        if (controller.signal.aborted) return
        if (!row) throw Error()
        setVersion(row.version)
      } else if (!applyProfile(storage, settings)) {
        note('Настройки действуют до перезагрузки страницы.')
        return
      }
      note('Настройки сохранены. Они применятся при запуске урока.')
    } catch (e) {
      if (controller.signal.aborted) return
      if (e === 401 || e === 403) expire?.()
      else
        warn(
          e === 409
            ? 'Настройки изменились в другом окне. Загрузите свежую версию.'
            : 'Не удалось сохранить настройки.',
        )
    } finally {
      if (saving.current === controller) {
        saving.current = null
        lock(false)
      }
    }
  }
  return (
    <section className="learner" aria-label="Настройки ребёнка">
      <h2>
        <Settings2 /> Настройки ребёнка · {pupil.name}
      </h2>
      <p>
        {session
          ? 'Параметры сохраняются в вашем аккаунте для этого ребёнка.'
          : 'Параметры сохраняются в этом браузере.'}{' '}
        В классе и дома можно выбрать разные настройки. Голоса выбираются на устройстве в меню паузы.
      </p>
      {error && (
        <p role="alert">
          {error} <button onClick={() => retry(attempt + 1)}>Загрузить заново</button>
        </p>
      )}
      {ready && (
        <div className="learn-cols">
          <fieldset disabled={busy} className="panel">
            <legend>Во время урока</legend>
            <Graphics prefs={settings} change={change} />
            {toggles.map(([k, label]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={settings[k]}
                  onChange={(e) => change({ [k]: e.target.checked })}
                />
                {label}
              </label>
            ))}
            <label>
              Оформление
              <select
                value={settings.theme}
                onChange={(e) => change({ theme: e.target.value as Settings['theme'] })}
              >
                <option value="normal">Обычное</option>
                <option value="calm">Спокойное</option>
                <option value="contrast">Высокий контраст</option>
              </select>
            </label>
            <label>
              Темп речи
              <select value={settings.rate} onChange={(e) => change({ rate: Number(e.target.value) })}>
                <option value="0.65">Медленно</option>
                <option value="0.9">Обычно</option>
                <option value="1.1">Быстрее</option>
              </select>
            </label>
            <label>
              Громкость
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={settings.volume}
                onChange={(e) => change({ volume: Number(e.target.value) })}
              />
              {Math.round(settings.volume * 100)}%
            </label>
            <div className="row">
              <button className="primary" onClick={save}>
                Сохранить настройки
              </button>
              <button onClick={() => change(standard)}>Стандартные</button>
            </div>
            {status && (
              <p role="status">
                <Check size={18} />
                {status}
              </p>
            )}
          </fieldset>
          <aside className="panel">
            <h3>
              <Eye /> Пример задания
            </h3>
            <div
              className="learn-sample"
              data-theme={settings.theme}
              style={{ fontSize: settings.large ? '1.5rem' : '1.1rem' }}
            >
              <strong>Покажи круг</strong>
              <p>Выбери одну фигуру.</p>
              <div style={{ fontSize: settings.board ? '3rem' : '2rem' }}>
                <span>●</span>
                <span>▲</span>
              </div>
              {settings.simple && <p>Подсказка · У круга нет углов.</p>}
            </div>
            <p>Если на устройстве включено уменьшение движения, анимации останутся выключенными.</p>
          </aside>
        </div>
      )}
    </section>
  )
}
