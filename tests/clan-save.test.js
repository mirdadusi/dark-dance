import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { commitClan, enterParty, partyStore } from '../src/server/party-store.js'

const create = { action: 'create', name: 'Ravens', color: '#304080' }
const leave = { action: 'leave' }
const failure = 'Could not save your clan change. Try again.'
const profile = () => ({
  version: 1,
  salt: 'a'.repeat(32),
  verifier: 'b'.repeat(64),
  friends: [],
  requests: [],
  blocked: [],
})

for (const shared of [false, true]) {
  const title = shared ? 'realm' : 'private'
  test(title + ' clan changes survive failed writes, retries and restart without losing crowns', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'dark-dance-clan-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const store = partyStore(dir)
    const room = shared ? store.realm() : store.create()
    const { world } = room
    const a = enterParty(room, { name: 'Mora' })
    const b = enterParty(room, { name: 'Ivo' })
    if (shared) for (const entry of room.accounts.values()) entry.profile = profile()
    const first = world.players[a.id], second = world.players[b.id]
    const blocker = join(dir, room.code + '.dd-world.json.tmp')
    const restore = () => shared ? partyStore(dir).realm() : partyStore(dir).read(room.code)
    const write = (target) => {
      store.save(target)
      return true
    }
    const ownership = (w, heroes) => structuredClone([w.clans, w.crowns, ...heroes.map((h) => h.clan)])
    const live = () => ownership(world, [first, second])
    function disk() {
      const loaded = restore()
      return ownership(loaded.world, [a, b].map(({ hash }) => loaded.accounts.get(hash).hero))
    }
    function retry(hero, data, expected) {
      const before = live()
      const { crowns, clans } = world
      assert.deepEqual(disk(), before)
      // A reported false, and a real filesystem error before rename.
      assert.equal(commitClan(room, hero.id, data, () => false), failure)
      assert.deepEqual(live(), before)
      mkdirSync(blocker)
      assert.equal(commitClan(room, hero.id, data, write), failure)
      rmdirSync(blocker)
      assert.equal(world.clans, clans)
      assert.equal(world.crowns, crowns)
      assert.deepEqual(live(), before)
      assert.deepEqual(disk(), before)
      assert.equal(commitClan(room, hero.id, data, write), expected)
      assert.deepEqual(disk(), live())
    }
    write(room)
    retry(first, create, 'Joined Ravens.')
    const id = first.clan
    const banner = { name: create.name, color: create.color, clan: id, by: first.name }
    world.crowns[0] = { ...banner }
    world.crowns[1] = { ...banner }
    write(room)
    retry(second, { action: 'join', id }, 'Joined Ravens.')
    assert.deepEqual(world.clans[id].members, [a.id, b.id])
    retry(first, leave, 'Left Ravens.')
    assert.deepEqual(world.clans[id].members, [b.id])
    assert.deepEqual(world.crowns[0], banner)
    retry(second, leave, 'Left Ravens.')
    assert.equal(world.clans[id], undefined)
    assert.ok(world.crowns.every(c => c === null))
    let calls = 0
    assert.match(commitClan(room, second.id, leave, () => ++calls), /not in a clan/)
    assert.equal(calls, 0)
  })
}
