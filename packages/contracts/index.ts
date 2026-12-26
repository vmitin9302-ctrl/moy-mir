export const roles = { teacher: 'Учитель', parent: 'Родитель', expert: 'Дефектолог' }
export type Role = keyof typeof roles
export const children = ['Аня', 'Миша']
export type Kind = 'school' | 'task' | 'result' | 'note' | 'tip' | 'reply'
export type Entry = { id: number; child: number; kind: Kind; body: string; created: number; role: Role }
export type Action = Pick<Entry, 'child' | 'kind' | 'role' | 'body'>
