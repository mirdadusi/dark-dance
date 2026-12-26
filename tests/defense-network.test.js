import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { advanceTime } from '../src/core/sim.js'
import { enter } from './realm-client.js'

// An opener and a finisher use different wire formats. The third mage
// witnesses both attacks but never touches the four raiders.
test('A public caravan remembers its first defender over restart and pays both casters exactly once', async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-caravan-'))
  const store = partyStore(dataDir)
  const names = ['Rill', 'Thorn', 'Briar']
  const password = randomUUID()
  let close
  t.after(() => {
    close?.()
    rmSync(dataDir, { recursive: true, force: true })
  })
  const connect = async action => {
    const server = createServer()
    const stop = attachRooms(server, { dataDir })
    close = () => {
      stop()
      server.close()
      close = undefined
    }
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    return Promise.all(names.map((name, i) => enter(server, name, password, action, i === 1 ? 0 : 1)))
  }

  await connect('register')
  close()
  const room = store.realm()
  advanceTime(room.world, 172)
  assert.equal(room.world.enemies.filter(e => e.raid === 'road').length, 4)
  for (const { hero } of room.accounts.values()) {
    Object.assign(hero, { level: 4, x: 40, z: 24 })
    if (hero.name === names[1]) Object.assign(hero, {
      level: 100, talents: [60, 20, 19], weapons: [0, 7], weapon: 7,
    })
  }
  store.save(room)
  const [opener] = await connect('login')
  opener.send({ cast: 2 })
  await opener.until(() => opener.log.some(e => e.type === 'hit' && e.source === opener.id))
  assert.equal(opener.hero().kills, 0)
  close()
  const saved = store.realm()
  const roster = [...saved.accounts.values()].map(({ hero }) => hero)
  assert.deepEqual(roster.filter(p => p.vigilRun).map(p => p.name), [names[0]])
  assert.equal(saved.world.vigil.outcome, 'active')

  const [first, last, watcher] = await connect('login')
  assert.equal(first.id, opener.id)
  last.send({ cast: 2 })
  for (const peer of [first, last, watcher])
    await peer.until(() => peer.log.some(e => e.type === 'vigil' && e.name === 'Caravan rescued'))
  for (const defender of [first, last]) {
    assert.equal(defender.hero().kills, 4)
    assert.equal(defender.log.filter(e => e.type === 'quest' && e.name === 'Caravan rescued').length, 1)
  }
  const receipt = p => [p.kills, p.gold, p.xp, ...p.scrolls]
  const waiting = roster.find(p => p.name === names[2])
  assert.deepEqual(receipt(watcher.hero()), receipt(waiting))
  assert.equal(watcher.world().players[first.id].vigilRun, undefined)
  assert.ok(watcher.log.every(e => !['quest', 'xp', 'gold', 'loot'].includes(e.type)))
  const expected = [first, last, watcher].map(peer => receipt(peer.hero()))
  close()
  const resumed = await connect('login')
  for (const [i, peer] of resumed.entries()) {
    await peer.until(w => w.vigil?.outcome === 'won')
    assert.deepEqual(receipt(peer.hero()), expected[i])
    assert.ok(peer.log.every(e => e.type !== 'quest'))
  }
})
