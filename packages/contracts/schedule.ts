import type { Role } from './index.ts'

export const attendance = {
  present: 'Присутствовал',
  late: 'Опоздал',
  absent: 'Отсутствовал',
  excused: 'Уважительная причина',
} as const
export type Mark = keyof typeof attendance
export type LessonFields = {
  child: number
  title: string // 1..120
  room: string // 0..80
  date: string // YYYY-MM-DD school local time
  start: string // HH:mm
  minutes: number // 5..180, same day
}
export type ScheduledLesson = LessonFields & {
  id: number
  version: number
  role: Role
  mine: boolean
  cancelled: boolean
  mark: Mark | null
}
type Target = Pick<ScheduledLesson, 'id' | 'child' | 'version'>
export type ScheduleAction =
  | ({ kind: 'create' } & LessonFields)
  | ({ kind: 'edit' } & LessonFields & Target)
  | ({ kind: 'cancel' } & Target)
  | ({ kind: 'attendance'; mark: Mark | null } & Target)
