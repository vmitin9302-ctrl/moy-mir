import { useState, useRef } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { heroes, library, subjects, worlds, type WorldId } from '../../content/lessons/library'
import { guidePics } from '../../packages/character-system/guideData'
import { LessonMini } from './Studio'
import './LessonPicker.css'

const normalize = (s: string) => s.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
export default function LessonPicker({
  selected,
  onSelect,
  worldId,
  disabled,
}: {
  selected: string
  onSelect: (id: string) => void
  worldId?: WorldId
  disabled?: boolean
}) {
  const [expanded, expand] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  function close() {
    reset()
    expand(false)
    toggle.current?.focus({ preventScroll: true })
  }
  const [q, setQ] = useState('')
  const [subject, setSubject] = useState('')
  const [world, setWorld] = useState<string>(worldId ?? '')
  const list = useRef<HTMLDivElement>(null)
  const words = normalize(q).split(/\s+/)
  const items = !expanded
    ? []
    : library.filter((l) => {
        if ((subject && l.subject !== subject) || (world && l.worldId !== world)) return false
        const haystack = normalize(
          [
            l.label,
            l.title,
            l.topic,
            l.subject,
            l.world,
            worlds[l.worldId],
            heroes[l.hero],
            l.description,
          ].join(' '),
        )
        return words.every((w) => haystack.includes(w))
      })
  function reset() {
    setSubject('')
    setQ('')
    setWorld('')
  }
  function top() {
    if (list.current) list.current.scrollTop = 0
  }
  return (
    <div
      className="lesson-picker"
      role="group"
      aria-label="Выбор урока"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && expanded) {
          e.preventDefault()
          close()
        }
      }}
    >
      <div className="lp-filters">
        <label>
          <Search aria-hidden size={18} />
          <input
            type="search"
            placeholder="Урок, тема или герой"
            aria-label="Поиск уроков"
            value={q}
            onChange={(e) => {
              expand(true)
              setQ(e.target.value)
              top()
            }}
          />
        </label>
        <button
          className="lp-toggle"
          type="button"
          ref={toggle}
          aria-expanded={expanded}
          onClick={() => (expanded ? close() : expand(true))}
        >
          {expanded ? 'Свернуть' : 'Все уроки'} <ChevronDown size={16} aria-hidden />
        </button>
      </div>
      {expanded && (
        <div className="lp-filters">
          <select
            aria-label="Направление урока"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value)
              top()
            }}
          >
            <option value="">Все направления</option>
            {Object.values(subjects).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Игровой мир"
            value={world}
            onChange={(e) => {
              setWorld(e.target.value)
              top()
            }}
          >
            <option value="">Все миры</option>
            {Object.entries(worlds).map(([key, s]) => (
              <option key={key} value={key}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
      {expanded && (
        <div className="lp-total">
          <span role="status">
            Показано {items.length} из {library.length}
          </span>
          {(q || world || subject) && (
            <button
              type="button"
              onClick={() => {
                reset()
                top()
              }}
            >
              <X aria-hidden size={16} />
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
      {expanded && !items.length && (
        <p>Уроки не найдены. Попробуйте другое слово или выберите все направления.</p>
      )}
      {expanded && (
        <div className="lp-items" ref={list}>
          {items.map((l) => (
            <button
              key={l.id}
              data-lesson={l.id}
              aria-label={l.label}
              type="button"
              disabled={disabled}
              title={l.title}
              aria-description={l.topic + (l.draft ? '. Черновик до педагогической экспертизы' : '')}
              aria-pressed={selected === l.id}
              onClick={() => {
                onSelect(l.id)
                close()
              }}
            >
              {l.draft ? (
                <img loading="lazy" alt="" src={guidePics[l.hero]} width="56" height="56" />
              ) : (
                <LessonMini id={l.id} />
              )}
              <span>
                {l.label}
                <small>{l.draft ? 'Черновик' : l.subject}</small>
              </span>
              {l.id === selected && <Check size={18} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
