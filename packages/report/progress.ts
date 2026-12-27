import type { RouteGoal, RouteUpdate } from '../contracts/routes'

export function calendarDay(time: number) {
  const d = new Date(time)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

function validDay(day: string) {
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(day)) return false
  const date = new Date(day + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
}

type GoalSummary = {
  id: number
  title: string
  start: string
  end: string
  total: number
  completed: number | null
  history: RouteUpdate[]
  version: number
}

// Only a change in the steps starts a new assessment. Correcting a title
// or extending a deadline does not change what a pupil has already mastered.
export function applicableReview(goal: RouteGoal, history = goal.updates, current = goal.version ?? 1) {
  const latest = history.find((u) => u.kind === 'review')
  if (!latest) return
  const version = latest.version ?? 1
  if (version === current) return latest
  const list = [...(goal.versions ?? []), goal]
  const steps = list.find((v) => v.version === current)?.steps
  if (!steps || version > current) return
  const changed = list.some(
    (v) =>
      (v.version ?? 1) >= version &&
      (v.version ?? 1) < current &&
      (v.steps.length !== steps.length || v.steps.some((step, i) => step !== steps[i])),
  )
  return changed ? undefined : latest
}

export function progressReport(goals: RouteGoal[], child: number, from: string, to: string) {
  if (!validDay(from) || !validDay(to) || from > to) return null
  const items: GoalSummary[] = []
  let reviews = 0,
    observations = 0,
    assessed = 0,
    completed = 0,
    steps = 0

  for (const goal of goals) {
    if (goal.child !== child || calendarDay(goal.created) > to) continue
    const current =
      goal.effective && calendarDay(goal.effective) > to
        ? goal.versions?.find((v) => calendarDay(v.effective) <= to)
        : goal
    if (!current) continue
    const history = goal.updates
      .filter((u) => {
        const day = calendarDay(u.created)
        return day >= from && day <= to
      })
      .sort((a, b) => b.created - a.created || b.id - a.id)
    // A review may be recorded after the planned end of the goal.
    if (!history.length && (current.start > to || current.end < from)) continue
    const version = current.version ?? 1
    const latest = applicableReview(goal, history, version)
    const total = current.steps.length
    items.push({
      id: goal.id,
      title: current.title,
      start: current.start,
      end: current.end,
      version,
      total,
      completed: latest?.completed ?? null,
      history,
    })
    for (const entry of history) {
      if (entry.kind === 'review') reviews++
      else observations++
    }
    // Reviews are cumulative within each goal. Unevaluated goals have no numeric score.
    if (latest) {
      assessed++
      completed += latest.completed
      steps += total
    }
  }
  return { items, reviews, observations, assessed, completed, steps }
}
