import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { scheduleDelivery, deliverUpdates } from '../../apps/api/notifications.ts'

test('очередь при остановке дожидается квитанции и больше не занимает соединения', async () => {
  const begun = Promise.withResolvers()
  const ack = Promise.withResolvers()
  let count = 0
  const stop = scheduleDelivery(async (signal) => {
    count++
    begun.resolve(signal)
    await ack.promise
  }, 2)
  // Keep the event loop alive for the intentionally unref'ed timer.
  const deadline = setTimeout(() => begun.reject(new Error('worker did not start')), 3000)
  try {
    const signal = await begun.promise
    await delay(15)
    assert.equal(count, 1)
    let closed = false
    const done = stop().then(() => {
      closed = true
    })
    await delay(15)
    assert.equal(signal.aborted, true)
    assert.equal(closed, false)
    ack.resolve()
    await done
    assert.equal(closed, true)
    await deliverUpdates(
      { connect: () => assert.fail('pool was closed') },
      () => assert.fail('no pending sends'),
      signal,
    )
    await delay(15)
    assert.equal(count, 1)
  } finally {
    clearTimeout(deadline)
    ack.resolve()
    await stop()
  }
})
