export type SchoolClosure = {
  id: number
  type: 'holiday' | 'vacation'
  name: string
  from: string
  to: string
}
export type CalendarAction =
  | ({ kind: 'add' } & Omit<SchoolClosure, 'id'>)
  | { kind: 'remove'; id: number }
export const closedOn = (periods: SchoolClosure[], date: string) =>
  periods.find((p) => date >= p.from && date <= p.to)

// Advance by the original weekly cadence, including when the first date is a closure.
export function lessonDates(start: string, count: number, interval: number, periods: SchoolClosure[]) {
  const dates: string[] = []
  const cursor = new Date(start + 'T00:00:00Z')
  if (!Number.isFinite(cursor.getTime())) return dates
  const ranges = periods.slice().sort((a, b) => a.from.localeCompare(b.from))
  let i = 0
  while (dates.length < count && cursor.getUTCFullYear() < 2100) {
    const day = cursor.toISOString().slice(0, 10)
    while (i < ranges.length && ranges[i].to < day) i++
    const closed = i < ranges.length && ranges[i].from <= day
    if (!closed) dates.push(day)
    if (count === 1) break
    cursor.setUTCDate(cursor.getUTCDate() + 7 * interval)
  }
  return dates
}
