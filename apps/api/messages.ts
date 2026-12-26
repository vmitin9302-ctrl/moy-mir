import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'
import type {
  Inbox,
  Contact,
  Message,
  MessageAction,
  Notice,
} from '../../packages/contracts/messages.ts'

const alerts = `
WITH feed AS (
  SELECT 'd:'||e.id||':'||coalesce(v.id,0) AS token,e.school,e.child,
    CASE WHEN v.id IS NOT NULL THEN 'Запись изменена'
      WHEN e.kind='task' THEN 'Домашнее задание'
      WHEN e.kind='tip' THEN 'Рекомендация специалиста'
      WHEN e.kind='reply' THEN 'Ответ в дневнике'
      ELSE 'Запись в дневнике' END AS title,
    left(coalesce(v.body,e.body),140) AS detail,coalesce(v.created,e.created) AS stamp
  FROM entries e JOIN accounts a ON a.id=e.author
  LEFT JOIN LATERAL (SELECT id,body,created FROM diary_versions WHERE entry=e.id ORDER BY id DESC LIMIT 1) v ON true
  WHERE e.school=$2 AND e.visibility='family' AND a.role<>'parent'
  UNION ALL
  SELECT 's:'||id||':'||version,school,child,
    CASE WHEN cancelled THEN 'Занятие отменено'
      WHEN grade IS NOT NULL OR feedback<>'' THEN 'Результат занятия'
      WHEN mark IS NOT NULL THEN 'Посещаемость'
      WHEN version>1 THEN 'Расписание изменено'
      ELSE 'Новое занятие' END,
    to_char(starts,'DD.MM.YYYY HH24:MI')||' · '||title,changed_at
  FROM scheduled_lessons WHERE school=$2
  UNION ALL
  SELECT 'g:'||id,school,child,'Новая цель в маршруте',title,created FROM route_goals WHERE school=$2
  UNION ALL
  SELECT 'r:'||id,school,child,'Обновление маршрута',left(recommendation,140),created
  FROM route_updates WHERE school=$2 AND kind='review'
)
SELECT token AS id,child,title,detail,r.account IS NOT NULL AS read,
  floor(extract(epoch FROM stamp)*1000)::double precision AS created
FROM feed LEFT JOIN (SELECT * FROM notification_reads WHERE account=$1) r USING(school,child,token)
WHERE child=ANY($3::int[]) ORDER BY stamp DESC,token`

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
    SELECT other.account AS id, other.role, other.child
    FROM message_members self JOIN message_members other USING (school,child)
    WHERE self.account=$1 AND self.school=$2 AND self.child=ANY($3::int[])
      AND (self.role='parent')<>(other.role='parent')
    ORDER BY other.child,other.account`,
      scope,
    )
  ).rows
  const notifications = user.role === 'parent' ? (await c.query<Notice>(alerts, scope)).rows : []
  if (data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
    const action = data as MessageAction
    const { child, kind } = action
    if (!user.children.includes(child)) return { status: 403 }
    if (kind === 'send') {
      if (Object.keys(action).some((key) => !['kind', 'to', 'child', 'body'].includes(key)))
        return { status: 400 }
      if (!contacts.some((p) => p.id === action.to && p.child === child)) return { status: 403 }
      if (
        typeof action.body !== 'string' ||
        !action.body.trim() ||
        action.body.length > 1200 ||
        action.body.includes('\0')
      )
        return { status: 400 }
      await c.query(
        'INSERT INTO private_messages(school,child,sender,recipient,body) VALUES($1,$2,$3,$4,$5)',
        [user.school, child, user.id, action.to, action.body.trim()],
      )
    } else if (kind === 'read') {
      if (Object.keys(action).some((key) => !['kind', 'ids', 'child'].includes(key)))
        return { status: 400 }
      const { ids } = action
      if (
        !Array.isArray(ids) ||
        !ids.length ||
        ids.length > 100 ||
        ids.some((id) => typeof id !== 'string' || id.length > 50)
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
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'messages.' + kind])
  }
  const messages = (
    await c.query<Message>(
      `
    SELECT id,child,sender=$1 AS mine,CASE WHEN sender=$1 THEN recipient ELSE sender END AS peer,
      body,seen AS read,floor(extract(epoch FROM created)*1000)::double precision AS created
    FROM private_messages WHERE school=$2 AND child=ANY($3::int[]) AND $1 IN (sender,recipient)
    ORDER BY id DESC`,
      scope,
    )
  ).rows
  const byChild: Record<number, number> = {}
  let unread = 0
  for (const item of [...messages, ...notifications]) {
    if (item.read || ('mine' in item && item.mine)) continue
    byChild[item.child] = (byChild[item.child] ?? 0) + 1
    unread++
  }
  return { status: 200, value: { contacts, messages, notifications, byChild, unread } }
}
