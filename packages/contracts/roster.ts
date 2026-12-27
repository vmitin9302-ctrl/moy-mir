export type Roster = {
  classes: { id: number; name: string }[]
  pupils: { child: number; name: string; classId: number; family?: number; login?: string }[]
  credentials?: { login: string; password: string; expires: string }
}
export type RosterCommand =
  | { op: 'add'; requestId: string; name: string; className: string; family?: number }
  | { op: 'reissue'; requestId: string; family: number }
// Treat older forms (1А, 1-А, 1 класс) as the same existing class.
export function canonicalFirstGrade(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/^1\s+КЛАСС$/, '1')
    .replace(/^1(?:\s*|-)([А-ЯЁ])$/, '1 $1')
}
export const firstGrade = /^1(?: [А-ЯЁ])?$/i
