import { validTrainingReply, type Action, type Entry, type SchoolProfile } from '../contracts'
export const packaged = location.hostname === 'appassets.androidplatform.net'
export const publicPractice = location.pathname === '/school' && location.hash === '#practice'
// The signed APK and the standalone web archive have no demo API.
export const training =
  packaged ||
  publicPractice ||
  (!location.pathname.startsWith('/school') && !!document.querySelector('meta[name="mm-practice"]'))
export function localJournal(action?: Action) {
  const key = 'mm:training:v1'
  const entries: Entry[] = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (action) {
    if (!validTrainingReply(action, entries)) return Response.json({}, { status: 400 })
    const current = entries.find((e) => e.child === action.child && ['task', 'result'].includes(e.kind))
    if (action.kind === 'task' && current?.kind === 'task') return Response.json({}, { status: 409 })
    if (action.kind === 'result') {
      if (
        entries.some(
          (e) => e.kind === 'result' && e.child === action.child && e.assignment === action.assignment,
        )
      )
        return Response.json(entries)
      if (
        current?.kind !== 'task' ||
        current.id !== action.assignment ||
        current.lesson !== action.lesson
      )
        return Response.json({}, { status: 409 })
    }
    const { role, kind, child, body, lesson, assignment } = action
    entries.unshift({
      role,
      kind,
      child,
      body,
      lesson,
      assignment,
      replyTo: action.replyTo,
      id: (entries[0]?.id ?? 0) + 1,
      created: Date.now(),
    })
    localStorage.setItem(key, JSON.stringify(entries))
  }
  return Response.json(entries)
}
// Offline completions contain no name, assignment content, credentials, voice or media.
// Each profile is scoped on the server. After reauthentication the current journal
// must still offer the task. PostgreSQL makes a repeated result idempotent.
function queue(profile: SchoolProfile) {
  const key = 'mm:pending:v1:' + profile.preferenceScope
  function read(): number[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(parsed)) return parsed.filter((id) => Number.isSafeInteger(id) && id > 0)
    } catch {}
    return []
  }
  function save(next: number[]) {
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next))
      else localStorage.removeItem(key)
      return true
    } catch {
      return false
    }
  }
  return {
    read,
    add: (id: number) => save(Array.from(new Set([...read(), id]))),
    // Another tab may have finished a second assignment during our POST.
    remove: (id: number) => save(read().filter((task) => task !== id)),
  }
}
export function recordCompletion(profile?: SchoolProfile, assignment?: number) {
  return !!(
    profile?.role === 'parent' &&
    profile.preferenceScope &&
    assignment &&
    queue(profile).add(assignment)
  )
}
export async function syncCompletions(
  profile: SchoolProfile,
  context: string,
  entries: Entry[],
  signal?: AbortSignal,
) {
  if (!context || !profile.preferenceScope || profile.role !== 'parent') return entries
  const q = queue(profile)
  for (const id of q.read()) {
    signal?.throwIfAborted()
    const task = entries.find((e) => e.kind === 'task' && e.id === id)
    if (
      !task ||
      task.cancelled ||
      !profile.children.includes(task.child) ||
      entries.some((e) => e.assignment === id && e.kind === 'result')
    ) {
      q.remove(id)
      continue
    }
    const r = await fetch('/api/journal', {
      method: 'POST',
      signal,
      headers: {
        'X-Context': context,
        'X-School': String(profile.schoolId),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        kind: 'result',
        assignment: task.id,
        child: task.child,
        lesson: task.lesson ?? 'harvest',
        body: 'Домашний урок пройден. Результат сохранён после восстановления связи.',
      }),
    })
    signal?.throwIfAborted()
    if (r.status === 409) {
      q.remove(id)
      continue
    }
    if (!r.ok) throw Error('sync')
    entries = await r.json()
    signal?.throwIfAborted()
    q.remove(id)
  }
  return entries
}
