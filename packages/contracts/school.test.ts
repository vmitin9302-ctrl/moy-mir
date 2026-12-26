import { it, expect } from 'vitest'
import { createServer } from 'node:http'
import { schoolApi } from '../../apps/api/school'
import type { SchoolSession } from './index'

it('ограничивает школу, профиль, роль, срок и повторную отправку результата', async () => {
  let time = 0
  const api = schoolApi(
    ':memory:',
    [
      { school: 'Сосна', role: 'teacher', children: [0, 1], key: 'a' },
      { school: 'Сосна', role: 'parent', children: [0], key: 'b' },
      { school: 'Рябина', role: 'teacher', children: [0, 1], key: 'c' },
    ],
    () => time,
  )
  const server = createServer((req, res) => api.handle(req, res, () => res.writeHead(404).end()))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw Error()
  const origin = 'http://127.0.0.1:' + address.port
  const request = (url: string, headers: Record<string, string>, data?: unknown) =>
    fetch(origin + '/api/' + url, {
      method: data ? 'POST' : 'GET',
      headers: { origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
    })
  async function login(key: string) {
    const r = await request('login', {}, { key })
    const { context } = (await r.json()) as SchoolSession
    return { Cookie: r.headers.get('set-cookie')!.split(';')[0], 'X-Context': context }
  }
  try {
    expect((await request('journal', {})).status).toBe(401)
    const teacher = await login('a'),
      parent = await login('b'),
      other = await login('c')
    const task = { child: 0, kind: 'task', body: 'Ферма' }
    const send = (h: Record<string, string>, data?: unknown) => request('journal', h, data)
    expect((await send(teacher, task)).status).toBe(200)
    expect((await send(teacher, { ...task, child: 1 })).status).toBe(200)
    expect(await (await send(other)).json()).toEqual([])
    expect(await (await send(parent)).json()).toHaveLength(1)
    expect((await send(parent, { ...task, child: 1, kind: 'reply' })).status).toBe(403)
    expect((await send(parent, { ...task, role: 'teacher' })).status).toBe(403)
    expect((await send(parent, { ...task, school: 'Рябина' })).status).toBe(403)
    expect((await send(parent, task)).status).toBe(400)
    expect((await send({ ...parent, 'X-Context': other['X-Context'] })).status).toBe(403)
    const outcome = { ...task, kind: 'result', assignment: 1 }
    expect((await send(parent, { ...outcome, assignment: 2 })).status).toBe(400)
    expect((await send(parent, outcome)).status).toBe(200)
    expect((await send(teacher, task)).status).toBe(200)
    expect(await (await send(parent, outcome)).json()).toHaveLength(3)
    expect((await request('logout', parent, {})).status).toBe(200)
    expect((await send(parent)).status).toBe(401)
    time += 3600000
    expect((await send(teacher)).status).toBe(401)
  } finally {
    server.close()
    api.close()
  }
})
