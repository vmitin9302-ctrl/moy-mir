import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { runtime, transaction } from '../../packages/database/connect.ts'
import { support } from '../../apps/api/support.ts'
import { specialist } from '../../apps/api/specialist.ts'

test('Адаптация упражнения · разные роли, повтор создания цели и четыре способа участия', async (t) => {
  process.env.MM_TEST_DIR = 'school-test-' + randomUUID()
  const { manage } = await import('../../packages/database/manage.ts')
  await manage('setup')
  await manage('setup')
  const pool = runtime()
  t.after(() => pool.end())
  const accounts = (
    await pool.query(`SELECT a.id,a.login,a.role,a.school,
    ARRAY(SELECT child FROM membership m WHERE m.account=a.id AND active) AS children FROM accounts a`)
  ).rows
  const find = (login) => accounts.find((a) => a.login === login)
  const director = find('sosna.director')
  const expert = find('sosna.expert')
  const parent = find('sosna.parent1')
  const call = (actor, data) => transaction(pool, (c) => support(c, actor, data))
  const view = { kind: 'list', child: 0 }
  const { edition } = (await call(director, { kind: 'list' })).value
  const exercise = 'pairs'
  const { reviews } = (
    await call(director, {
      kind: 'review',
      edition,
      exercise,
      approved: true,
      previous: 0,
      basis: 'Тестовая проверка',
    })
  ).value
  const assign = {
    kind: 'assign',
    child: 0,
    edition,
    exercise,
    review: reviews[0].id,
    difficulty: 'easy',
    goal: null,
    start: '2028-02-01',
    end: '2028-02-02',
  }
  const practice = { assistance: 'model', response: 'gaze', pace: 'step' }
  for (const invalid of [
    null,
    'model',
    {},
    { ...practice, response: true },
    { ...practice, extra: 1 },
    { ...practice, assistance: 'invalid' },
    { ...practice, pace: 'other' },
  ])
    assert.equal((await call(expert, { ...assign, practice: invalid })).status, 400)
  assert.equal((await call(parent, { ...assign, practice })).status, 403)
  const results = await Promise.all([1, 2].map(() => call(expert, { ...assign, practice })))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  const first = (await call(parent, view)).value
  assert.equal(first.goals.length, 1)
  assert.equal(first.plans.length, 1)
  assert.equal(first.goals[0].steps[1], 'Найти одинаковые изображения')
  const privateText = 'Личный тестовый текст'
  for (const [index, assistance] of ['model', 'visual', 'solo', 'together'].entries()) {
    if (index > 0) {
      const command = {
        ...assign,
        end: '2028-02-0' + (2 + index),
        practice: { ...practice, assistance },
      }
      assert.equal((await call(expert, command)).status, 200)
    }
    const observation = { child: 0, skill: 'sort', exercise, level: assistance, note: privateText }
    const saved = await transaction(pool, (client) => specialist(client, expert, observation))
    assert.equal(saved.value[0].level, assistance)
    const family = (await call(parent, view)).value
    const plan = family.plans[0]
    assert.equal(plan.assistance, assistance)
    assert.equal(plan.response, 'gaze')
    assert.equal(plan.pace, 'step')
    assert.ok(!JSON.stringify(family).includes(privateText))
    assert.equal((await call(find('sosna.teacher'), view)).value.plans[0].assistance, assistance)
    assert.equal((await call(find('ryabina.expert'), view)).value.plans.length, 0)
    assert.equal((await call(find('sosna.parent2'), view)).status, 403)
    assert.equal(
      (
        await call(parent, {
          kind: 'report',
          child: 0,
          id: plan.id,
          version: 1,
          edition,
          body: 'Отклик',
          practice,
        })
      ).status,
      400,
    )
  }
  const plan = first.plans[0]
  const goal = first.goals[0]
  const complete = {
    kind: 'complete',
    child: 0,
    edition,
    id: plan.id,
    version: plan.version,
    completed: 1,
    body: 'Проверено',
  }
  assert.equal(goal.version, 1)
  await transaction(pool, async (client) => {
    await client.query("SELECT set_config('mm.account',$1,true)", [String(expert.id)])
    await client.query('UPDATE route_goals SET steps=$1 WHERE id=$2', [
      ['Выбрать материал', 'Попробовать ещё раз'],
      goal.id,
    ])
  })
  assert.equal((await call(expert, complete)).status, 409)
  assert.equal((await call(expert, { ...complete, expectedGoalVersion: null })).status, 400)
  assert.equal((await call(expert, { ...complete, expectedGoalVersion: goal.version })).status, 409)
  const refreshed = (await call(expert, view)).value
  assert.equal(refreshed.plans.find((p) => p.id === plan.id).state, 'assigned')
  const revised = refreshed.goals.find((g) => g.id === goal.id)
  assert.equal(revised.version, 2)
  assert.equal((await call(expert, { ...complete, expectedGoalVersion: revised.version })).status, 200)
})
