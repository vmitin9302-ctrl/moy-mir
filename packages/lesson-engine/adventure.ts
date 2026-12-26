import { adventures, type Challenge, type Picture } from '../../content/lessons/adventures'

export function adventure(id: string, home: boolean) {
  if (!Object.hasOwn(adventures, id)) return null
  const course = adventures[id as keyof typeof adventures]
  return {
    version: course.version,
    scenes: home ? course.scenes.slice(0, course.homeCount) : course.scenes,
  }
}
export type Journey = { index: number; answers: Picture[] }
export const initial = (index = 0): Journey => ({ index, answers: [] })
export const solved = (s: Challenge, p: Journey) => s.solution.length === p.answers.length

export function choose(s: Challenge, p: Journey, item: Picture): Journey {
  if (solved(s, p) || !s.options.includes(item) || s.solution[p.answers.length] !== item) return p
  return { ...p, answers: [...p.answers, item] }
}

export function resume(scenes: Challenge[], value: string | null) {
  if (value) {
    try {
      const { index, answers } = JSON.parse(value)
      if (
        Number.isInteger(index) &&
        scenes[index] &&
        Array.isArray(answers) &&
        answers.length <= scenes[index].solution.length
      ) {
        let p = initial(index)
        for (const item of answers) {
          const next = choose(scenes[index], p, item)
          if (next === p) break
          p = next
        }
        return p
      }
    } catch {
      /* Damaged local state starts a new journey. */
    }
  }
  return initial()
}
