import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import type {
  Inbox,
  Contact,
  Message,
  MessageAction,
  Notice,
  DialogPage,
} from '../../packages/contracts/messages.ts'

export const alerts = `
WITH feed AS (
  SELECT 'd:'||e.id||':'||CASE WHEN e.cancelled_at IS NOT NULL THEN 'cancel' ELSE coalesce(v.id,0)::text END AS token,e.school,e.child,'diary' AS category,
    CASE WHEN e.cancelled_at IS NOT NULL THEN 'Домашнее задание отменено'
      WHEN e.replaces IS NOT NULL THEN 'Домашнее задание изменено'
      WHEN v.id IS NOT NULL THEN 'Запись изменена'
      WHEN e.kind='task' THEN 'Домашнее задание'
      WHEN e.kind='tip' THEN 'Рекомендация специалиста'
      WHEN e.kind='reply' THEN 'Ответ в дневнике'
      ELSE 'Запись в дневнике' END AS title,
    left(coalesce(v.body,e.body),140) AS detail,coalesce(e.cancelled_at,v.created,e.created) AS stamp
  FROM entries e JOIN accounts a ON a.id=e.author
  LEFT JOIN LATERAL (SELECT id,body,created FROM diary_versions WHERE entry=e.id ORDER BY id DESC LIMIT 1) v ON true
  WHERE e.school=$2 AND e.visibility='family' AND a.role<>'parent'
    AND NOT EXISTS (SELECT FROM entries newer WHERE newer.replaces=e.id)
  UNION ALL
  SELECT 's:'||id||':'||version,school,child,CASE WHEN NOT cancelled AND (grade IS NOT NULL OR feedback<>'' OR mark IS NOT NULL) THEN 'results' ELSE 'schedule' END,
    CASE WHEN cancelled THEN 'Занятие отменено'
      WHEN grade IS NOT NULL OR feedback<>'' THEN 'Результат занятия'
      WHEN mark IS NOT NULL THEN 'Посещаемость'
      WHEN version>1 THEN 'Расписание изменено'
      ELSE 'Новое занятие' END,
    to_char(starts,'DD.MM.YYYY HH24:MI')||' · '||title,changed_at
  FROM scheduled_lessons WHERE school=$2
  UNION ALL
  SELECT 'c:'||c.id,c.school,p.child,'calendar',CASE WHEN category='holiday' THEN 'Праздник' ELSE 'Каникулы' END,
    c.name||' · '||to_char(first_day,'DD.MM.YYYY')||CASE WHEN last_day=first_day THEN '' ELSE ' — '||to_char(last_day,'DD.MM.YYYY') END,c.announced
  FROM school_closures c CROSS JOIN unnest($3::int[]) AS p(child) WHERE c.school=$2
  UNION ALL
  SELECT 'g:'||id||CASE WHEN version=1 THEN '' ELSE ':'||version END,school,child,'routes',
    CASE WHEN version=1 THEN 'Новая цель в маршруте' ELSE 'Цель в маршруте изменена' END,
    title,coalesce(changed_at,created) FROM route_goals WHERE school=$2
  UNION ALL
  SELECT 'r:'||id,school,child,'routes','Обновление маршрута',left(recommendation,140),created
  FROM route_updates WHERE school=$2 AND kind='review'
)
SELECT token AS id,child,title,detail,r.account IS NOT NULL AS read,
  floor(extract(epoch FROM stamp)*1000)::double precision AS created
FROM feed LEFT JOIN (SELECT * FROM notification_reads WHERE account=$1) r USING(school,child,token)
LEFT JOIN (SELECT school,child,diary,schedule,results,routes,calendar FROM notification_settings WHERE account=$1) prefs USING(school,child)
WHERE child=ANY($3::int[]) AND coalesce(CASE category
  WHEN 'diary' THEN prefs.diary WHEN 'schedule' THEN prefs.schedule WHEN 'results' THEN prefs.results
  WHEN 'routes' THEN prefs.routes WHEN 'calendar' THEN prefs.calendar END,true)
ORDER BY stamp DESC,token`

