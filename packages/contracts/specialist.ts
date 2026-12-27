import { collections } from './specialistActivities.ts'
export const domains = {
  defect: 'Дефектология',
  speech: 'Логопедия',
  psych: 'Психология',
  tutor: 'Сопровождение тьютором',
  self: 'Самостоятельность',
  social: 'Социальные навыки',
  attention: 'Внимание и память',
  aac: 'Альтернативная коммуникация',
}
export type Domain = keyof typeof domains
export type Discipline = 'expert' | 'speech' | 'psychologist' | 'tutor'
export const levels = {
  together: 'Вместе со взрослым',
  hint: 'С подсказкой',
  visual: 'С визуальной подсказкой',
  model: 'С демонстрацией',
  solo: 'Самостоятельно',
}
export type Observation = {
  id: number
  child: number
  skill: string
  exercise: string
  level: keyof typeof levels
  note: string
  created: number
}
export type Exercise = {
  id: string
  name: string
  domain: Domain
  goal: string
  materials: string
  focus: string
  solo: string
  hint: string
  model: string
  together: string
  record: string
  easy: string
  stretch: string
  family: string
}
export type Skill = { id: string; title: string; exercises: Exercise[] }

export const programs: Record<Discipline, Skill[]> = {
  expert: [],
  speech: [],
  tutor: [],
  psychologist: [],
}
for (const { role, id, title, cases, ...technique } of collections) {
  programs[role].push({ id, title, exercises: cases.map((item) => ({ ...technique, ...item })) })
}

export const disciplines: Record<Discipline, string> = {
  expert: 'Дефектолог',
  speech: 'Логопед',
  psychologist: 'Психолог',
  tutor: 'Тьютор',
}
export const exercises = new Map(
  (Object.keys(programs) as Discipline[]).flatMap((role) =>
    programs[role].flatMap((skill) =>
      skill.exercises.map((item) => [item.id, { role, skill, item }] as const),
    ),
  ),
)

export function browse(role: Discipline, search = '', skillId = '', domain = '') {
  const normalize = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е')
  const words = normalize(search).trim().split(/\s+/)
  return programs[role]
    .filter((skill) => !skillId || skill.id === skillId)
    .flatMap((skill) =>
      skill.exercises
        .filter((item) => {
          if (domain && item.domain !== domain) return false
          const text = normalize(
            [
              skill.title,
              domains[item.domain],
              item.name,
              item.goal,
              item.materials,
              item.focus,
              item.family,
            ].join(' '),
          )
          return words.every((word) => text.includes(word))
        })
        .map((item) => ({ skill, item })),
    )
}
