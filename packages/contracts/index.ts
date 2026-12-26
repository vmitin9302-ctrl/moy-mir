export const roles = {
  teacher: 'Учитель',
  parent: 'Родитель',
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
export type DiaryOptions = {
  category?: Category
  visibility?: 'family' | 'staff'
  replyTo?: number
  editId?: number
}
export type Role = keyof typeof roles
export const children = ['Аня', 'Миша']
export type Kind = 'school' | 'task' | 'result' | 'note' | 'tip' | 'reply'
export type Entry = {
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
export type Action = DiaryOptions & { assignment?: number } & Pick<
    Entry,
    'child' | 'kind' | 'role' | 'body'
  >

export type Pupil = { child: number; name: string; className: string }
export type SchoolProfile = {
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
