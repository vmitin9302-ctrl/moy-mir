import { prepareFiles, saveFiles } from './attachments.ts'
import type { PoolClient } from 'pg'
import {
  categories,
  lessonIds,
  type Action,
  type Role,
  type Kind,
  type Pupil,
} from '../../packages/contracts/index.ts'

const allowed: Record<Role, Kind[]> = {
  teacher: ['note', 'task', 'school', 'reply'],
  parent: ['reply', 'result'],
  expert: ['tip', 'reply'],
  tutor: ['tip', 'reply'],
  speech: ['tip', 'reply'],
  psychologist: ['tip', 'reply'],
  admin: [],
  director: [],
}
export type Identity = {
  id: number
  school: number
  role: Role
  children: number[]
  pupils: Pupil[]
  name: string
  login: string
  password_hash: string | null
}

export async function diary(
  c: PoolClient,
  user: Identity,
  action?: Omit<Action, 'role'>,
  batch = false,
): Promise<{ status: number; value?: unknown[] }> {
  if (!allowed[user.role]?.length) return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (action !== undefined) {
    if (
      !action ||
      typeof action !== 'object' ||
      !Number.isSafeInteger(action.child) ||
      !user.children.includes(action.child) ||
      'role' in action ||
      'school' in action ||
      !allowed[user.role].includes(action.kind)
    )
      return { status: 403 }
    const { child, kind, body, assignment, replyTo, editId, taskAction, requestId, expectedRevision } =
      action
    const group = action.classTask !== undefined || action.classLesson !== undefined
    if (group) {
      const assign = kind === 'task' && action.classTask === true && action.classLesson === undefined
      const lesson = kind === 'school' && action.classLesson === true && action.classTask === undefined
      if (
        user.role !== 'teacher' ||
        (!assign && !lesson) ||
        batch ||
        taskAction !== undefined ||
        replyTo !== undefined ||
        editId !== undefined ||
        action.attachments
      )
        return { status: 403 }
      // New whole-class board sessions always bind the receipt to the roster
      // shown to the teacher before the adult session was closed.
      if (lesson && (!action.lesson || !requestId || !action.expectedClass || !action.expectedChildren))
        return { status: 400 }
    }
    if (
      requestId !== undefined &&
      (typeof requestId !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId))
    )
      return { status: 400 }
    if (taskAction !== undefined) {
      if (user.role !== 'teacher' || kind !== 'task' || !editId || batch) return { status: 403 }
      if (
        !['revise', 'replace', 'cancel'].includes(taskAction) ||
        (taskAction === 'replace'
          ? !action.lesson
          : action.lesson !== undefined ||
            action.customId !== undefined ||
            action.customVersion !== undefined)
      )
        return { status: 400 }
    }
    if (kind === 'task' && editId !== undefined && !taskAction) return { status: 403 }
    if (
      expectedRevision !== undefined &&
      (!editId ||
        !['note', 'tip', 'reply'].includes(kind) ||
        !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 0 ||
        expectedRevision > 2147483647)
    )
      return { status: 400 }
    if (
      action.expectedClass !== undefined &&
      (!group ||
        typeof action.expectedClass !== 'string' ||
        !action.expectedClass.trim() ||
        action.expectedClass.length > 100)
    )
      return { status: 400 }
    const expected = action.expectedChildren
    if (
      expected !== undefined &&
      (!group ||
        !Array.isArray(expected) ||
        !expected.includes(child) ||
        !expected.every((id) => Number.isSafeInteger(id) && id >= 0) ||
        new Set(expected).size !== expected.length)
    )
      return { status: 400 }
    if (assignment !== undefined && kind !== 'result') return { status: 400 }
    if (
      taskAction !== 'cancel' &&
      (typeof body !== 'string' || !body.trim() || body.length > 1000 || body.includes('\0'))
    )
      return { status: 400 }
    // The authenticated account is locked by school.ts. Resolve a lost response
    // before expanding a class again, since its roster may have changed.
    if (requestId && !batch && (!editId || taskAction)) {
      const previous = (
        await c.query(
          `SELECT kind, body, assignment, reply_to, replaces, lesson, category, visibility
             FROM entries WHERE school=$1 AND child=$2 AND author=$3 AND request_id=$4`,
          [user.school, child, user.id, requestId],
        )
      ).rows[0]
      if (previous) {
        if (
          taskAction === 'cancel' ||
          previous.kind !== kind ||
          previous.body !== body.trim() ||
          previous.reply_to !== (replyTo ?? null) ||
          previous.assignment !== (assignment ?? null) ||
          previous.replaces !== (editId ?? null) ||
          (action.lesson && action.lesson !== previous.lesson) ||
          (action.category && action.category !== previous.category) ||
          (action.visibility && action.visibility !== previous.visibility)
        )
          return { status: 409 }
        return diary(c, user)
      }
    }
    if (group) {
      // Resolve recipients from the current school. A client snapshot can
      // reject a changed class, never add or remove a recipient.
      const { rows } = await c.query(
        `SELECT p.child,g.name FROM pupils p JOIN classes g ON g.id=p.class_id AND g.school=p.school
       WHERE p.school=$1 AND NOT p.archived AND NOT g.archived AND p.class_id=(SELECT class_id FROM pupils WHERE school=$1 AND child=$2 AND NOT archived)
       ORDER BY p.child FOR SHARE OF p,g`,
        [user.school, child],
      )
      const anchor = rows.find((r) => r.child === child)
      if (!anchor || (action.expectedClass !== undefined && anchor.name !== action.expectedClass))
        return { status: 409 }
      if (!rows.every((r) => user.children.includes(r.child))) return { status: 403 }
      if (expected && (rows.length !== expected.length || rows.some((r) => !expected.includes(r.child))))
        return { status: 409 }
      const visible = await c.query(
        'SELECT child FROM membership WHERE school=$1 AND account=$2 AND child=ANY($3::integer[]) AND active ORDER BY child FOR SHARE',
        [user.school, user.id, rows.map((r) => r.child)],
      )
      if (visible.rowCount !== rows.length) return { status: 403 }
      await c.query('SAVEPOINT class_assignment')
      for (const pupil of rows) {
        const issued = await diary(
          c,
          user,
          {
            ...action,
            classTask: undefined,
            classLesson: undefined,
            expectedClass: undefined,
            expectedChildren: undefined,
            child: pupil.child,
          },
          true,
        )
        if (issued.status !== 200) {
          await c.query('ROLLBACK TO SAVEPOINT class_assignment')
          return issued
        }
      }
      await c.query('RELEASE SAVEPOINT class_assignment')
      return diary(c, user)
    }
    let category =
      action.category ??
      (kind === 'tip' ? 'advice' : ['task', 'result', 'reply'].includes(kind) ? 'home' : 'study')
    let visibility = action.visibility ?? 'family'
    if (
      typeof category !== 'string' ||
      !Object.hasOwn(categories, category) ||
      !['family', 'staff'].includes(visibility) ||
      [replyTo, editId].some(
        (id) => id !== undefined && (!Number.isInteger(id) || id < 1 || id > 2147483647),
      ) ||
      (replyTo !== undefined && (kind !== 'reply' || editId !== undefined))
    )
      return { status: 400 }
    if (visibility === 'staff' && (user.role === 'parent' || !['tip', 'note', 'reply'].includes(kind)))
      return { status: 403 }
    let lesson = action.lesson
    if (
      lesson !== undefined &&
      (!['school', 'task', 'result'].includes(kind) ||
        (lesson !== 'custom' && !lessonIds.some((id) => id === lesson)))
    )
      return { status: 400 }
    let snapshot = null
    if (lesson === 'custom' && kind !== 'result') {
      if (
        ![action.customId, action.customVersion].every(
          (n) => Number.isInteger(n) && n! > 0 && n! < 2147483647,
        )
      )
        return { status: 400 }
      const row = (
        await c.query(
          "SELECT id,version,draft FROM lesson_drafts WHERE school=$1 AND id=$2 AND version=$3 AND (author=$4 OR state='published')",
          [user.school, action.customId, action.customVersion, user.id],
        )
      ).rows[0]
      if (!row) return { status: 409 }
      if (kind === 'task') snapshot = { ...row.draft, id: row.id, version: row.version }
    }
    const files = await prepareFiles(action.attachments)
    if (!files || (files.length && (editId !== undefined || !['note', 'tip', 'reply'].includes(kind))))
      return { status: 400 }
    if (replyTo !== undefined) {
      const original = (
        await c.query('SELECT category,visibility FROM entries WHERE school=$1 AND child=$2 AND id=$3', [
          user.school,
          child,
          replyTo,
        ])
      ).rows[0]
      if (!original) return { status: 403 }
      category = original.category
      visibility = original.visibility
    }
    if (kind === 'reply' && user.role !== 'parent' && !replyTo && !editId) return { status: 403 }
    let duplicate = false
    if (editId !== undefined && !taskAction) {
      if (!['note', 'tip', 'reply'].includes(kind)) return { status: 403 }
      const saved = await c.query(
        `INSERT INTO diary_versions(entry,body,request_id)
         SELECT e.id,$1,$7 FROM entries e
         WHERE e.school=$2 AND e.child=$3 AND e.author=$4 AND e.kind=$5 AND e.id=$6
         AND ($8::integer IS NULL OR (SELECT count(*) FROM diary_versions v WHERE v.entry=e.id)=$8)
         ON CONFLICT DO NOTHING`,
        [body.trim(), user.school, child, user.id, kind, editId, requestId, expectedRevision],
      )
      if (!saved.rowCount) {
        const retry = await c.query(
          `SELECT v.body FROM entries e LEFT JOIN diary_versions v ON e.id=v.entry AND v.request_id=$6
           WHERE e.school=$1 AND e.child=$2 AND e.author=$3 AND e.kind=$4 AND e.id=$5`,
          [user.school, child, user.id, kind, editId, requestId],
        )
        if (!retry.rowCount) return { status: 403 }
        return retry.rows[0].body === body.trim() ? diary(c, user) : { status: 409 }
      }
      await c.query("INSERT INTO audit(account,event) VALUES($1,'journal.edit')", [user.id])
    }
    if (kind === 'task' || kind === 'result') {
      await c.query('SELECT pg_advisory_xact_lock($1,$2)', [user.school, child])
      const last = (
        await c.query(
          "SELECT id,kind,lesson,cancelled_at FROM entries WHERE school=$1 AND child=$2 AND kind IN ('task','result') ORDER BY id DESC LIMIT 1",
          [user.school, child],
        )
      ).rows[0]
      const active = last?.kind === 'task' && !last.cancelled_at
      if (taskAction) {
        const original = (
          await c.query(
            `SELECT lesson,custom,category,body FROM entries
             WHERE school=$1 AND child=$2 AND author=$3 AND id=$4 AND kind='task'`,
            [user.school, child, user.id, editId],
          )
        ).rows[0]
        if (!original) return { status: 403 }
        if (!active || last.id !== editId) return { status: 409 }
        if (taskAction === 'revise') {
          if (body.trim() === original.body) return { status: 400 }
          lesson = original.lesson
          snapshot = original.custom
        }
        category = original.category
        const cancelled = await c.query(
          `UPDATE entries SET cancelled_at=clock_timestamp()
           WHERE school=$1 AND child=$2 AND author=$3 AND id=$4 AND kind='task' AND cancelled_at IS NULL`,
          [user.school, child, user.id, editId],
        )
        if (!cancelled.rowCount) return { status: 409 }
        if (taskAction === 'cancel') {
          await c.query("INSERT INTO audit(account,event) VALUES($1,'journal.cancel')", [user.id])
          return diary(c, user)
        }
      } else if (kind === 'task' && active) return { status: 409 }
      if (kind === 'result') {
        if (!Number.isSafeInteger(assignment) || assignment! < 1 || assignment! > 2147483647)
          return { status: 400 }
        duplicate = !!(
          await c.query('SELECT 1 FROM entries WHERE school=$1 AND child=$2 AND assignment=$3', [
            user.school,
            child,
            assignment,
          ])
        ).rowCount
        if (!duplicate && lesson && lesson !== (last?.lesson ?? 'harvest')) return { status: 409 }
        lesson = last?.lesson ?? 'harvest'
        if (!duplicate && (!active || last.id !== assignment)) return { status: 409 }
      }
    }
    if (!duplicate && (!editId || taskAction)) {
      const inserted = await c.query(
        `INSERT INTO entries(school,child,author,kind,body,assignment,category,visibility,reply_to,lesson,custom,replaces,request_id)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
        [
          user.school,
          child,
          user.id,
          kind,
          body.trim(),
          kind === 'result' ? assignment : null,
          category,
          visibility,
          replyTo ?? null,
          lesson ?? null,
          snapshot,
          editId ?? null,
          requestId,
        ],
      )
      await saveFiles(c, inserted.rows[0].id, files)
      await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
        user.id,
        'journal.' + (taskAction ?? kind),
      ])
    }
  }
  if (batch) return { status: 200 }
  const { rows } = await c.query(
    `SELECT e.id,e.child,e.lesson,e.replaces,e.cancelled_at IS NOT NULL AS cancelled,
  floor(extract(epoch from e.cancelled_at)*1000)::double precision AS "cancelledAt",
  CASE WHEN e.kind='task' AND e.cancelled_at IS NULL AND NOT EXISTS(SELECT 1 FROM entries r WHERE r.school=e.school AND r.child=e.child AND r.assignment=e.id) THEN e.custom END AS custom,e.kind,e.body,e.assignment,a.role, e.category,e.visibility,e.reply_to AS "replyTo", e.author=$3 AS mine,
  ARRAY(SELECT json_build_object('id',f.id,'name',f.name,'mime',f.mime,'size',octet_length(f.content))
        FROM diary_files f WHERE f.entry=e.id ORDER BY f.slot) AS attachments,
  ARRAY(SELECT json_build_object('body',v.body,'created',floor(extract(epoch from v.created)*1000)::double precision)
        FROM diary_versions v WHERE v.entry=e.id ORDER BY v.id DESC) AS versions,
  floor(extract(epoch from e.created)*1000)::double precision AS created
  FROM entries e JOIN accounts a ON a.id=e.author
  WHERE e.school=$1 AND e.child=ANY($2::integer[]) ORDER BY e.id DESC`,
    [user.school, user.children, user.id],
  )
  return {
    status: 200,
    value: rows.map(({ versions, ...entry }) => ({
      ...entry,
      body: versions[0]?.body ?? entry.body,
      history: versions.length
        ? [...versions.slice(1), { body: entry.body, created: entry.created }]
        : [],
    })),
  }
}
