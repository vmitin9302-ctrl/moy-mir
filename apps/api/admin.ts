import { canonicalFirstGrade, firstGrade } from '../../packages/contracts/roster.ts'
import { createHash, randomBytes } from 'node:crypto'
import type { PoolClient } from 'pg'
import type { AdminCommand, AdminState } from '../../packages/contracts/admin.ts'
import type { Identity } from './diary.ts'

const numeric = (x: unknown, min = 1): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= 2147483647
const staff = ['teacher', 'parent', 'expert', 'speech', 'psychologist', 'tutor']
class Rejected extends Error {
  status: number
  constructor(status: number) {
    super()
    this.status = status
  }
}
function check(ok: unknown, status = 400): asserts ok {
  if (!ok) throw new Rejected(status)
}

async function snapshot(c: PoolClient, school: number, platform: boolean): Promise<AdminState> {
  const schools = (
    await c.query('SELECT id,name,archived FROM schools WHERE id=$1 ORDER BY id', [school])
  ).rows
  const classes = platform
    ? []
    : (
        await c.query('SELECT id,name,school,archived FROM classes WHERE school=$1 ORDER BY id', [
          school,
        ])
      ).rows
  const pupils = platform
    ? []
    : (
        await c.query(
          'SELECT school,child,name,class_id AS "classId",archived FROM pupils WHERE school=$1 AND class_id IN (SELECT id FROM classes) ORDER BY child',
          [school],
        )
      ).rows
  const accounts = (
    await c.query(
      `SELECT a.id,a.login,a.role,a.school,a.active,
      ARRAY(SELECT child FROM membership m WHERE m.account=a.id AND m.active AND EXISTS (SELECT FROM pupils p JOIN classes g ON g.id=p.class_id WHERE p.school=m.school AND p.child=m.child) ORDER BY child) AS children
      FROM accounts a WHERE ($1 AND a.role='director' AND a.school=$2)
      OR (NOT $1 AND a.school=$2 AND a.role=ANY($3::text[])) ORDER BY a.id`,
      [platform, school, staff],
    )
  ).rows
  const state: AdminState = { schools, classes, pupils, accounts }
  if (platform)
    state.events = (
      await c.query(
        'SELECT occurred,kind FROM platform_events WHERE kind IS NOT NULL ORDER BY occurred DESC',
      )
    ).rows
  return state
}

async function setScope(c: PoolClient, id: number, school: number, children: number[]) {
  check(Array.isArray(children) && children.every((child) => numeric(child, 0)))
  check(new Set(children).size === children.length)
  const eligible = await c.query(
    `SELECT p.child FROM pupils p JOIN classes g ON g.id=p.class_id AND g.school=p.school
      WHERE p.school=$1 AND p.child=ANY($2::int[]) AND
        ((NOT p.archived AND NOT g.archived) OR EXISTS (
          SELECT 1 FROM membership m WHERE m.active AND m.account=$3
            AND m.school=p.school AND m.child=p.child
        ))`,
    [school, children, id],
  )
  check(eligible.rowCount === children.length, 403)
  // Preserve memberships in historical grades hidden from this installation.
  await c.query(
    `UPDATE membership m SET active=false WHERE account=$1 AND school=$2 AND active
       AND EXISTS (SELECT FROM pupils p JOIN classes g ON g.id=p.class_id AND g.school=p.school
                   WHERE p.school=m.school AND p.child=m.child)`,
    [id, school],
  )
  await c.query(
    `INSERT INTO membership(account,school,child)
      SELECT $1,$2,unnest($3::int[]) ON CONFLICT(account,school,child) DO UPDATE SET active=true`,
    [id, school, children],
  )
}

