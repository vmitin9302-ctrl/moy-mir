import '../../packages/offline/nativeVoice'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronRight, Clapperboard, Play, Settings2, Volume2, VolumeX, X } from 'lucide-react'
import { library, type WorldId } from '../../content/lessons/library'
import { duets } from '../../content/lessons/duets'
import { packs } from '../../content/lessons/shortGames'
import { guidePics } from '../../packages/character-system/guideData'
import Guide from '../../packages/character-system/Guide'
import { isletPic, toyPic, worldPics } from '../../packages/character-system/worlds'
import AAC, { AACProfile } from '../../packages/lesson-engine/AAC'
import {
  loadPreferences,
  savePreferences,
  preferencesStorageKey,
  type Preferences,
} from '../../packages/lesson-engine/preferences'
import type { Steps } from '../../packages/lesson-engine/GameLength'
import '@fontsource-variable/nunito'
import '../../packages/lesson-engine/lesson.css'
import './home.css'

const ShortGames = lazy(() => import('../../packages/lesson-engine/ShortGames'))
const AirWriting = lazy(() => import('../../packages/lesson-engine/AirWriting'))
const Island = lazy(() => import('../web/Island'))
const Lesson = lazy(() => import('../../packages/lesson-engine/Lesson'))
const PilotLesson = lazy(() => import('../../packages/lesson-engine/PilotLesson'))
const MoreLessons = lazy(() => import('../../packages/lesson-engine/MoreLessons'))

const profile = 'family-v1'
const storage = preferencesStorageKey(true, profile)
const progressKey = 'mm:family:v1:stories'
const order = Object.keys(duets) as WorldId[]
const invitations: Record<WorldId, string> = {
  farm: 'Помоги Лучику и Тоше собрать гостинцы для зайчика.',
  forest: 'Шуршик и Прыг нашли пёрышко. Поможешь им найти птичку?',
  letters: 'Соня и Мурчик не могут прочитать письмо. Найдём пропавшие буквы?',
  numbers: 'Помоги Плюше и Поне посчитать пассажиров воздушного шара.',
  space: 'У Бипа и Шуршика погасла Луна. Давай вернём ей свет!',
  sea: 'Покажи Мурчику и Бипу, как провести рыбку к маяку.',
  jobs: 'Поня и Плюша открывают кафе. Какой сок приготовим?',
  home: 'Помоги Прыгу и Искорке согреть снеговика.',
  feelings: 'Поня не может достать мяч. Попросим Мурчика помочь?',
  transport: 'У Тоши и Сони посылка для Лучика. Помоги доставить её домой.',
  studio: 'Искорка и Лучик ждут дождик. Укроем краски от дождя?',
  calm: 'Соня и Шуршик предлагают отдохнуть. Подберём свет и тихое занятие.',
}

