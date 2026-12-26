import { expect, it } from 'vitest'
import { programs, browse, type Discipline } from './specialist'

it('упражнения различаются и имеют занятие и отдельную рекомендацию для семьи', () => {
  const roles = Object.keys(programs) as Discipline[]
  expect(roles.sort()).toEqual(['expert', 'psychologist', 'speech', 'tutor'])
  const items = roles.flatMap((role) => browse(role).map(({ item }) => item))
  expect(items.length).toBeGreaterThanOrEqual(60)
  for (const field of ['id', 'name', 'focus', 'family'] as const)
    expect(new Set(items.map((item) => item[field])).size).toBe(items.length)
  for (const role of roles) {
    expect(browse(role).length).toBeGreaterThanOrEqual(14)
    const skills = programs[role]
    expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length)
    for (const { skill, item } of browse(role)) {
      expect(item.focus.length).toBeGreaterThan(20)
      expect(item.family.length).toBeGreaterThan(20)
      expect(item.family.length).toBeLessThanOrEqual(900)
      expect(skill.id.length).toBeLessThanOrEqual(50)
      expect(item.id.length).toBeLessThanOrEqual(50)
    }
  }
})

it('поиск сочетает навык, текст и роль специалиста, учитывает ё и пробелы', () => {
  expect(browse('speech', '  СЛОВАРЬ   едет ', 'vocabulary').map((x) => x.item.id)).toEqual([
    'verb',
  ])
  expect(browse('speech', 'едет', 'phrase')).toEqual([])
  expect(browse('psychologist', 'КОЛЕСО')).toEqual([])
  expect(browse('speech', 'еще или хватит').map((x) => x.item.id)).toEqual(['more'])
})