async function change(c: PoolClient, user: Identity, platform: boolean, cmd: AdminCommand) {
  const school = user.school
  if (cmd.op !== 'invite') check(!('school' in cmd) && !('role' in cmd), 403)
  let target: number
  let invite: AdminState['invite']
  if (cmd.op === 'school' || cmd.op === 'class' || cmd.op === 'pupil') {
    check(platform === (cmd.op === 'school'), 403)
    check(typeof cmd.name === 'string' && !/[\u0000-\u001f\u007f]/.test(cmd.name))
    let name = cmd.name.trim()
    if (cmd.op === 'school') check(cmd.id === school, 403)
    if (cmd.op === 'class') {
      if (cmd.id !== undefined)
        check(
          (await c.query('SELECT FROM classes WHERE id=$1 AND school=$2', [cmd.id, school])).rowCount,
          403,
        )
      name = canonicalFirstGrade(name)
      check(firstGrade.test(name))
      const groups = await c.query('SELECT id,name FROM classes WHERE school=$1', [school])
      check(!groups.rows.some((g) => g.id !== cmd.id && canonicalFirstGrade(g.name) === name), 409)
    }
    check(name && name.length <= 100)
    check(cmd.archived === undefined || typeof cmd.archived === 'boolean')
    if (cmd.op === 'pupil') {
      check(numeric(cmd.classId))
      check(cmd.child === undefined || numeric(cmd.child, 0))
      const saved = await c.query(
        `SELECT 1 FROM classes g WHERE g.id=$1 AND g.school=$2 AND (NOT g.archived OR EXISTS (
          SELECT 1 FROM pupils WHERE school=$2 AND child=$3 AND class_id=g.id
        ))`,
        [cmd.classId, school, cmd.child],
      )
      check(saved.rowCount, 403)
      if (cmd.child === undefined) {
        check(!cmd.archived)
        const inserted = await c.query(
          `INSERT INTO pupils(school,child,name,class_id)
            SELECT $1,coalesce(max(child)+1,0),$2,$3 FROM pupils WHERE school=$1 RETURNING child`,
          [school, name, cmd.classId],
        )
        target = inserted.rows[0].child
      } else {
        target = cmd.child
        check(
          (
            await c.query(
              'UPDATE pupils SET name=$1,class_id=$2,archived=coalesce($3,archived) WHERE school=$4 AND child=$5 AND class_id IN (SELECT id FROM classes)',
              [name, cmd.classId, cmd.archived, school, target],
            )
          ).rowCount,
          403,
        )
      }
    } else if (cmd.id === undefined) {
      check(!cmd.archived)
      check(cmd.op === 'class', 403)
      const result = await c.query('INSERT INTO classes(name,school) VALUES($1,$2) RETURNING id', [
        name,
        school,
      ])
      target = result.rows[0].id
    } else {
      target = cmd.id
      check(numeric(target))
      const result =
        cmd.op === 'school'
          ? await c.query('UPDATE schools SET name=$1,archived=coalesce($2,archived) WHERE id=$3', [
              name,
              cmd.archived,
              target,
            ])
          : await c.query(
              'UPDATE classes SET name=$1,archived=coalesce($2,archived) WHERE id=$3 AND school=$4',
              [name, cmd.archived, target, school],
            )
      check(result.rowCount, 403)
      if (cmd.op === 'school' && cmd.archived) {
        await c.query(
          "DELETE FROM sessions WHERE account IN (SELECT id FROM accounts WHERE school=$1 AND role<>'admin')",
          [target],
        )
      }
    }
  } else if (cmd.op === 'invite' || cmd.op === 'account' || cmd.op === 'reissue') {
    let login: string
    let renew = cmd.op !== 'account'
    if (cmd.op === 'invite') {
      check(numeric(cmd.school) && Array.isArray(cmd.children))
      check(
        cmd.school === school && (platform ? cmd.role === 'director' : staff.includes(cmd.role)),
        403,
      )
      check(platform ? !cmd.children.length : cmd.children.length > 0)
      check(typeof cmd.login === 'string' && /^[a-z0-9][a-z0-9._-]{2,63}$/.test(cmd.login))
      login = cmd.login
      const result = await c.query(
        'INSERT INTO accounts(login,school,role) SELECT $1,id,$2 FROM schools WHERE id=$3 AND NOT archived RETURNING id',
        [login, cmd.role, cmd.school],
      )
      check(result.rowCount, 403)
      target = result.rows[0].id
      if (!platform) await setScope(c, target, school, cmd.children)
    } else {
      target = cmd.id
      check(numeric(target))
      const row = (
        await c.query(
          `SELECT a.login,a.active FROM accounts a JOIN schools s ON s.id=a.school
          WHERE a.id=$1 AND NOT s.archived AND
          (($2 AND a.role='director' AND a.school=$3) OR (NOT $2 AND a.school=$3 AND a.role=ANY($4::text[])))
          FOR UPDATE OF a`,
          [target, platform, school, staff],
        )
      ).rows[0]
      check(row, 403)
      login = row.login
      if (cmd.op === 'reissue') check(row.active, 403)
      else {
        check(typeof cmd.active === 'boolean' && Array.isArray(cmd.children))
        if (platform) check(!cmd.children.length)
        else await setScope(c, target, school, cmd.children)
        renew = cmd.active && !row.active
        await c.query('UPDATE accounts SET active=$1 WHERE id=$2', [cmd.active, target])
        if (!cmd.active)
          await c.query(
            'UPDATE accounts SET password_hash=NULL,invite_hash=NULL,invite_until=NULL WHERE id=$1',
            [target],
          )
      }
    }
    await c.query('DELETE FROM sessions WHERE account=$1', [target])
    if (renew) {
      const code = randomBytes(32).toString('base64url')
      await c.query(
        "UPDATE accounts SET password_hash=NULL,temporary_until=NULL,invite_hash=$1,invite_until=now()+interval '24 hours' WHERE id=$2",
        [createHash('sha256').update(code).digest('hex'), target],
      )
      invite = { login, code }
    }
  } else throw new Rejected(400)
  await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
    user.id,
    'admin.' + cmd.op + '.' + target,
  ])
  return invite
}

// The caller supplies the authenticated account and an open transaction.
export async function admin(
  c: PoolClient,
  user: Identity,
  data?: unknown,
): Promise<{ status: number; value?: unknown }> {
  const platform = user.role === 'admin'
  if (!platform && user.role !== 'director') return { status: 403 }
  if (platform) await c.query("SELECT set_config('mm.account',$1,true)", [String(user.id)])
  if (data === undefined) return { status: 200, value: await snapshot(c, user.school, platform) }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 }
  await c.query('SAVEPOINT admin_change')
  try {
    if (!platform) {
      // Serialize pupil number allocation and membership updates within this school.
      check(
        (await c.query('SELECT id FROM schools WHERE id=$1 AND NOT archived FOR UPDATE', [user.school]))
          .rowCount,
        403,
      )
    }
    const invite = await change(c, user, platform, data as AdminCommand)
    const state = await snapshot(c, user.school, platform)
    if (invite) state.invite = invite
    return { status: 200, value: state }
  } catch (e) {
    await c.query('ROLLBACK TO SAVEPOINT admin_change')
    const status = e instanceof Rejected ? e.status : (e as { code?: string }).code === '23505' ? 409 : 0
    if (!status) throw e
    await c.query('INSERT INTO audit(account,event) VALUES($1,$2)', [
      user.id,
      'admin.rejected.' + status,
    ])
    return { status }
  }
}
