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

it('ответы в тренировке привязаны к записи того же ребёнка и пространства', () => {
  const db = journal(':memory:')
  try {
    db.add('demo', { child: 1, role: 'psychologist', kind: 'tip', body: 'Как настроение?' })
    const reply = { child: 1, role: 'parent', kind: 'reply', body: 'Хорошее', replyTo: 1 } as const
    expect(() => db.add('other', reply)).toThrow()
    expect(() => db.add('demo', { ...reply, child: 0 })).toThrow()
    expect(() => db.add('demo', { ...reply, kind: 'tip', role: 'expert' })).toThrow()
    expect(() => db.add('demo', { ...reply, role: 'teacher', replyTo: undefined })).toThrow()
    db.add('demo', reply)
    db.add('demo', { ...reply, role: 'expert', replyTo: 2 })
    expect(db.read('demo').map((e) => e.replyTo)).toEqual([2, 1, null])
  } finally {
    db.close()
  }
})
