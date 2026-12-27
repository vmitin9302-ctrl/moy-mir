import { lessonDates } from '../../packages/contracts/calendar.ts'
import { closures } from './calendar.ts'
import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import {
  attendance,
  grades,
  type ScheduledLesson,
  type ScheduleAction,
} from '../../packages/contracts/schedule.ts'

function positive(n: unknown) {
  return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 2147483647
}

function valid(a: ScheduleAction) {
  const keys = ['kind', 'child']
  if (a.kind !== 'create') {
    if (!positive(a.id) || !positive(a.version)) return false
    keys.push('id', 'version')
  }
  if (a.kind === 'create') {
    keys.push('children', 'expectedClass', 'count', 'interval')
    if (
      a.expectedClass !== undefined &&
      (typeof a.expectedClass !== 'string' || !a.expectedClass.trim() || a.expectedClass.length > 100)
    )
      return false
    if (
      a.children !== undefined &&
      (!Array.isArray(a.children) ||
        a.children.length > 40 ||
        !a.children.includes(a.child) ||
        new Set(a.children).size !== a.children.length ||
        !a.children.every(Number.isInteger))
    )
      return false
    if (a.count !== undefined && (!positive(a.count) || a.count > 16)) return false
    if (a.interval !== undefined && ![1, 2].includes(a.interval)) return false
  }
  if (a.kind === 'edit' || a.kind === 'cancel') {
    keys.push('following', 'followingVersions')
    if (a.following !== undefined && typeof a.following !== 'boolean') return false
    if (
      a.followingVersions !== undefined &&
      (!a.following ||
        !Array.isArray(a.followingVersions) ||
        a.followingVersions.length > 15 ||
        !a.followingVersions.every((l) => l && positive(l.id) && positive(l.version)) ||
        new Set(a.followingVersions.map((l) => l.id)).size !== a.followingVersions.length)
    )
      return false
  }
  if (a.kind === 'create' || a.kind === 'edit') {
    keys.push('subject')
    if (
      a.subject !== undefined &&
      (typeof a.subject !== 'string' || a.subject.length > 80 || /[\x00-\x1f]/.test(a.subject))
    )
      return false
    keys.push('date', 'start', 'minutes', 'title', 'room')
    if (
      typeof a.title !== 'string' ||
      !a.title.trim() ||
      a.title.length > 120 ||
      typeof a.room !== 'string' ||
      a.room.length > 80 ||
      /[\x00-\x1f]/.test(a.title + a.room) ||
      typeof a.date !== 'string' ||
      !/^20\d\d-\d\d-\d\d$/.test(a.date) ||
      typeof a.start !== 'string' ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.start) ||
      !Number.isInteger(a.minutes) ||
      a.minutes < 5 ||
      a.minutes > 180
    )
      return false
    const day = new Date(a.date + 'T00:00:00Z')
    const [hour, min] = a.start.split(':').map(Number)
    if (
      !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0, 10) !== a.date ||
      hour * 60 + min + a.minutes > 1440
    )
      return false
  } else if (a.kind === 'attendance') {
    keys.push('mark')
    if (a.mark !== null && (typeof a.mark !== 'string' || !Object.hasOwn(attendance, a.mark)))
      return false
  } else if (a.kind === 'grade') {
    keys.push('grade', 'feedback')
    if (a.grade !== null && (typeof a.grade !== 'string' || !Object.hasOwn(grades, a.grade)))
      return false
    if (typeof a.feedback !== 'string' || a.feedback.length > 500 || a.feedback.includes('\0'))
      return false
  } else if (a.kind !== 'cancel') return false
  return Object.keys(a).every((k) => keys.includes(k))
}

// Take locks in pupil order even when two teachers pick the group in different orders.
async function lockPupils(c: PoolClient, school: number, children: number[]) {
  await c.query('SELECT pg_advisory_xact_lock($1,n) FROM unnest($2::integer[]) n ORDER BY n', [
    -school,
    children,
  ])
}

