import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { readState } from '../src/net/stream.js'
import { decodeEffects } from '../src/net/packed.js'

// Exercise both compact and standard v2 clients on the same disposable public realm.
// Wait on incoming authoritative frames rather than fixed wall-clock sleeps.
export async function enter(http, name, password, action, packed) {
  const host = '127.0.0.1:' + http.address().port
  const ws = new WebSocket('ws://' + host + '/party?stream=2', { origin: 'http://' + host })
  const log = []
  let world, id, rejection
  ws.on('message', (buffer) => {
    const message = JSON.parse(buffer)
    if (message.type === 'error') rejection = message.message
    if (message.type === 'welcome') ({ id, world } = message)
    if (message.type !== 'state') return
    decodeEffects(message)
    world = readState(world, message, id)
    log.push(...message.events)
  })
  async function until(predicate) {
    const signal = AbortSignal.timeout(10000)
    for (;;) {
      if (rejection) assert.fail(rejection)
      if (world && predicate(world, world.players[id])) return world
      await once(ws, 'message', { signal })
    }
  }
  await once(ws, 'open')
  ws.send(JSON.stringify({ type: 'account', action, conduct: true, stream: 2, packed, name, password }))
  await until(() => true)
  const send = (packet) => ws.send(JSON.stringify({ type: 'input', ...packet }))
  return {
    id,
    log,
    until,
    send,
    act: (action) => send({ action }),
    hero: () => world.players[id],
    world: () => world,
  }
}