const links = [
  ['movies', 'Мультики', 'Помоги героям', guidePics.ponya, guidePics.murchik],
  ['games', 'Игры по шагам', 'Начни с трёх шагов', toyPic('bear'), toyPic('ball')],
  ['writing', 'Прописи', 'Повторяй за Лучиком', toyPic('de'), toyPic('two')],
  ['island', 'Остров уроков', 'Открой 12 миров', isletPic('sea')],
] as const
type Screen = 'home' | 'featured' | (typeof links)[number][0]
function readStories(): WorldId[] {
  try {
    const data = JSON.parse(localStorage.getItem(progressKey) ?? '[]')
    return Array.isArray(data) ? order.filter((k) => data.includes(k)) : []
  } catch {
    return []
  }
}
function familyPreferences() {
  const base = loadPreferences(storage)
  try {
    if (!localStorage.getItem(storage))
      return {
        ...base,
        narrate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        simple: true,
      }
  } catch {}
  return base
}
function Family() {
  const [screen, show] = useState<Screen>('home')
  const [lesson, select] = useState<string>()
  const [length, setLength] = useState<Steps>(2)
  const [prefs, update] = useState(familyPreferences)
  const [played, setPlayed] = useState(readStories)
  const [memoryOnly, temporary] = useState(false)
  const [check, confirm] = useState(false)
  const [panel, setPanel] = useState(false)
  const [system, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const parent = useRef<HTMLDialogElement>(null)
  const [offline, status] = useState(
    location.hostname === 'appassets.androidplatform.net'
      ? 'Всё готово для занятий без интернета.'
      : '',
  )
  const next = order.find((id) => !played.includes(id)) ?? order[0]
  const [featured, choose] = useState(next)
  const title = duets[next].title
  const calm =
    system ||
    prefs.still ||
    prefs.quiet ||
    !prefs.effects ||
    prefs.gentle ||
    prefs.theme !== 'normal'
  function change(patch: Partial<Preferences>) {
    const settings = { ...prefs, ...patch }
    if (!savePreferences(storage, settings)) temporary(true)
    update(settings)
  }
  function remember(ids: WorldId[]) {
    setPlayed(ids)
    try {
      localStorage.setItem(progressKey, JSON.stringify(ids))
    } catch {
      temporary(true)
    }
  }
  function finish(id: WorldId) {
    if (!played.includes(id)) remember([...played, id])
  }
  function start(to: Screen) {
    if (to === 'featured') choose(next)
    setLength(to === 'games' ? 3 : 2)
    show(to)
  }
  function home() {
    update(loadPreferences(storage))
    show('home')
  }
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => reduce(query.matches)
    query.addEventListener('change', set)
    if (!savePreferences(storage, prefs)) temporary(true)
    if (!offline && 'serviceWorker' in navigator) {
      status('Сохраняем занятия для работы без интернета…')
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          const install = reg.installing
          install?.addEventListener('statechange', () => {
            if (install.state === 'redundant')
              status(
                'Загрузить все занятия не удалось. Проверьте свободное место и откройте приложение снова.',
              )
          })
          return navigator.serviceWorker.ready
        })
        .then(() => status('Всё готово для занятий без интернета.'))
        .catch(() => status('Автономная загрузка недоступна в этом браузере.'))
    }
    return () => query.removeEventListener('change', set)
  }, [])
  useEffect(() => {
    if (panel) parent.current?.showModal()
    else {
      parent.current?.close()
      confirm(false)
    }
  }, [panel])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen, lesson])
  const entry = library.find((l) => l.id === lesson)
  if (entry) {
    const Player = entry.id === 'harvest' ? Lesson : entry.draft ? PilotLesson : MoreLessons
    const leave = () => {
      select(undefined)
      update(loadPreferences(storage))
    }
    return (
      <Player
        key={entry.id}
        id={entry.id}
        progressKey={profile}
        preferencesKey={profile}
        home
        onExit={leave}
        onFinish={leave}
      />
    )
  }
  if (screen === 'island')
    return <Island storage={storage} open={select} exit={home} family={finish} />
  if (screen === 'writing') return <AirWriting prefs={prefs} system={system} exit={home} />
  if (screen !== 'home')
    return (
      <ShortGames
        start={screen === 'featured' ? featured : undefined}
        length={length}
        setLength={setLength}
        system={system}
        prefs={prefs}
        family={finish}
        exit={home}
      />
    )
  return (
    <main className="family">
      <header>
        <div className="fam-brand">
          <img src="/mark.svg" alt="" />
          Мой мир <span>дома</span>
        </div>
        <nav aria-label="Помощь и настройки">
          <div className="mm-lesson fam-cards">
            <AAC voice={prefs.voice} rate={prefs.rate} volume={prefs.volume} />
          </div>
          <button onClick={() => setPanel(true)}>
            <Settings2 />
            Родителям
          </button>
        </nav>
      </header>
      <section className="fam-feature" aria-label="Мультурок">
        <div
          className="fam-stage"
          style={{ backgroundImage: 'url(' + worldPics[next] + ')' }}
          aria-hidden="true"
        >
          <div>
            <Guide id={packs[next].hero} gesture="wave" still={calm} paused={panel} />
          </div>
          <div>
            <Guide id={duets[next].guest} gesture="idle" still={calm} paused={panel} />
          </div>
        </div>
        <div className="fam-copy">
          <div className="fam-meta">
            <Clapperboard />
            Мультурок <span>•</span> 1 класс
          </div>
          <h1>{title}</h1>
          <p>{invitations[next]}</p>
          <div className="fam-start">
            <button className="fam-go" onClick={() => start('featured')}>
              <Play fill="currentColor" />
              Начать вместе
            </button>
            <button
              aria-label={prefs.narrate ? 'Выключить голос' : 'Включить голос'}
              aria-pressed={prefs.narrate}
              onClick={() => change({ narrate: !prefs.narrate })}
            >
              {prefs.narrate ? <Volume2 /> : <VolumeX />}
            </button>
          </div>
        </div>
      </section>
      <h2>Чем займёмся?</h2>
      <div className="fam-links">
        {links.map(([to, name, sub, a, b]) => (
          <button aria-label={name} key={to} onClick={() => start(to)} data-link={to}>
            <span className="fam-art">
              <img src={a} alt="" />
              {b && <img src={b} alt="" />}
            </span>
            <span className="fam-label">
              <strong>{name}</strong>
              <small>{sub}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
      <dialog
        ref={parent}
        className="fam-parent"
        aria-labelledby="parent-heading"
        onCancel={() => setPanel(false)}
      >
        <header>
          <h2 id="parent-heading">Родителям</h2>
          <button aria-label="Закрыть" onClick={() => setPanel(false)}>
            <X />
          </button>
        </header>
        <p>
          Начните с одного мультурока. Дождитесь вопроса героя. Ребёнок может ответить словом,
          жестом или касанием. Если нужно, нажмите на картинку вместе.
        </p>
        <label>
          Читать задания вслух
          <input
            type="checkbox"
            checked={prefs.narrate}
            onChange={() => change({ narrate: !prefs.narrate })}
          />
        </label>
        <label>
          Без анимации{system ? ' · включено на устройстве' : ''}
          <input
            type="checkbox"
            checked={system || prefs.quiet || prefs.still}
            disabled={system}
            onChange={(e) => change({ quiet: e.target.checked, still: e.target.checked })}
          />
        </label>
        <label>
          Два варианта в играх на выбор
          <input
            type="checkbox"
            checked={prefs.simple}
            onChange={() => change({ simple: !prefs.simple })}
          />
        </label>
        <h3>Мультуроки вместе · {played.length} из 12</h3>
        {played.length > 0 && (
          <ul>
            {played.map((k) => (
              <li key={k}>{duets[k].title}</li>
            ))}
          </ul>
        )}
        <p>
          Это пробная версия для первого класса. Часть уроков острова ещё проходит проверку.
          Настройки и ход занятий общие для семьи и хранятся только в этом приложении на устройстве.
        </p>
        {memoryOnly && (
          <p role="alert">Браузер не сохраняет изменения. Они действуют до закрытия страницы.</p>
        )}
        {offline && <p role="status">{offline}</p>}
        {played.length > 0 &&
          (check ? (
            <div className="fam-reset">
              Очистить список мультуроков?
              <button
                onClick={() => {
                  remember([])
                  confirm(false)
                }}
              >
                Очистить
              </button>
              <button onClick={() => confirm(false)}>Отмена</button>
            </div>
          ) : (
            <button className="fam-clear" onClick={() => confirm(true)}>
              Очистить список мультуроков
            </button>
          ))}
        <button className="fam-go" onClick={() => setPanel(false)}>
          Готово
        </button>
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(
  <AACProfile.Provider value={storage}>
    <Suspense fallback={<p role="status">Открываем занятие…</p>}>
      <Family />
    </Suspense>
  </AACProfile.Provider>,
)
