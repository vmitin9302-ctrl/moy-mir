import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'

function positive(n: unknown) {
  return Number.isInteger(n) && Number(n) > 0 && Number(n) < 2147483647
}
export async function exchange(c: PoolClient, user: Identity, data?: unknown) {
  if (user.role !== 'teacher' || !user.children.length) return { status: 403 }
  if (!data || typeof data !== 'object') return { status: 400 }
  const { kind, id, version, login } = data as Record<string, unknown>
  await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  const scope = [user.school, user.id]
  if (kind !== 'list') {
    if (!positive(id)) return { status: 400 }
    let changed
    if (kind === 'send') {
      if (
        typeof login !== 'string' ||
        !login.trim() ||
        login.length > 100 ||
        login.includes('\0') ||
        !positive(version)
      )
        return { status: 400 }
      changed = await c.query(
        `INSERT INTO lesson_shares(school,sender,recipient,lesson,version,draft)
 SELECT d.school,d.author,a.id,d.id,d.version,d.draft FROM lesson_drafts d JOIN accounts a ON a.school=d.school
 WHERE d.school=$1 AND d.author=$2 AND d.id=$3 AND d.version=$4
 AND a.login=$5 AND a.active AND a.role='teacher' AND a.id<>d.author
 AND EXISTS(SELECT FROM message_members m WHERE m.account=a.id AND m.school=d.school)
 ON CONFLICT DO NOTHING`,
        [...scope, id, version, login.trim().toLowerCase()],
      )
    } else if (kind === 'take') {
      changed = await c.query(
        `WITH received AS (
 DELETE FROM lesson_shares WHERE school=$1 AND recipient=$2 AND id=$3 RETURNING draft)
 INSERT INTO lesson_drafts(school,author,draft) SELECT $1,$2,draft FROM received`,
        [...scope, id],
      )
    } else if (kind === 'revoke' || kind === 'decline') {
      changed = await c.query(
        'DELETE FROM lesson_shares WHERE school=$1 AND ' +
          (kind === 'revoke' ? 'sender' : 'recipient') +
          '=$2 AND id=$3',
        [...scope, id],
      )
    } else return { status: 400 }
    if (!changed.rowCount) return { status: 409 }
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [user.id, 'exchange.' + kind])
  }
  const { rows } = await c.query(
    `SELECT s.id,s.sender=$2 AS sent,a.login,s.version,s.draft->>'title' AS title,
 jsonb_array_length(s.draft->'scenes') AS count FROM lesson_shares s
 JOIN accounts a ON a.id=CASE WHEN s.sender=$2 THEN s.recipient ELSE s.sender END
 WHERE s.school=$1 AND $2 IN (s.sender,s.recipient) ORDER BY s.id DESC`,
    scope,
  )
  return { status: 200, value: rows }
}
