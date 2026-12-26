import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { WebSocket, WebSocketServer } from 'ws'
import { createWorld, join } from '../src/core/sim.js'
import { partyBroadcast } from '../src/net/party-stream.js'
import { canDeliver, sendState, sendWelcome } from '../src/server/delivery-gateway.js'
import { receiver } from './gateway-steps.js'

test('pressure clears private caches and follows two thresholds on a monotonic clock', () => {
  const peer = receiver('watcher')
  Object.assign(peer, {
    rows: {}, cold: {}, lastLoot: '[]', synced: true, region: { key: 'avara' }, regionJSON: '{}', riding: true,
  })
  const log = []
  const ops = { delivery: (bytes, skipped) => log.push([bytes, skipped]) }
  const attempt = (now, bytes) => {
    peer.ws.bufferedAmount = bytes
    if (canDeliver(peer, now, ops)) sendState(peer, '{}', ops)
  }
  attempt(0, 262144)
  assert.equal(peer.synced, false)
  assert.equal(peer.rows, null)
  assert.equal(peer.cold, null)
  assert.equal(peer.lastLoot, undefined)
  assert.equal(peer.region, null)
  assert.equal(peer.regionJSON, null)
  assert.equal(peer.riding, false)
  attempt(4999, 65537)
  assert.equal(peer.ws.closed, undefined)
  attempt(5000, 65536)
  attempt(5001, 262143)
  attempt(5002, 262144)
  attempt(10001, 65537)
  assert.equal(peer.ws.closed, undefined)
  attempt(10002, 65537)
  assert.equal(peer.ws.closed, 1006)
  assert.equal(peer.ws.messages.length, 2)
  assert.deepEqual(log, [[262144, true], [65537, true], [65536, false], [262143, false],
    [262144, true], [65537, true], [65537, true]])
})

test('closing sockets are skipped without terminating them or queuing writes', () => {
  const peer = receiver('departed')
  peer.ws.close(1000)
  peer.ws.bufferedAmount = 500000
  assert.equal(canDeliver(peer, 0), false)
  assert.equal(canDeliver(peer, 6000), false)
  assert.equal(peer.ws.closed, 1000)
})

test('party recovery restores exact owner clocks with a full view for current and old clients', () => {
  const world = createWorld()
  const members = [receiver('owner'), receiver('friend'), receiver('older')]
  for (const peer of members) join(world, peer.id, peer.id)
  members[0].partyStream = members[1].partyStream = 3
  const room = { world, members }
  const update = now => {
    const project = partyBroadcast(room, [])
    for (const peer of members) if (canDeliver(peer, now)) sendState(peer, project(peer))
  }
  const [owner, friend, older] = members
  update(0)
  owner.ws.bufferedAmount = older.ws.bufferedAmount = 262144
  world.players.owner.duel = { peer: friend.id, guardUntil: 25 }
  owner.ack = 31
  update(100)
  owner.ws.bufferedAmount = older.ws.bufferedAmount = 65537
  update(200)
  owner.ws.bufferedAmount = older.ws.bufferedAmount = 0
  update(300)
  update(400)
  assert.equal(owner.ws.messages.length, 3)
  assert.equal(owner.ws.messages[1].world.players.owner.duel.guardUntil, 25)
  assert.equal(owner.ws.messages[1].ack, 31)
  assert.equal(owner.ws.messages[2].patch.v, 3)
  assert.equal(friend.ws.messages.length, 5)
  assert.ok(friend.ws.messages.slice(1).every(m => m.patch.v === 3 && m.ack === undefined))
  assert.ok(!JSON.stringify(friend.ws.messages).includes('guardUntil'))
  assert.equal(older.ws.messages.length, 3)
  assert.ok(older.ws.messages.every(m => m.world && m.ack === undefined))
  assert.ok(!JSON.stringify(older.ws.messages).includes('guardUntil'))
})

test('large legacy states fit up to 1 MiB, counting UTF-8 bytes and the processed sequence', () => {
  const peer = receiver('legacy')
  const text = '{"v":"' + 'ř'.repeat((1024 * 1024 - 8) / 2) + '"}'
  assert.equal(Buffer.byteLength(text), 1024 * 1024)
  sendState(peer, text)
  assert.equal(peer.ws.messages.length, 1)
  peer.ack = 2
  sendState(peer, text)
  assert.equal(peer.ws.closed, 1009)
  assert.equal(peer.ws.messages.length, 1)
})

test('a welcome is delivered complete and uncompressed before updates or the connection ends', () => {
  const peer = receiver('joining')
  const text = '{"type":"welcome","world":{}}'
  peer.ack = 10
  let written
  peer.ws.send = (text, options) => { written = { text, options } }
  assert.equal(sendWelcome(peer, text), true)
  assert.deepEqual(written, { text, options: { compress: false } })
  for (const [bytes, input, code] of [[262144, text, 1006], [0, 'a'.repeat(1048577), 1009]]) {
    const failed = receiver('failed')
    failed.ws.bufferedAmount = bytes
    assert.equal(sendWelcome(failed, input), false)
    assert.equal(failed.ws.closed, code)
    assert.equal(sendWelcome(failed, text), false)
    assert.equal(failed.ws.messages.length, 0)
  }
})

test('a stalled WebSocket ends as a recoverable abnormal close on both ends', { timeout: 5000 }, async t => {
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 })
  t.after(() => {
    for (const ws of server.clients) ws.terminate()
    server.close()
  })
  await once(server, 'listening')
  const connected = once(server, 'connection')
  const client = new WebSocket('ws://127.0.0.1:' + server.address().port)
  t.after(() => client.terminate())
  const [[ws, request]] = await Promise.all([connected, once(client, 'open')])
  const peer = { ws, stream: 2 }
  // Hold a real write in Node's queue without relying on OS buffer sizes,
  // a particular network speed or five seconds of wall time.
  request.socket.cork()
  assert.ok(canDeliver(peer, 0))
  sendState(peer, JSON.stringify({ type: 'state', payload: 'x'.repeat(262144) }))
  const queued = ws.bufferedAmount
  assert.ok(queued >= 262144)
  assert.equal(canDeliver(peer, 1), false)
  assert.equal(canDeliver(peer, 5000), false)
  assert.equal(ws.bufferedAmount, queued)
  assert.equal(ws.readyState, WebSocket.OPEN)
  const closing = Promise.all([once(client, 'close'), once(ws, 'close')])
  assert.equal(canDeliver(peer, 5001), false)
  assert.deepEqual((await closing).map(([code]) => code), [1006, 1006])
})
