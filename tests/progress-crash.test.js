import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { enterParty, partyStore } from '../src/server/party-store.js'

// Kill a separate host without running its shutdown checkpoint. No production
// configuration, fixed ports, or saved accounts are used by this test.
const host = `
  import { createServer } from 'node:http'
  import { attachRooms } from './src/rooms.js'
  const server = createServer()
  attachRooms(server, { dataDir: process.argv[1] })
  server.listen(0, '127.0.0.1', () => process.send(server.address().port))
`

const changes = [
  { action: 'potion', value: p => p.potions, delta: -1 },
  { action: 'talent:0', value: p => p.talents[0], delta: 1 },
  { action: 'mastery:0:1', value: p => p.mastery[0], delta: 1 },
]
for (const { action, value, delta } of changes) for (const failed of [false, true]) {
  test('Abrupt exit ' + (failed ? 'before' : 'after') + ' committing ' + action + ' restores the last published hero',
    { timeout: 12_000 }, async t => {
      const dir = mkdtempSync(join(tmpdir(), 'velthrain-crash-'))
      t.after(() => rmSync(dir, { recursive: true, force: true }))
      const store = partyStore(dir)
      const room = store.create()
      const { id, hash, token } = enterParty(room, { name: 'Mara' })
      Object.assign(room.world.players[id], { level: 4, hp: 10 })
      const start = value(room.world.players[id])
      store.save(room)
      if (failed) mkdirSync(join(dir, room.code + '.dd-world.json.tmp'))
      const child = spawn(process.execPath, ['--input-type=module', '-e', host, dir], {
        stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
      })
      const exited = once(child, 'exit')
      const stop = async () => {
        if (child.exitCode == null && child.signalCode == null) child.kill('SIGKILL')
        await exited
      }
      t.after(stop)
      const [port] = await once(child, 'message')
      const url = '127.0.0.1:' + port
      const ws = new WebSocket('ws://' + url + '/party', { origin: 'http://' + url })
      t.after(() => ws.terminate())
      await once(ws, 'open')
      const boundary = Promise.withResolvers()
      ws.on('message', raw => {
        const m = JSON.parse(raw)
        if (m.type === 'welcome') ws.send(JSON.stringify({ type: 'input', action }))
        if (m.type === 'error') boundary.reject(Error(m.message))
        if (m.type === 'notice' && /paused/i.test(m.message)) boundary.resolve('blocked')
        if (m.type === 'state' && value(m.world.players[id]) !== start) {
          if (action === 'potion' && !m.events.some(e => e.type === 'potion'))
            boundary.reject(Error('Missing potion event'))
          else boundary.resolve('changed')
        }
      })
      ws.send(JSON.stringify({ type: 'join', code: room.code, token }))
      assert.equal(await boundary.promise, failed ? 'blocked' : 'changed')
      await stop()
      const recovered = partyStore(dir).read(room.code)
      assert.equal(Boolean(recovered.progressId), !failed)
      const expected = failed ? start : start + delta
      assert.equal(value(recovered.accounts.get(hash).hero), expected)
      assert.equal(enterParty(recovered, { token }).id, id)
      assert.equal(value(recovered.world.players[id]), expected)
    })
}
