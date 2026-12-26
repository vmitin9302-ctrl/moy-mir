import type { SchoolProfile } from '../contracts'
import type { RouteGoal } from '../contracts/routes'
import { grades, type ScheduledLesson, type Grade } from '../contracts/schedule'
import { progressReport } from './progress'

export type Scope = 'pupil' | 'class'
export function coveredChildren(profile: SchoolProfile, child: number, scope: Scope) {
  const assigned = new Set(profile.children)
  const selected = profile.pupils.find((p) => p.child === child)
  if (!selected || !assigned.has(child) || ['admin', 'director'].includes(profile.role))
    return new Set<number>()
  if (profile.role === 'parent' || scope !== 'class' || !selected.className) return new Set([child])
  return new Set(
    profile.pupils
      .filter((p) => p.className === selected.className && assigned.has(p.child))
      .map((p) => p.child),
  )
}

const msPerDay = 86400000
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)

function dateNumber(day: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(day)) return NaN
  const value = Date.parse(day + 'T00:00:00Z')
  return Number.isFinite(value) && iso(value) === day ? value : NaN
}

function totals(rows: ScheduledLesson[]) {
  const byGrade: Record<Grade, number> = {
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
    mastered: 0,
    support: 0,
    practice: 0,
  }
  const byMark = { present: 0, late: 0, absent: 0, excused: 0 }
  const events = new Set<string>()
  for (const row of rows) {
    if (row.grade && Object.hasOwn(grades, row.grade)) byGrade[row.grade]++
    if (row.mark && Object.hasOwn(byMark, row.mark)) byMark[row.mark]++
    events.add(row.occurrence || String(row.id))
  }
  const numeric = byGrade[2] + byGrade[3] + byGrade[4] + byGrade[5]
  const score = byGrade[2] * 2 + byGrade[3] * 3 + byGrade[4] * 4 + byGrade[5] * 5
  const qualitative = byGrade.mastered + byGrade.support + byGrade.practice
  const visited = byMark.present + byMark.late
  const marked = visited + byMark.absent + byMark.excused
  return {
    byGrade,
    byMark,
    numeric,
    qualitative,
    average: numeric ? score / numeric : null,
    visited,
    marked,
    attendance: marked ? (100 * visited) / marked : null,
    events: events.size,
    scheduled: rows.length,
  }
}

function groupBy<T, K>(items: T[], key: (value: T) => K) {
  const groups = new Map<K, T[]>()
  for (const item of items) {
    const id = key(item)
    const group = groups.get(id)
    if (group) group.push(item)
    else groups.set(id, [item])
  }
  return groups
}

function routeTotals(goals: RouteGoal[], from: string, to: string) {
  let completed = 0,
    steps = 0,
    assessed = 0,
    planned = 0
  for (const [child, items] of groupBy(goals, (g) => g.child)) {
    const report = progressReport(items, child, from, to)
    if (!report) continue
    completed += report.completed
    steps += report.steps
    assessed += report.assessed
    planned += report.items.length
  }
  return { completed, steps, assessed, planned }
}

export function analytics(
  schedule: ScheduledLesson[],
  routes: RouteGoal[],
  profile: SchoolProfile,
  child: number,
  scope: Scope,
  from: string,
  to: string,
) {
  const first = dateNumber(from),
    last = dateNumber(to)
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) return null
  // Date-only arithmetic keeps comparison windows equal across daylight saving transitions.
  const days = (last - first) / msPerDay + 1
  const previousFrom = iso(first - days * msPerDay)
  const previousTo = iso(first - msPerDay)
  const ids = coveredChildren(profile, child, scope)
  const goals = routes.filter((g) => ids.has(g.child))
  const valid = schedule.filter(
    (l) => !l.cancelled && ids.has(l.child) && l.date >= previousFrom && l.date <= to,
  )
  const current = valid.filter((l) => l.date >= from)
  const previous = valid.filter((l) => l.date < from)
  const buckets = Math.min(6, days)
  const trend = Array.from({ length: buckets }, (_, i) => {
    const start = iso(first + Math.floor((i * days) / buckets) * msPerDay)
    const end = iso(first + (Math.floor(((i + 1) * days) / buckets) - 1) * msPerDay)
    return { start, end, ...totals(current.filter((l) => l.date >= start && l.date <= end)) }
  })
  const groups = groupBy(current, (l) => l.subject?.trim() || l.title.trim())
  const subjects = [...groups]
    .map(([name, rows]) => ({ name, ...totals(rows) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  return {
    pupilCount: ids.size,
    subjects,
    trend,
    previousFrom,
    previousTo,
    current: { ...totals(current), routes: routeTotals(goals, from, to) },
    previous: { ...totals(previous), routes: routeTotals(goals, previousFrom, previousTo) },
  }
}
