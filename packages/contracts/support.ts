import type { Discipline } from './specialist.ts'
export const difficulties = {
  easy: 'С опорой',
  standard: 'Основной вариант',
  stretch: 'С усложнением',
}
export type Difficulty = keyof typeof difficulties
export const assistance = {
  solo: 'Самостоятельно',
  visual: 'С визуальной подсказкой',
  model: 'С демонстрацией',
  together: 'Совместно со взрослым',
}
export const responses = {
  free: 'Как удобно ребёнку',
  point: 'Указанием на выбор',
  gaze: 'Взглядом',
  card: 'Карточкой',
  gesture: 'Согласованным жестом',
  speech: 'Словом или фразой',
}
export const paces = {
  usual: 'В темпе ребёнка',
  step: 'Один шаг за раз',
  pause: 'С паузами',
}
export type Practice = {
  assistance: keyof typeof assistance
  response: keyof typeof responses
  pace: keyof typeof paces
}
export const defaultPractice: Practice = { assistance: 'solo', response: 'free', pace: 'usual' }

export const responseGuides: Record<Practice['response'], string> = {
  free: 'Спросите, как удобнее ответить. Можно сменить способ в любой момент.',
  point: 'Положите предметы или картинки в пределах досягаемости. Уточните, на что указывает ребёнок.',
  gaze: 'Разнесите варианты. Предварительно договоритесь о сигнале выбора и уточняйте его смысл.',
  card: 'Держите привычную панель или бумажные знаки рядом, в том числе отказ и перерыв.',
  gesture: 'Согласуйте жесты для выбора, отказа и просьбы повторить. Дождитесь сигнала.',
  speech: 'Подождите ответа, примите короткое слово или другой понятный сигнал.',
}
export const paceGuides: Record<Practice['pace'], string> = {
  usual: 'Предложите начать, когда ребёнок будет готов. Не ограничивайте время ответа.',
  step: 'Предлагайте по одному действию. Перед следующим проверьте готовность продолжить.',
  pause: 'После каждого шага предложите отдых. Возвращайтесь к заданию только по согласию.',
}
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
export type Goal = {
  id: number
  version: number
  title: string
  steps: string[]
  start: string
  end: string
}
export type Plan = {
  id: number
  mine: boolean
  discipline: Discipline
  exercise: string
  goal: number
  review: number
  difficulty: Difficulty
  assistance: Practice['assistance'] | null
  response: Practice['response'] | null
  pace: Practice['pace'] | null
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
      practice?: Practice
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
      expectedGoalVersion: number
    }
  | { kind: 'cancel'; child: number; edition: string; id: number; version: number }
