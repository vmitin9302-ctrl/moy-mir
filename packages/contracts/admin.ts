export type AdminSchool = { id: number; name: string; archived: boolean }
export type AdminClass = AdminSchool & { school: number }
export type AdminPupil = {
  school: number
  child: number
  name: string
  classId: number
  archived: boolean
}
export type ManagedRole =
  | 'teacher'
  | 'parent'
  | 'expert'
  | 'speech'
  | 'psychologist'
  | 'tutor'
  | 'director'
export type AdminAccount = {
  id: number
  school: number
  role: ManagedRole
  login: string
  active: boolean
  children: number[]
}
export type SystemEvent = {
  occurred: string
  kind:
    | 'activation'
    | 'login'
    | 'logout'
    | 'account'
    | 'refused'
    | 'factor'
    | 'rejected'
    | 'school'
    | 'roster'
    | 'access'
}
export type AdminState = {
  events?: SystemEvent[]
  schools: AdminSchool[]
  classes: AdminClass[]
  pupils: AdminPupil[]
  accounts: AdminAccount[]
  invite?: { login: string; code: string }
}
export type AdminCommand =
  | { op: 'school' | 'class'; id?: number; name: string; archived?: boolean }
  | { op: 'pupil'; child?: number; name: string; classId: number; archived?: boolean }
  | { op: 'invite'; school: number; role: ManagedRole; login: string; children: number[] }
  | { op: 'account'; id: number; active: boolean; children: number[] }
  | { op: 'reissue'; id: number }
