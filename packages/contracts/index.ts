export const roles = { teacher: 'Учитель', parent: 'Родитель', expert: 'Дефектолог' }
export type Role = keyof typeof roles
export const children = ['Аня', 'Миша']
export type Kind = 'school' | 'task' | 'result' | 'note' | 'tip' | 'reply'
export type Entry = {
  assignment?: number
  id: number
  child: number
  kind: Kind
  body: string
  created: number
  role: Role
}
export type Action = { assignment?: number } & Pick<Entry, 'child' | 'kind' | 'role' | 'body'>

export type SchoolProfile = { school: string; role: Role; children: number[] }
export type SchoolSession = { login: string; profile: SchoolProfile; context: string; until: number }