export async function unreadCount(c: PoolClient, user: Identity) {
  if (!['teacher', 'speech', 'tutor', 'expert', 'psychologist', 'parent'].includes(user.role))
    return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const scope = [user.id, user.school, user.children]
  const direct = await c.query(
    'SELECT count(*)::int AS n FROM private_messages WHERE recipient=$1 AND school=$2 AND child=ANY($3::int[]) AND NOT seen',
    scope,
  )
  const notices =
    user.role === 'parent'
      ? (await c.query(`SELECT count(*)::int AS n FROM (${alerts}) a WHERE NOT a.read`, scope)).rows[0].n
      : 0
  return { status: 200, value: { unread: direct.rows[0].n + notices } }
}

export async function messages(
  c: PoolClient,
  user: Identity,
  data?: unknown,
): Promise<{ status: number; value?: Inbox }> {
  if (!['teacher', 'speech', 'tutor', 'expert', 'psychologist', 'parent'].includes(user.role))
    return { status: 403 }
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const scope = [user.id, user.school, user.children]
  const contacts = (
    await c.query<Contact>(
      `
    SELECT other.account AS id, other.role, other.child,0 AS unread
    FROM message_members self JOIN message_members other USING (school,child)
    WHERE self.account=$1 AND self.school=$2 AND self.child=ANY($3::int[])
      AND (self.role='parent')<>(other.role='parent')
    ORDER BY other.child,other.account`,
      scope,
    )
  ).rows
  const notifications = user.role === 'parent' ? (await c.query<Notice>(alerts, scope)).rows : []
  let page: DialogPage | undefined
  let replayed = false
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const action = data as MessageAction
    const { child, kind } = action
    if (!user.children.includes(child)) return { status: 403 }
    if (kind === 'page') {
      if (
        Object.keys(action).some(
          (key) => !['kind', 'child', 'peer', 'before', 'query', 'unreadOnly'].includes(key),
        ) ||
        (action.before !== undefined &&
          (!Number.isInteger(action.before) || action.before < 1 || action.before > 2147483647)) ||
        (action.query !== undefined &&
          (typeof action.query !== 'string' ||
            action.query.length > 120 ||
            action.query.includes('\0'))) ||
        (action.unreadOnly !== undefined && typeof action.unreadOnly !== 'boolean')
      )
        return { status: 400 }
      if (action.peer !== undefined && !contacts.some((c) => c.child === child && c.id === action.peer))
        return { status: 403 }
      page = action
    } else if (kind === 'send') {
      if (Object.keys(action).some((key) => !['kind', 'to', 'child', 'body', 'requestId'].includes(key)))
        return { status: 400 }
      if (!contacts.some((p) => p.id === action.to && p.child === child)) return { status: 403 }
      if (
        (action.requestId !== undefined &&
          (typeof action.requestId !== 'string' ||
            !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(action.requestId))) ||
        typeof action.body !== 'string' ||
        !action.body.trim() ||
        action.body.length > 1200 ||
        action.body.includes('\0')
      )
        return { status: 400 }
      const params = [user.school, child, user.id, action.to, action.body.trim(), action.requestId]
      const inserted = await c.query(
        `INSERT INTO private_messages(school,child,sender,recipient,body,request_id)
         VALUES($1,$2,$3,$4,$5,$6)
         ON CONFLICT(sender, request_id) WHERE request_id IS NOT NULL DO NOTHING`,
        params,
      )
      if (!inserted.rowCount) {
        const receipt = await c.query(
          `SELECT 1 FROM private_messages
           WHERE school=$1 AND child=$2 AND sender=$3 AND recipient=$4 AND body=$5 AND request_id=$6`,
          params,
        )
        if (!receipt.rowCount) return { status: 409 }
        // A retry must not produce a second audit event, message or push.
        replayed = true
      }
    } else if (kind === 'readAll') {
      if (Object.keys(action).some((key) => !['kind', 'child'].includes(key))) return { status: 400 }
      await c.query(
        'UPDATE private_messages SET seen=true WHERE school=$1 AND child=$2 AND recipient=$3 AND NOT seen',
        [user.school, child, user.id],
      )
      const notes = notifications.filter((n) => n.child === child && !n.read)
      if (notes.length) {
        await c.query(
          'INSERT INTO notification_reads(account,school,child,token) SELECT $1,$2,$3,unnest($4::text[]) ON CONFLICT DO NOTHING',
          [user.id, user.school, child, notes.map((n) => n.id)],
        )
        for (const n of notes) n.read = true
      }
    } else if (kind === 'read') {
      if (Object.keys(action).some((key) => !['kind', 'ids', 'child'].includes(key)))
        return { status: 400 }
      const { ids } = action
      if (
        !Array.isArray(ids) ||
        !ids.length ||
        ids.length > 100 ||
        ids.some((id) => typeof id !== 'string' || id.length > 50 || id.includes('\0'))
      )
        return { status: 400 }
      const notes = notifications.filter((n) => n.child === child && ids.includes(n.id))
      const received = (
        await c.query<{ token: string }>(
          "SELECT 'm:'||id AS token FROM private_messages WHERE school=$1 AND child=$2 AND recipient=$3 AND ('m:'||id)=ANY($4::text[])",
          [user.school, child, user.id, ids],
        )
      ).rows
      if (notes.length + received.length !== new Set(ids).size) return { status: 403 }
      if (received.length)
        await c.query(
          "UPDATE private_messages SET seen=true WHERE school=$1 AND child=$2 AND recipient=$3 AND ('m:'||id)=ANY($4::text[])",
          [user.school, child, user.id, ids],
        )
      if (notes.length) {
        await c.query(
          'INSERT INTO notification_reads(account,school,child,token) SELECT $1,$2,$3,unnest($4::text[]) ON CONFLICT DO NOTHING',
          [user.id, user.school, child, notes.map((n) => n.id)],
        )
        for (const n of notes) n.read = true
      }
    } else return { status: 400 }
    if (!page && !replayed)
      await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'messages.' + kind])
  }
  const counts = await c.query<{ child: number; sender: number; n: number }>(
    `SELECT child,sender,count(*)::int AS n FROM private_messages
     WHERE recipient=$1 AND school=$2 AND child=ANY($3::int[]) AND NOT seen
     GROUP BY child,sender ORDER BY max(id) DESC`,
    scope,
  )
  const byChild: Record<number, number> = {}
  let unread = 0
  for (const { child, sender, n } of counts.rows) {
    const contact = contacts.find((c) => c.child === child && c.id === sender)
    if (contact) contact.unread = n
    byChild[child] = (byChild[child] ?? 0) + n
    unread += n
  }
  const peer = page
    ? (page.peer ??
      counts.rows.find((c) => c.child === page.child)?.sender ??
      contacts.find((c) => c.child === page.child)?.id)
    : undefined
  // Explicit Cyrillic folding also works on databases created with the C locale.
  const search = page?.query?.trim().toLowerCase().replaceAll('ё', 'е') ?? ''
  const size = 20
  const messages = (
    await c.query<Message>(
      `
    SELECT id,child,sender=$1 AS mine,CASE WHEN sender=$1 THEN recipient ELSE sender END AS peer,
      body,seen AS read,floor(extract(epoch FROM created)*1000)::double precision AS created
    FROM private_messages WHERE school=$2 AND child=ANY($3::int[]) AND $1 IN (sender,recipient)
      AND ($4::int IS NULL OR child=$4)
      AND ($5::int IS NULL OR id<$5)
      AND ($6::int IS NULL OR sender=$6 OR recipient=$6)
      AND (NOT $7::boolean OR (recipient=$1 AND NOT seen))
      AND ($8::text='' OR strpos(translate(lower(body),'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯё','абвгдеежзийклмнопрстуфхцчшщъыьэюяе'),$8)>0)
    ORDER BY id DESC LIMIT $9`,
      [
        ...scope,
        page?.child ?? null,
        page?.before ?? null,
        peer ?? null,
        page?.unreadOnly ?? false,
        search,
        size + 1,
      ],
    )
  ).rows
  const more = messages.length > size
  if (more) messages.pop()
  for (const item of notifications) {
    if (item.read) continue
    byChild[item.child] = (byChild[item.child] ?? 0) + 1
    unread++
  }
  return { status: 200, value: { contacts, messages, notifications, byChild, unread, more, peer } }
}
