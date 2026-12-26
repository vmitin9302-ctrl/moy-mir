import { DatabaseSync } from 'node:sqlite'
import type { Connect } from 'vite'
import type { Action, Entry, Role, Kind } from '../../packages/contracts'

const allowed: Record<Role, Kind[]> = {
  teacher: ['school', 'task', 'note'],
  parent: ['result', 'reply'],
  expert: ['tip'],
}
export function journal(path: string) {
  const db = new DatabaseSync(path)
  db.exec(
    'CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY, space TEXT, child INTEGER, role TEXT, kind TEXT, body TEXT, created INTEGER); CREATE INDEX IF NOT EXISTS by_space ON entries(space,id)',
  )
  const list = db.prepare(
    'SELECT id, child, role, kind, body, created FROM entries WHERE space=? ORDER BY id DESC',
  )
  const insert = db.prepare(
    'INSERT INTO entries(space,child,role,kind,body,created) VALUES(?,?,?,?,?,?)',
  )
  function read(space: string) {
    return list.all(space) as Entry[]
  }
  function add(space: string, a: Action) {
    if (
      !a ||
      ![0, 1].includes(a.child) ||
      !Object.hasOwn(allowed, a.role) ||
      !allowed[a.role].includes(a.kind) ||
      typeof a.body !== 'string' ||
      !a.body.trim() ||
      a.body.length > 1000
    )
      throw Error('Проверьте поля записи')
    const current = read(space).find(
      (e) => e.child === a.child && (e.kind === 'task' || e.kind === 'result'),
    )
    if (a.kind === 'result' && current?.kind !== 'task') throw Error('Нет открытого задания')
    if (a.kind === 'task' && current?.kind === 'task') throw Error('Задание уже назначено')
    insert.run(space, a.child, a.role, a.kind, a.body.trim(), Date.now())
  }
  return { read, add, close: () => db.close() }
}
export function demo(path: string): Connect.NextHandleFunction {
  const store = journal(path)
  return async (req, res, next) => {
    if (req.url !== '/api/demo') return next()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    const key = req.headers['x-demo']
    if (
      typeof key !== 'string' ||
      !/^[a-f0-9-]{36}$/.test(key) ||
      (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)
    ) {
      res.writeHead(403).end('{}')
      return
    }
    try {
      if (req.method === 'POST') {
        let data = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          data += chunk
          if (data.length > 8000) throw Error()
        }
        store.add(key, JSON.parse(data))
      } else if (req.method !== 'GET') {
        res.writeHead(405).end('{}')
        return
      }
      res.end(JSON.stringify(store.read(key)))
    } catch {
      res.writeHead(400).end('{}')
    }
  }
}
