export const roles = {
  teacher: 'Учитель',
  parent: 'Родитель',
  speech: 'Логопед',
  tutor: 'Тьютор',
  psychologist: 'Психолог',
  expert: 'Дефектолог',
  director: 'Директор',
  admin: 'Администратор',
}
export const categories = {
  study: 'Учебная деятельность',
  wellbeing: 'Поведение и самочувствие',
  communication: 'Общение',
  independence: 'Самостоятельность',
  nutrition: 'Питание',
  rest: 'Отдых',
  success: 'Успехи',
  home: 'Домашнее закрепление',
  advice: 'Рекомендации',
}
export type Category = keyof typeof categories
export type DiaryUpload = {
  name: string
  mime: 'image/png' | 'image/jpeg' | 'text/plain'
  base64: string
}
export type DiaryFile = Omit<DiaryUpload, 'base64'> & { id: number; size: number }
export type DiaryOptions = {
  requestId?: string
  taskAction?: 'revise' | 'replace' | 'cancel'
  classTask?: boolean
  classLesson?: boolean
  expectedClass?: string
  expectedChildren?: number[]
  attachments?: DiaryUpload[]
  category?: Category
  visibility?: 'family' | 'staff'
  replyTo?: number
  editId?: number
  expectedRevision?: number
}
export type Role = keyof typeof roles
export const children = ['Аня', 'Миша']
export type Kind = 'school' | 'task' | 'result' | 'note' | 'tip' | 'reply'
import { library } from '../../content/lessons/library.ts'
export const lessonIds = library.map((item) => item.id)
export type Entry = {
  cancelled?: boolean
  replaces?: number | null
  cancelledAt?: number | null
  lesson?: string | null
  custom?: import('./builder').Created | null
  attachments?: DiaryFile[]
  category?: Category
  visibility?: 'family' | 'staff'
  replyTo?: number | null
  mine?: boolean
  history?: { body: string; created: number }[]
  assignment?: number
  id: number
  child: number
  kind: Kind
  body: string
  created: number
  role: Role
}
export type Action = DiaryOptions & {
  assignment?: number
  lesson?: string
  customId?: number
  customVersion?: number
} & Pick<Entry, 'child' | 'kind' | 'role' | 'body'>

// Both training stores keep responses in the original child's discussion.
export function validTrainingReply(action: Action, entries: Entry[]) {
  if (action.replyTo === undefined) return action.kind !== 'reply' || action.role === 'parent'
  return (
    action.kind === 'reply' &&
    Number.isSafeInteger(action.replyTo) &&
    entries.some((e) => e.id === action.replyTo && e.child === action.child)
  )
}

export type Pupil = { child: number; name: string; className: string }
export type SchoolProfile = {
  preferenceScope?: string
  school: string
  schoolId: number
  role: Role
  children: number[]
  pupils: Pupil[]
}
export type SchoolSession = {
  mfa: boolean
  login: string
  profile: SchoolProfile
  context: string
  until: number
}