async function save(c: PoolClient, user: Identity, a: ScheduleAction) {
  let id: number
  if (a.kind === 'create') {
    const pupils = a.children ?? [a.child]
    if (!pupils.every((p) => user.children.includes(p))) return 403
    await lockPupils(c, user.school, pupils)
    const classes = await c.query(
      `SELECT p.class_id,g.name FROM pupils p JOIN classes g ON g.id=p.class_id AND g.school=p.school
       WHERE p.school=$1 AND p.child=ANY($2::integer[]) AND NOT p.archived AND NOT g.archived
       ORDER BY p.child FOR SHARE OF p,g`,
      [user.school, pupils],
    )
    if (a.expectedClass !== undefined && classes.rows.some((r) => r.name !== a.expectedClass)) return 409
    if (classes.rowCount !== pupils.length || new Set(classes.rows.map((r) => r.class_id)).size !== 1)
      return 403
    if (lessonDates(a.date, a.count ?? 1, a.interval ?? 1, []).length !== (a.count ?? 1)) return 400
    const dates = lessonDates(a.date, a.count ?? 1, a.interval ?? 1, await closures(c, user.school))
    if (dates.length !== (a.count ?? 1)) return 409
    const created = await c.query(
      `
      WITH batch AS (SELECT gen_random_uuid() AS series)
      INSERT INTO scheduled_lessons(school,child,author,title,room,starts,minutes,subject,
          series,ordinal,repetitions,weeks,group_size,lead_row)
      SELECT $1,pupil,$3,$4,$5,($6::timestamp[])[n],$7,$8,
          batch.series,n,$9,$10,cardinality($2::integer[]),pupil=$11
      FROM batch CROSS JOIN unnest($2::integer[]) pupil CROSS JOIN generate_series(1,$9::integer) n
      RETURNING id,child,ordinal`,
      [
        user.school,
        pupils,
        user.id,
        a.title.trim(),
        a.room.trim(),
        dates.map((day) => day + ' ' + a.start),
        a.minutes,
        a.subject?.trim() ?? '',
        a.count ?? 1,
        a.interval ?? 1,
        a.child,
      ],
    )
    id = created.rows.find((r) => r.child === a.child && r.ordinal === 1).id
  } else {
    id = a.id
    // The caller already holds the author's account lock for this transaction.
    const row = (
      await c.query(
        `SELECT series,ordinal,version,mark,grade,feedback,cancelled,
       to_char(starts,'YYYY-MM-DD') AS day,starts<=timezone($5,clock_timestamp()) AS started
       FROM scheduled_lessons WHERE school=$1 AND child=$2 AND author=$3 AND id=$4 FOR UPDATE`,
        [user.school, a.child, user.id, id, Intl.DateTimeFormat().resolvedOptions().timeZone],
      )
    ).rows[0]
    if (!row) return 403
    if (row.version !== a.version || row.cancelled) return 409
    if (a.kind === 'attendance') {
      if (!row.started || ((a.mark === 'absent' || a.mark === 'excused') && (row.grade || row.feedback)))
        return 409
      await c.query('UPDATE scheduled_lessons SET mark=$1,version=version+1 WHERE id=$2', [a.mark, id])
    } else if (a.kind === 'grade') {
      if (!row.started || row.mark === 'absent' || row.mark === 'excused') return 409
      await c.query('UPDATE scheduled_lessons SET grade=$1,feedback=$2,version=version+1 WHERE id=$3', [
        a.grade,
        a.feedback.trim(),
        id,
      ])
    } else {
      const targets = (
        await c.query(
          `SELECT id,child,ordinal,group_size,mark,grade,feedback,version FROM scheduled_lessons
        WHERE school=$1 AND author=$2 AND series=$3 AND ordinal BETWEEN $4 AND $5 AND NOT cancelled
        ORDER BY ordinal,child FOR UPDATE`,
          [user.school, user.id, row.series, row.ordinal, a.following ? 16 : row.ordinal],
        )
      ).rows
      // Never move a partial group after an assignment has been revoked.
      const sizes = new Map<number, number>()
      for (const t of targets) sizes.set(t.ordinal, 1 + (sizes.get(t.ordinal) ?? 0))
      if (!targets.length || targets.some((t) => sizes.get(t.ordinal) !== t.group_size)) return 403
      // A second tab can change a later occurrence without updating the first.
      // The snapshot checks revisions only. Targets still come from the database.
      if (a.followingVersions) {
        const expected = new Map(a.followingVersions.map((l) => [l.id, l.version]))
        const later = targets.filter((t) => t.child === a.child && t.ordinal > row.ordinal)
        if (expected.size !== later.length || later.some((t) => expected.get(t.id) !== t.version))
          return 409
      }
      if (targets.some((t) => t.mark || t.grade || t.feedback)) return 409
      const ids = targets.map((t) => t.id)
      await lockPupils(c, user.school, [...new Set<number>(targets.map((t) => t.child))])
      if (a.kind === 'cancel') {
        await c.query(
          'UPDATE scheduled_lessons SET cancelled=true,version=version+1 WHERE id=ANY($1::integer[])',
          [ids],
        )
      } else {
        await c.query(
          `UPDATE scheduled_lessons SET title=$1,room=$2,
          starts=(starts::date+($3::date-$4::date))+$5::time,minutes=$6,subject=coalesce($7,subject),
          version=version+1 WHERE id=ANY($8::integer[])`,
          [a.title.trim(), a.room.trim(), a.date, row.day, a.start, a.minutes, a.subject?.trim(), ids],
        )
      }
    }
  }
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
    user.id,
    'schedule.' + a.kind + '.' + id,
  ])
  return 200
}

