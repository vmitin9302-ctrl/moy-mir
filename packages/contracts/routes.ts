import type { Role } from './index'

export type GoalFields = {
  title: string
  steps: string[]
  start: string
  end: string
}
type Progress = { completed: number; recommendation: string }

export type RouteAction = { child: number; requestId?: string } & (
  | ({ kind: 'goal' } & GoalFields)
  | ({ kind: 'revise'; goal: number; version: number } & GoalFields)
  | ({ kind: 'review'; goal: number; version: number; body: string } & Progress)
  | { kind: 'observation'; goal: number; version: number; body: string }
)

type Metadata = { id: number; role: Role; created: number }
export type RouteUpdate = Metadata & { body: string; version?: number; total?: number } & (
    | ({ kind: 'review' } & Progress)
    | { kind: 'observation'; completed: null; recommendation: null }
  )

export type RouteGoal = Metadata &
  GoalFields & {
    child: number
    version?: number
    effective?: number
    mine?: boolean
    versions?: (GoalFields & { version: number; effective: number })[]
    updates: RouteUpdate[]
  }
