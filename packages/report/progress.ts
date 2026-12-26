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
    const history = goal.updates
      .filter((u) => {
        const day = calendarDay(u.created)
        return day >= from && day <= to
      })
      .sort((a, b) => b.created - a.created || b.id - a.id)
    // A review may be recorded after the planned end of the goal.
    if (!history.length && (goal.start > to || goal.end < from)) continue
    const latest = history.find((u) => u.kind === 'review')
    const total = goal.steps.length
    items.push({
      id: goal.id,
      title: goal.title,
      start: goal.start,
      end: goal.end,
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
