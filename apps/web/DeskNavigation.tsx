import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Search, UsersRound } from 'lucide-react'
import type { Pupil, Role } from '../../packages/contracts'
import { SectionGlyph } from './Studio'

function Menu({
  label,
  name,
  active,
  children,
}: {
  label: ReactNode
  name: string
  active?: boolean
  children: (close: () => void) => ReactNode
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  function close() {
    const menu = ref.current
    if (menu?.open) {
      menu.open = false
      menu.querySelector('summary')?.focus({ preventScroll: true })
    }
  }
  useEffect(() => {
    const dismiss = (event: Event) => {
      const menu = ref.current
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  return (
    <details
      ref={ref}
      className="desk-menu"
      data-active={active}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <summary role="button" aria-label={name}>
        {label}
        <ChevronDown aria-hidden size={17} />
      </summary>
      <div className="desk-popup">{children(close)}</div>
    </details>
  )
}

function PupilMenu({
  pupils,
  busy,
  select,
}: {
  pupils: Pupil[]
  busy: boolean
  select: (id: number) => void
}) {
  const [query, search] = useState('')
  const [group, filter] = useState('')
  const classes = [...new Set(pupils.map((p) => p.className))]
  const normalize = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
  const visible = pupils.filter(
    (p) =>
      (!group || group === p.className) &&
      normalize(p.name + ' ' + p.className).includes(normalize(query)),
  )
  return (
    <>
      {classes.length > 1 && (
        <select
          aria-label="Выбрать класс"
          value={group}
          disabled={busy}
          onChange={(event) => {
            filter(event.target.value)
            search('')
          }}
        >
          <option value="">Все классы</option>
          {classes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      )}
      <label>
        <Search size={17} aria-hidden />
        <input
          type="search"
          aria-label="Поиск по ученику или классу"
          placeholder="Ученик или класс"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="pupil-results">
        {visible.map((p) => (
          <button key={p.child} disabled={busy} onClick={() => select(p.child)}>
            {p.name}
            <small>{p.className}</small>
          </button>
        ))}
        {!visible.length && <p role="status">Совпадений нет. Проверьте имя или класс.</p>}
      </div>
    </>
  )
}

export function PupilPicker({
  family,
  pupils,
  pupil,
  busy,
  select,
}: {
  family: boolean
  pupils: Pupil[]
  pupil: Pupil
  busy: boolean
  select: (id: number) => void
}) {
  const classes = [...new Set(pupils.map((p) => p.className))]
  const [filter, chooseClass] = useState('')
  const byClass = !family && classes.length > 1 && pupils.length <= 4
  const activeClass = byClass && filter === pupil.className ? filter : ''
  const identity = (
    <>
      <UsersRound size={18} aria-hidden />
      {pupil.name} {pupil.className}
    </>
  )
  if (pupils.length === 1) return <strong className="one-pupil">{identity}</strong>
  if (pupils.length > 4)
    return (
      <Menu name={'Выбрать ученика · ' + pupil.name + ' ' + pupil.className} label={identity}>
        {(close) => (
          <PupilMenu
            key={pupil.child}
            pupils={pupils}
            busy={busy}
            select={(id) => {
              select(id)
              close()
            }}
          />
        )}
      </Menu>
    )
  return (
    <div className="pupil-tabs switch" role="group" aria-label="Выбрать ученика">
      {byClass && (
        <select
          className="pupil-search"
          aria-label="Выбрать класс"
          disabled={busy}
          value={activeClass}
          onChange={(e) => {
            chooseClass(e.target.value)
            if (!e.target.value || pupil.className === e.target.value) return
            const first = pupils.find((p) => p.className === e.target.value)
            if (first) select(first.child)
          }}
        >
          <option value="">Все классы</option>
          {classes.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      )}
      {pupils
        .filter((p) => !activeClass || p.className === activeClass)
        .map(({ child, name, className }) => (
          <button
            key={child}
            aria-label={name}
            aria-description={className ? 'Класс ' + className : undefined}
            disabled={busy}
            aria-pressed={child === pupil.child}
            onClick={() => select(child)}
          >
            {name}
            {className && <small>{className}</small>}
          </button>
        ))}
    </div>
  )
}

export function DeskNavigation({
  role,
  tab,
  busy,
  unread,
  onSelect,
}: {
  role: Role
  tab: string
  busy: boolean
  unread: number
  onSelect: (name: string) => void
}) {
  const teacher = role === 'teacher',
    home = role === 'parent'
  const main = [
    'Дневник',
    teacher ? 'Журнал' : home ? 'Упражнения' : 'Практика',
    'Расписание',
    'Сообщения',
  ]
  const groups = [
    {
      label: 'Успеваемость',
      names: ['Индивидуальный маршрут', ...(!teacher ? ['Журнал'] : []), 'Аналитика'],
    },
    ...(teacher ? [{ label: 'Занятия', names: ['Упражнения', 'Библиотека школы', 'Конструктор'] }] : []),
    ...(teacher || home
      ? [{ label: 'Для ребёнка', names: ['Настройки ребёнка', 'Личные карточки'] }]
      : []),
  ]
  const extra = !main.includes(tab)
  function link(name: string, close?: () => void) {
    return (
      <button
        key={name}
        disabled={busy}
        aria-pressed={tab === name}
        onClick={() => {
          close?.()
          onSelect(name)
        }}
      >
        <SectionGlyph name={name} />
        {name}
        {name === 'Сообщения' && unread > 0 && (
          <span className="unread-pill" aria-label={'Непрочитано ' + unread}>
            {unread}
          </span>
        )}
      </button>
    )
  }
  return (
    <nav className="desk-nav" aria-label="Разделы ученика">
      {main.map((name) => link(name))}
      <Menu name="Ещё" active={extra} label={extra ? tab : 'Ещё'}>
        {(close) =>
          groups.map(({ label, names }) => (
            <div key={label} className="desk-links">
              <strong>{label}</strong>
              {names.map((name) => link(name, close))}
            </div>
          ))
        }
      </Menu>
    </nav>
  )
}
