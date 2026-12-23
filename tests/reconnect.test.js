import { test } from 'node:test'
import assert from 'node:assert/strict'
import { returnTickets } from '../src/server/return-tickets.js'
import { reconnect } from '../src/net/reconnect.js'

test('return tickets expire, rotate, require a dropped socket and never survive sign-out', () => {
  let now = 0
  const keys = returnTickets(() => now)
  assert.equal(keys.issue('a', 2, false), undefined)
  const first = keys.issue('a', 2, true)
  assert.deepEqual(keys.take(first), { busy: true })
  keys.release('a', 1006)
  assert.deepEqual(keys.take(first), { hash: 'a', slot: 2, expires: 40_000 })
  assert.equal(keys.take(first), undefined)
  for (const code of [1000, 1005, 1008]) {
    const key = keys.issue('a', 1, true)
    keys.release('a', code)
    assert.equal(keys.take(key), undefined)
  }
  const old = keys.issue('a', 0, true)
  keys.release('a', 1006)
  const fresh = keys.issue('a', 1, true)
  assert.equal(keys.take(old), undefined)
  keys.release('a', 1006)
  now += 40_000
  assert.equal(keys.take(fresh), undefined)
  const revoked = keys.issue('a', 0, true)
  keys.release('a', 1006)
  keys.revoke('a')
  assert.equal(keys.take(revoked), undefined)
})

test('client retries only admission, ignores stale replies and stops after cancellation, rejection or timeout', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const advance = ms => t.mock.timers.tick(ms)
  const sent = [], sockets = [], accepted = []
  let failures = 0
  const request = { type: 'resume', ticket: 'one-use' }
  const start = () => reconnect('test', request,
    (ws) => accepted.push(ws), () => failures++, () => {
      const sock = { send: text => sent.push(JSON.parse(text)), close() { this.closed = true } }
      sockets.push(sock)
      return sock
    })
  const welcome = { data: JSON.stringify({ type: 'welcome', world: {} }) }
  const cancel = start()
  advance(500)
  const first = sockets[0]
  first.onopen()
  const late = first.onmessage
  first.onmessage({ data: JSON.stringify({ type: 'error', reason: 'inUse' }) })
  advance(1100)
  late(welcome)
  const second = sockets[1]
  second.onopen()
  second.onmessage(welcome)
  assert.deepEqual(sent, [request, request])
  assert.deepEqual(accepted, [second])
  assert.equal(second.closed, undefined)
  cancel()
  advance(40000)
  assert.equal(failures, 0)
  const stop = start()
  advance(500)
  stop()
  advance(40000)
  assert.equal(failures, 0)
  assert.equal(sockets.at(-1).closed, true)
  start()
  advance(500)
  sockets.at(-1).onmessage({ data: JSON.stringify({ type: 'error', message: 'Expired' }) })
  advance(40000)
  assert.equal(failures, 1)
  start()
  for (let i=0; i<40; i++) advance(1000)
  assert.equal(failures, 2)
  assert.ok(sockets.length <= 11)
})

test('a save pause retries only the return request until a fresh welcome arrives', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sockets = [], sent = [], accepted = []
  const request = { type: 'resume', ticket: 'still-valid' }
  reconnect('test', request, ws => accepted.push(ws), () => assert.fail('save pause was treated as terminal'), () => {
    const ws = { send: text => sent.push(JSON.parse(text)), close() {} }
    sockets.push(ws)
    return ws
  })
  for (const delay of [500, 1100, 2000]) {
    t.mock.timers.tick(delay)
    const socket = sockets.at(-1)
    socket.onopen()
    const reply = sockets.length === 3 ? { type: 'welcome', world: {} } : { type: 'error', reason: 'saving' }
    socket.onmessage({ data: JSON.stringify(reply) })
  }
  t.mock.timers.tick(40_000)
  assert.deepEqual(sent, [request, request, request])
  assert.deepEqual(accepted, [sockets[2]])
})
