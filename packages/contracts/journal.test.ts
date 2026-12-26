import { it, expect } from 'vitest'
import { journal } from '../../apps/api/demo'
it('разделяет пространства, проверяет роли и последовательность задания', () => {
  const db = journal(':memory:')
  const a = { role: 'teacher', child: 0, kind: 'task', body: 'Домой' } as const
  db.add('a', a)
  expect(db.read('b')).toEqual([])
  expect(() => db.add('a', a)).toThrow()
  expect(() => db.add('a', { ...a, role: 'expert', kind: 'note' })).toThrow()
  expect(() => db.add('a', { ...a, child: 1, role: 'parent', kind: 'result', assignment: 1 })).toThrow()
  db.add('a', { ...a, role: 'parent', kind: 'result', assignment: 1 })
  expect(db.read('a')[0].kind).toBe('result')
  db.close()
})
