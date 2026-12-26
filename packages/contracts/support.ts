import type { Discipline } from './specialist.ts'
export const difficulties = {
  easy: 'С опорой',
  standard: 'Основной вариант',
  stretch: 'С усложнением',
}
export type Difficulty = keyof typeof difficulties
export const statuses = {
  assigned: 'Назначено',
  reported: 'Есть ответ семьи',
  completed: 'Завершено',
  cancelled: 'Отменено',
}
export type Review = {
  id: number
  exercise: string
  approved: boolean
  basis?: string
  created: number
}
export type Goal = { id: number; title: string; steps: string[]; start: string; end: string }
export type Plan = {
  id: number
  mine: boolean
  discipline: Discipline
  exercise: string
  goal: number
  review: number
  difficulty: Difficulty
  version: number
  created: number
  updated: number
  feedback: string | null
  result: string | null
  state: keyof typeof statuses
}
export type SupportState = { reviews: Review[]; goals: Goal[]; plans: Plan[]; edition: string }
export type SupportAction =
  | { kind: 'list'; child?: number }
  | {
      kind: 'review'
      exercise: string
      edition: string
      previous: number
      basis: string
      approved: boolean
    }
  | {
      kind: 'assign'
      child: number
      edition: string
      exercise: string
      review: number
      difficulty: Difficulty
      goal: number | null
      start?: string
      end?: string
    }
  | { kind: 'report'; child: number; edition: string; id: number; version: number; body: string }
  | {
      kind: 'complete'
      child: number
      edition: string
      id: number
      version: number
      body: string
      completed: number
    }
  | { kind: 'cancel'; child: number; edition: string; id: number; version: number }
