import type { Role } from './index'

export type GoalFields = {
  title: string
  steps: string[]
  start: string
  end: string
}
type Progress = { completed: number; recommendation: string }

export type RouteAction = { child: number } & (
  | ({ kind: 'goal' } & GoalFields)
  | ({ kind: 'review'; goal: number; body: string } & Progress)
  | { kind: 'observation'; goal: number; body: string }
)

type Metadata = { id: number; role: Role; created: number }
export type RouteUpdate = Metadata & { body: string } & (
    | ({ kind: 'review' } & Progress)
    | { kind: 'observation'; completed: null; recommendation: null }
  )

export type RouteGoal = Metadata &
  GoalFields & {
    child: number
    updates: RouteUpdate[]
  }
