import test from 'node:test'
import assert from 'node:assert/strict'
import { controlChannel } from '../src/net/control-channel.js'
import { deliveryDue } from '../src/server/realm-clock.js'

test('movement starts, reverses and stops immediately, idle does not poll the server', () => {
  const send = controlChannel()
  const move = { cast: -1, x: 1, z: 0 }
  assert.equal(send(move, 0), true)
  assert.equal(send(move, 10), false)
  assert.equal(send({ ...move, x: -1 }, 20), true)
  assert.equal(send({ cast: -1 }, 30), true)
  assert.equal(send({ cast: -1 }, 5000), false)
})
test('continuous turns are sampled inside input expiry and new commands never wait for the cadence', () => {
  const send = controlChannel()
  let last = -1,
    packets = 0
  for (let i = 0; i < 300; i++) {
    const now = (i * 1000) / 30,
      cast = i % 15 === 0 ? 0 : -1
    const emitted = send({ x: Math.cos(i / 30), z: Math.sin(i / 30), auto: true, cast }, now)
    if (cast === 0) assert.equal(emitted, true)
    if (emitted) {
      assert.ok(now - last < 230)
      last = now
      packets++
    }
  }
  assert.ok(packets >= 50 && packets <= 80, packets)
  assert.equal(send({ x: 1, z: 0, cast: 1, ax: 7, az: -3 }, 10010), true)
  assert.equal(send({ x: 1, z: 0, cast: 1, ax: 8, az: -4 }, 10040), true)
  assert.equal(send({ action: 'pickup' }, 10050), true)
})
test('under pressure simulation drains debt before another fan-out, with a bounded delay', () => {
  const room = { pendingSteps: 0 }
  assert.equal(deliveryDue(room, 1, false), false)
  assert.equal(deliveryDue(room, 1, false), true)
  assert.equal(deliveryDue(room, 2, true), false)
  assert.equal(deliveryDue(room, 2, true), true)
  assert.equal(deliveryDue(room, 1, false), false)
  assert.equal(deliveryDue(room, 1, false), true)
})

test('a stale stick cannot cancel queued orders and the same tap never fires twice', async () => {
  const { acceptInput, inputForStep } = await import('../src/server/realm-input.js')
  const peer = { input: {}, actions: [], lastInput: 0 }
  for (let i = 0; i < 9; i++)
    acceptInput(peer, { type: 'input', x: 1, action: 'travel:' + i, cast: i === 0 ? 2 : -1 }, 100)
  assert.equal(peer.actions.length, 8)
  for (let i = 0; i < 8; i++) {
    const input = inputForStep(peer, 140 + i * 50)
    assert.equal(input.action, 'travel:' + i)
    assert.equal(input.cast, i === 0 ? 2 : -1)
    assert.equal(input.x, i < 6 ? 1 : 0)
  }
  assert.equal(inputForStep(peer, 650).action, undefined)
})

test('short stalls repay every elapsed tick over multiple turns before the next deadline', async () => {
  const { realmClock } = await import('../src/server/realm-clock.js')
  const clock = realmClock(0)
  assert.deepEqual(clock(515), { steps: 4, deadline: 250 })
  assert.deepEqual(clock(530), { steps: 4, deadline: 450 })
  assert.deepEqual(clock(545), { steps: 2, deadline: 550 })
  assert.deepEqual(clock(549), { steps: 0, deadline: 550 })
  assert.deepEqual(clock(550), { steps: 1, deadline: 600 })
  assert.deepEqual(clock(60000), { steps: 4, deadline: 60050 })
})
test('overdue ticks can defer one costly view while keeping a hard limit on deferral', () => {
  const room = {}
  assert.equal(deliveryDue(room, 4, true, 155), false)
  assert.equal(deliveryDue(room, 4, true, 121), true)
  assert.equal(deliveryDue(room, 4, true, 5), true)
})
