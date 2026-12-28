import { DatabaseSync } from 'node:sqlite'
import type { Connect } from 'vite'
import { lessonIds, validTrainingReply } from '../../packages/contracts/index.ts'
import type { Action, Entry, Role, Kind } from '../../packages/contracts'

const allowed: Record<Role, Kind[]> = {
  admin: [],
  director: [],
  teacher: ['school', 'task', 'note', 'reply'],
  parent: ['result', 'reply'],
  tutor: [],
  speech: [],
  psychologist: ['tip', 'reply'],
  expert: ['tip', 'reply'],
}
export function journal(path: string) {
  const db = new DatabaseSync(path)
  db.exec(
    'CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY, space TEXT, child INTEGER, role TEXT, kind TEXT, body TEXT, created INTEGER); CREATE INDEX IF NOT EXISTS by_space ON entries(space,id)',
  )
  if (!db.prepare("SELECT name FROM pragma_table_info('entries') WHERE name='assignment'").get())
    db.exec('ALTER TABLE entries ADD COLUMN assignment INTEGER')
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS completed_once ON entries(space, child, assignment) WHERE assignment IS NOT NULL',
  )
  if (!db.prepare("SELECT name FROM pragma_table_info('entries') WHERE name='lesson'").get())
    db.exec('ALTER TABLE entries ADD COLUMN lesson TEXT')
  if (!db.prepare("SELECT name FROM pragma_table_info('entries') WHERE name='replyTo'").get())
    db.exec('ALTER TABLE entries ADD COLUMN replyTo INTEGER')
  const list = db.prepare(
    'SELECT id, assignment, lesson, replyTo, child, role, kind, body, created FROM entries WHERE space=? ORDER BY id DESC',
  )
  const insert = db.prepare(
    'INSERT INTO entries(space,child,role,kind,body,created,assignment,lesson,replyTo) VALUES(?,?,?,?,?,?,?,?,?)',
  )
  function read(space: string) {
    return list.all(space) as unknown as Entry[]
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
    if (
      a.lesson !== undefined &&
      (!['task', 'school', 'result'].includes(a.kind) || !lessonIds.some((id) => id === a.lesson))
    )
      throw Error('Неизвестный урок')
    const history = read(space)
    if (!validTrainingReply(a, history)) throw Error('Нет такой записи в дневнике')
    if (a.kind === 'result') {
      if (!Number.isSafeInteger(a.assignment)) throw Error('Нужен номер задания')
      if (
        history.some((e) => e.child === a.child && e.kind === 'result' && e.assignment === a.assignment)
      )
        return
    }
    const current = history.find(
      (e) => e.child === a.child && (e.kind === 'task' || e.kind === 'result'),
    )
    if (a.kind === 'result' && (current?.kind !== 'task' || current.id !== a.assignment))
      throw Error('Нет открытого задания')
    if (a.kind === 'task' && current?.kind === 'task') throw Error('Задание уже назначено')
    if (a.kind === 'result' && a.lesson && a.lesson !== (current?.lesson ?? 'harvest'))
      throw Error('Урок не соответствует заданию')
    insert.run(
      space,
      a.child,
      a.role,
      a.kind,
      a.body.trim(),
      Date.now(),
      a.kind === 'result' ? a.assignment! : null,
      a.kind === 'result' ? (current?.lesson ?? 'harvest') : (a.lesson ?? null),
      a.replyTo ?? null,
    )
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
