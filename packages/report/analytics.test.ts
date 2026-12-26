import { expect, it } from 'vitest'
import { analytics, coveredChildren } from './analytics'
import type { SchoolProfile } from '../contracts'
import type { ScheduledLesson } from '../contracts/schedule'
import type { RouteGoal } from '../contracts/routes'

const profile: SchoolProfile = {
  school: 'Школа',
  schoolId: 2,
  role: 'teacher',
  children: [1, 2, 3],
  pupils: [1, 2, 3, 4].map((child) => ({
    child,
    name: 'Ученик ' + child,
    className: child === 3 ? 'Б' : 'А',
  })),
}
const lesson: ScheduledLesson = {
  id: 1,
  role: 'teacher',
  child: 1,
  version: 1,
  mine: true,
  cancelled: false,
  mark: 'present',
  grade: '4',
  date: '2024-03-01',
  start: '09:00',
  minutes: 30,
  room: '',
  title: 'Сложение',
  subject: 'Математика',
  group: true,
  series: 'abc',
  position: 1,
  count: 1,
  interval: 1,
  occurrence: 'abc.1',
  feedback: 'конфиденциально',
}
const goal: RouteGoal = {
  id: 1,
  title: 'Счёт',
  child: 1,
  role: 'expert',
  start: '2024-01-01',
  end: '2024-04-30',
  steps: ['Один', 'Два'],
  created: new Date(2024, 0, 1).getTime(),
  updates: [1, 2].map((id) => ({
    created: new Date(2024, 2, id, 12).getTime(),
    id,
    role: 'teacher',
    kind: 'review',
    completed: id,
    body: 'Результат',
    recommendation: 'Дальше',
  })),
}
const report = (rows: Partial<ScheduledLesson>[]) =>
  analytics(
    rows.map((r, i) => ({ ...lesson, id: i + 1, occurrence: String(i), ...r })),
    [],
    profile,
    1,
    'pupil',
    '2024-03-01',
    '2024-03-07',
  )!

it('сравнивает равные промежутки через високосный февраль и включает конечную дату', () => {
  const data = report([
    { date: '2024-02-22' },
    { date: '2024-02-23' },
    { date: '2024-02-29' },
    {},
    { date: '2024-03-07' },
    { date: '2024-03-08' },
  ])
  expect(data.previousFrom).toBe('2024-02-23')
  expect(data.previousTo).toBe('2024-02-29')
  expect(data.current.events).toBe(2)
  expect(data.previous.events).toBe(2)
  expect(data.trend.reduce((sum, x) => sum + x.scheduled, 0)).toBe(2)
  expect(data.trend[1].average).toBeNull()
})
it('числовые оценки имеют свой знаменатель, отмены и отсутствие оценок не дают нулей', () => {
  const data = report([
    { grade: '2' },
    { grade: '5' },
    { grade: 'mastered' },
    { grade: 'practice' },
    { grade: null },
    { cancelled: true },
  ])
  expect(data.current).toMatchObject({ average: 3.5, numeric: 2, qualitative: 2, scheduled: 5 })
  expect(data.current.byGrade.mastered).toBe(1)
  expect(data.previous.average).toBeNull()
})
it('отделяет опоздания, пропуски и отсутствие отметки', () => {
  const data = report([
    { mark: 'late' },
    { mark: null },
    { mark: 'absent' },
    { mark: 'excused' },
    {},
  ])
  expect(data.current).toMatchObject({ visited: 2, marked: 4, attendance: 50 })
  expect(data.previous.attendance).toBeNull()
})
it('показывает только назначенных учеников того же класса, без рейтинга, имён и текстов', () => {
  const lessons = [1, 2, 3, 4].map((child) => ({ ...lesson, child }))
  const data = analytics(
    lessons,
    [goal, { ...goal, child: 2 }, { ...goal, child: 3 }],
    profile,
    1,
    'class',
    '2024-03-01',
    '2024-03-07',
  )!
  expect(data.pupilCount).toBe(2)
  expect(data.current).toMatchObject({
    events: 1,
    scheduled: 2,
    numeric: 2,
    routes: { completed: 4, steps: 4 },
  })
  expect(JSON.stringify(data)).not.toMatch(/Ученик|конфиденциально|Результат|Дальше/)
})
it('родителю доступен только выбранный ребёнок, даже при явном запросе класса', () => {
  const parent = { ...profile, role: 'parent' as const }
  expect([...coveredChildren(parent, 2, 'class')]).toEqual([2])
  expect([...coveredChildren(parent, 4, 'pupil')]).toEqual([])
  expect([...coveredChildren({ ...profile, role: 'admin' }, 1, 'class')]).toEqual([])
})
it('группирует по предмету с заменой пустого предмета названием занятия', () => {
  const data = report([{}, { subject: ' Математика ' }, { subject: '', title: 'Чтение' }])
  expect(data.subjects.map((s) => [s.name, s.numeric])).toEqual([
    ['Математика', 2],
    ['Чтение', 1],
  ])
})
it('возвращает один столбец за один день и отклоняет неверный период', () => {
  const query = (from: string, to: string) => analytics([], [], profile, 1, 'pupil', from, to)
  expect(query('2024-03-01', '2024-03-01')?.trend).toHaveLength(1)
  expect(query('2024-02-30', '2024-03-01')).toBeNull()
  expect(query('2024-03-01', '2024-02-29')).toBeNull()
})