export async function schedule(c: PoolClient, user: Identity, data?: unknown) {
  if (user.role === 'admin' || user.role === 'director') return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const action = data as ScheduleAction
    if (user.role === 'parent' || !user.children.includes(action.child)) return { status: 403 }
    if (!valid(action)) return { status: 400 }
    if (action.kind === 'create' || action.kind === 'edit')
      await c.query('SELECT pg_advisory_xact_lock_shared(-$1::bigint)', [user.school])
    await c.query('SAVEPOINT schedule_change')
    try {
      const status = await save(c, user, action)
      if (status !== 200) return { status }
    } catch (error) {
      const code = (error as { code: string }).code
      if (!['23P01', '23514'].includes(code)) throw error
      await c.query('ROLLBACK TO SAVEPOINT schedule_change')
      return { status: code === '23P01' ? 409 : 400 }
    }
  }
  const { rows } = await c.query<ScheduledLesson>(
    `SELECT l.id,l.child,l.title,l.room,l.minutes,l.version,l.mark,l.cancelled,
    l.subject,l.series,l.ordinal AS position,l.repetitions AS count,l.weeks AS interval,
    l.series::text||':'||l.ordinal AS occurrence,l.group_size>1 AS "group",l.grade,l.feedback,
    a.role,l.author=$3 AS mine,to_char(l.starts,'YYYY-MM-DD') AS date,to_char(l.starts,'HH24:MI') AS start
    FROM scheduled_lessons l JOIN accounts a ON a.id=l.author
    WHERE l.school=$1 AND l.child=ANY($2::integer[]) ORDER BY l.starts,l.id`,
    [user.school, user.children, user.id],
  )
  if (user.role !== 'parent') {
    const members = new Map<string, number[]>()
    for (const lesson of rows) {
      const list = members.get(lesson.occurrence) ?? []
      list.push(lesson.child)
      members.set(lesson.occurrence, list)
      lesson.participants = list
    }
  }
  return { status: 200, value: rows }
}
