export type Roster = {
  classes: { id: number; name: string }[]
  pupils: { child: number; name: string; classId: number; family?: number; login?: string }[]
  credentials?: { login: string; password: string; expires: string }
}
export type RosterCommand =
  | { op: 'add'; requestId: string; name: string; className: string; family?: number }
  | { op: 'reissue'; requestId: string; family: number }
export const firstGrade = /^1(?: [А-ЯЁ])?$/i
