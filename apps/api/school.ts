import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Connect } from 'vite'
import type { Action, SchoolProfile, Role } from '../../packages/contracts'
import { journal } from './demo.ts'

type Account = SchoolProfile & { key: string }
const token = () => randomBytes(32).toString('base64url')
export function accounts(dir: string): Account[] {
  const file = join(dir, 'school-keys.json')
  if (!existsSync(file)) {
    const rows: Account[] = []
    for (const school of ['Сосна', 'Рябина']) {
      const add = (role: Role, children: number[]) => rows.push({ school, role, children, key: token() })
      add('teacher', [0, 1])
      add('parent', [0])
      add('parent', [1])
      add('expert', [0])
    }
    writeFileSync(file, JSON.stringify(rows, null, 2), { flag: 'wx', mode: 0o600 })
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
export function schoolApi(path: string, users: Account[], now = Date.now) {
  const store = journal(path)
  const sessions = new Map<string, { profile: SchoolProfile; until: number; context: string }>()
  const failures: number[] = []
  const handle: Connect.NextHandleFunction = async (req, res, next) => {
    if (req.url === '/') {
      res.writeHead(302, { Location: '/school' }).end()
      return
    }
    if (!req.url?.startsWith('/api/')) return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    const reply = (status: number, value: unknown = {}) => {
      res.writeHead(status).end(JSON.stringify(value))
    }
    const origin = req.headers.origin
    if ((origin || req.method === 'POST') && origin !== 'http://' + req.headers.host) return reply(403)
    if (req.headers['sec-fetch-site'] === 'cross-site') return reply(403)
    const id = req.headers.cookie?.match(/(?:^|; *)mm_school=([A-Za-z0-9_-]+)/)?.[1] ?? ''
    for (const [k, s] of sessions) if (s.until <= now()) sessions.delete(k)
    const current = sessions.get(id)
    try {
      let data: (Omit<Action, 'role'> & { key?: string }) | undefined
      if (req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) return reply(415)
        req.setEncoding('utf8')
        let raw = ''
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > 8000) return reply(413)
        }
        data = JSON.parse(raw)
      } else if (req.method !== 'GET') return reply(405)
      if (req.url === '/api/login' && req.method === 'POST') {
        while (failures.length && failures[0] <= now() - 60000) failures.shift()
        if (failures.length >= 10) return reply(429)
        const user = users.find((u) => u.key === data?.key)
        if (!user) {
          failures.push(now())
          return reply(401)
        }
        sessions.delete(id)
        const sid = token()
        const { school, role, children } = user
        const session = { profile: { school, role, children }, context: token(), until: now() + 3600000 }
        sessions.set(sid, session)
        res.setHeader(
          'Set-Cookie',
          'mm_school=' + sid + '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600',
        )
        return reply(200, session)
      }
      if (!current) return reply(401)
      if (req.headers['x-context'] !== current.context) return reply(403)
      if (req.url === '/api/logout' && req.method === 'POST') {
        sessions.delete(id)
        res.setHeader('Set-Cookie', 'mm_school=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0')
        return reply(200)
      }
      if (req.url !== '/api/journal') return reply(404)
      const { role, school, children } = current.profile
      if (data !== undefined) {
        if (!data || !children.includes(data.child) || 'role' in data || 'school' in data)
          return reply(403)
        store.add(school, { ...data, role })
      }
      return reply(
        200,
        store.read(school).filter((e) => children.includes(e.child)),
      )
    } catch {
      return reply(400)
    }
  }
  return { handle, close: store.close }
}
