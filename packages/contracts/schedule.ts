import type { Role } from './index.ts'

export const attendance = {
  present: 'Присутствовал',
  late: 'Опоздал',
  absent: 'Отсутствовал',
  excused: 'Уважительная причина',
} as const
export type Mark = keyof typeof attendance
export const grades = {
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  mastered: 'Освоено',
  support: 'С поддержкой',
  practice: 'В процессе',
} as const
export type Grade = keyof typeof grades
export type LessonFields = {
  child: number
  subject?: string // 0..80, empty if not specified
  title: string // 1..120
  room: string // 0..80
  date: string // YYYY-MM-DD school local time
  start: string // HH:mm
  minutes: number // 5..180, same day
}
export type ScheduledLesson = LessonFields & {
  group: boolean
  participants?: number[] // only authorized children for staff
  occurrence: string // opaque shared key for one event
  series: string
  position: number // 1-based
  count: number
  interval: 1 | 2
  grade: Grade | null
  feedback: string // 0..500
  id: number
  version: number
  role: Role
  mine: boolean
  cancelled: boolean
  mark: Mark | null
}
type Target = Pick<ScheduledLesson, 'id' | 'child' | 'version'>
type SeriesTarget = Target & {
  following?: boolean
  followingVersions?: Pick<Target, 'id' | 'version'>[]
}
export type ScheduleAction =
  | ({
      kind: 'create'
      children?: number[]
      expectedClass?: string
      count?: number
      interval?: 1 | 2
    } & LessonFields)
  | ({ kind: 'edit' } & LessonFields & SeriesTarget)
  | ({ kind: 'cancel' } & SeriesTarget)
  | ({ kind: 'grade'; grade: Grade | null; feedback: string } & Target)
  | ({ kind: 'attendance'; mark: Mark | null } & Target)
