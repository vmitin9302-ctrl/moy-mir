import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { runtime, transaction } from '../../packages/database/connect.ts'
import { support } from '../../apps/api/support.ts'
import { cards } from '../../apps/api/cards.ts'

test('Упражнения · проверка, изоляция, отзыв и обновления маршрута', async (t) => {
  process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
  const { manage } = await import('../../packages/database/manage.ts')
  await manage('setup')
  const pool = runtime()
  t.after(() => pool.end())
  const accounts = (
    await pool.query(`SELECT a.id,a.login,a.role,a.school,
   ARRAY(SELECT child FROM membership m WHERE m.account=a.id AND active) AS children FROM accounts a`)
  ).rows
  const find = (login) => accounts.find((a) => a.login === login)
  const director = find('sosna.director'),
    expert = find('sosna.expert'),
    other = find('ryabina.expert'),
    parent = find('sosna.parent1'),
    teacher = find('sosna.teacher')
  assert.ok(director && expert && other && parent && teacher)
  const call = (actor, data) => transaction(pool, (c) => support(c, actor, data))
  const get = async (a) =>
    (await call(a, { kind: 'list', ...(a === director ? {} : { child: 0 }) })).value
  const { edition } = await get(director)
  const review = {
    kind: 'review',
    exercise: 'pairs',
    basis: 'Пробное заключение',
    previous: 0,
    approved: true,
    edition,
  }
  const assign = {
    kind: 'assign',
    child: 0,
    exercise: 'pairs',
    difficulty: 'easy',
    review: 1,
    goal: null,
    start: '2027-01-01',
    end: '2027-01-30',
    edition,
  }
  assert.equal((await call(expert, review)).status, 403)
  assert.equal((await call(expert, assign)).status, 409)
  assert.equal((await call(director, { ...review, edition: 'old' })).status, 409)
  const yes = await call(director, review)
  assert.equal(yes.status, 200)
  const approval = yes.value.reviews[0].id
  assign.review = approval
  assert.equal((await get(other)).reviews.length, 0)
  assert.equal((await call(other, assign)).status, 409)
  assert.equal((await call(expert, { ...assign, child: 1 })).status, 403)
  assert.equal((await call(teacher, assign)).status, 403)
  assert.equal((await call(expert, { ...assign, exercise: 'verb' })).status, 403)
  assert.equal((await call(expert, { ...assign, start: '2027-02-31' })).status, 400)
  const initial = await call(expert, assign)
  assert.equal(initial.status, 200)
  const plan = initial.value.plans[0]
  assert.equal(initial.value.goals.length, 1)
  assert.equal((await get(parent)).plans[0].id, plan.id)
  assert.equal((await get(other)).plans.length, 0)
  assert.equal((await call(find('sosna.parent2'), { kind: 'list', child: 0 })).status, 403)
  const { start, end, ...withGoal } = { ...assign, goal: plan.goal }
  assert.equal((await call(expert, withGoal)).status, 409)
  const report = {
    kind: 'report',
    child: 0,
    id: plan.id,
    version: 1,
    body: 'Показали пару карточкой',
    edition,
  }
  assert.equal((await call(teacher, report)).status, 403)
  const results = await Promise.all([call(parent, report), call(parent, report)])
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  const complete = {
    ...report,
    kind: 'complete',
    version: 2,
    body: 'Предложить другую пару',
    completed: 4,
  }
  assert.equal((await call(expert, complete)).status, 400)
  assert.equal((await call(parent, complete)).status, 403)
  assert.equal((await call(expert, { ...complete, completed: 2 })).value.plans[0].state, 'completed')
  const history = await transaction(pool, async (c) => {
    await c.query("SELECT set_config('mm.account',$1,true)", [String(parent.id)])
    return (await c.query('SELECT kind FROM route_updates WHERE goal=$1 ORDER BY id', [plan.goal])).rows
  })
  assert.deepEqual(
    history.map((r) => r.kind),
    ['observation', 'review'],
  )
  const second = (await call(expert, withGoal)).value.plans[0]
  const revoke = await call(director, { ...review, approved: false, previous: approval })
  assert.equal(revoke.status, 200)
  assert.equal((await call(parent, { ...report, id: second.id })).status, 409)
  assert.equal((await call(expert, withGoal)).status, 409)
  assert.equal(
    (await call(expert, { kind: 'cancel', id: second.id, child: 0, version: 1, edition })).value.plans[0]
      .state,
    'cancelled',
  )
  assert.equal((await pool.query('SELECT * FROM exercise_reviews')).rows.length, 0)
  assert.equal((await pool.query('SELECT * FROM exercise_plans')).rows.length, 0)
  await t.test(
    'Наборы привязаны к взрослому и ребёнку, чужие идентификаторы не сохраняются',
    async () => {
      const load = (account, data) => transaction(pool, (c) => cards(c, account, data))
      const save = {
        kind: 'saveSets',
        child: 0,
        version: 0,
        groups: [['needs-1'], [], ['clothes-6']],
      }
      assert.equal((await load(parent, { ...save, child: 1 })).status, 403)
      assert.equal((await load(expert, save)).status, 403)
      assert.equal((await load(teacher, { ...save, groups: [['ошибка'], [], []] })).status, 400)
      assert.equal(
        (await load(teacher, { ...save, groups: [['help-1', 'help-1'], [], []] })).status,
        400,
      )
      assert.equal((await load(teacher, { ...save, phrase: 'тест' })).status, 400)
      assert.equal((await load(teacher, save)).status, 200)
      assert.equal((await load(teacher, save)).status, 409)
      assert.equal((await load(teacher, { kind: 'sets', child: 1 })).value.version, 0)
      assert.equal((await load(parent, { kind: 'sets', child: 0 })).value.version, 0)
      assert.deepEqual(
        (await load(teacher, { kind: 'pack', child: 0 })).value.selection.groups,
        save.groups,
      )
      assert.deepEqual((await load(teacher, { kind: 'list', child: 0 })).value, [])
      assert.equal((await load(teacher, { ...save, version: 1, groups: [[], [], []] })).value.version, 2)
      assert.equal((await pool.query('SELECT * FROM communication_sets')).rowCount, 0)
    },
  )
})
