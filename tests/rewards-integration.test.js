import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { test } from 'node:test'
import { createWorld, join, loadWorld, profileOf, saveWorld, step } from '../src/core/sim.js'
import { WAYPOINTS, entrance } from '../src/world/places.js'
import { huntLanding, schedule } from '../src/core/almanac.js'
import { SCROLL_CAP, scrolls } from '../src/core/rewards.js'
import { depart, enterParty, partyStore } from '../src/server/party-store.js'

const checkpoint = (w) => loadWorld(JSON.parse(JSON.stringify(saveWorld(w))))
const at = (p, target) => Math.hypot(p.x - target.x, p.z - target.z) < 0.01
const act = (w, action) => step(w, { me: { action } }, 0.05)

test('merchant training, equipped bonuses and stock charges persist across save and gear changes', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { gold: 500, weapons: [0, 1], armors: [0, 1], weapon: 1, armor: 1 })
  const { power, maxHp, maxMp, defense } = p
  for (const action of ['upgrade:training:0', 'upgrade:weapon:1', 'stock:0']) act(w, action)
  assert.equal(p.gold, 500)
  assert.equal(p.power, power)
  act(w, 'travel:1')
  assert.ok(at(p, WAYPOINTS[1]))
  for (const action of [
    'upgrade:training:0',
    'upgrade:training:1',
    'upgrade:training:2',
    'upgrade:weapon:1',
    'upgrade:armor:1',
    'stock:0',
  ])
    act(w, action)
  assert.equal(p.gold, 500 - 3 * 40 - 2 * 30 - scrolls[0].price)
  assert.equal(p.power, power + 4)
  assert.equal(p.maxHp, maxHp + 10)
  assert.equal(p.maxMp, maxMp + 8)
  assert.equal(p.defense, defense + 1)
  assert.deepEqual(p.scrolls, [3, 1, 1])
  const loaded = checkpoint(w)
  const q = loaded.players.me
  assert.deepEqual(profileOf(q), profileOf(p))
  assert.equal(q.power, p.power)
  assert.equal(q.defense, p.defense)
  act(loaded, 'weapon:0')
  act(loaded, 'armor:0')
  assert.equal(q.power, 24)
  assert.equal(q.defense, 0)
  act(loaded, 'weapon:1')
  act(loaded, 'armor:1')
  assert.equal(q.power, p.power)
  assert.equal(q.defense, p.defense)
})

test('Passage leaves a dungeon, Recall escapes combat and spent stacks stay empty after loading', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { scrolls: [1, 1, 1] })
  act(w, 'travel:5')
  act(w, 'enter:2')
  assert.ok(at(p, entrance(2)))
  p.combat = 1
  act(w, 'scroll:1:1')
  assert.equal(p.scrolls[1], 1)
  assert.ok(at(p, entrance(2)))
  p.combat = 0
  act(w, 'scroll:1:1')
  assert.ok(at(p, WAYPOINTS[1]))
  p.combat = 1
  act(w, 'scroll:0')
  assert.ok(at(p, WAYPOINTS[0]))
  assert.deepEqual(p.scrolls, [0, 0, 1])
  const loaded = checkpoint(w)
  const q = loaded.players.me
  assert.deepEqual(q.scrolls, [0, 0, 1])
  q.combat = 0
  act(loaded, 'scroll:1:2')
  assert.ok(at(q, WAYPOINTS[0]))
  assert.deepEqual(q.scrolls, [0, 0, 1])
})

test('a Hunt scroll only succeeds outdoors, out of combat and with a live target', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara')
  act(w, 'scroll:2:0')
  assert.equal(p.scrolls[2], 1)
  assert.ok(at(p, WAYPOINTS[0]))
  w.time += schedule(w, 0).seconds
  act(w, 'travel:3')
  assert.ok(schedule(w, 0).active)
  act(w, 'enter:0')
  act(w, 'scroll:2:0')
  assert.equal(p.scrolls[2], 1)
  assert.ok(at(p, entrance(0)))
  act(w, 'exit')
  p.combat = 1
  act(w, 'scroll:2:0')
  assert.equal(p.scrolls[2], 1)
  assert.ok(at(p, WAYPOINTS[3]))
  p.combat = 0
  act(w, 'scroll:2:0')
  assert.ok(at(p, huntLanding(0)))
  assert.equal(p.scrolls[2], 0)
  assert.equal(checkpoint(w).players.me.scrolls[2], 0)
})

test('one kill can pay gold and leave gear, potion and scroll pickups across a save', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', {
    kills: 2,
    weapons: [0, 1],
    armors: [0, 1],
    potions: 5,
    scrolls: [2, SCROLL_CAP, 1],
  })
  // This state gives a rare weapon and both consumables on the next normal kill.
  w.lootSeed = 1794
  w.enemies.length = 1
  w.enemies[0].hp = 1
  const events = step(w, { me: { cast: 0, auto: true } }, 0.45)
  assert.equal(p.kills, 3)
  const earned = events.find((e) => e.type === 'gold' && e.id === p.id)
  assert.ok(earned.value > 0)
  assert.equal(p.gold, 25 + earned.value)
  assert.deepEqual(w.drops.map((d) => d.slot).sort(), ['potion', 'scroll', 'weapon'])
  const loaded = checkpoint(w)
  assert.equal(loaded.lootSeed, w.lootSeed)
  assert.deepEqual(loaded.drops, w.drops)
  const q = loaded.players.me
  q.x = loaded.drops[0].x
  q.z = loaded.drops[0].z
  act(loaded, 'pickup')
  assert.equal(q.weapon, 2)
  assert.deepEqual(loaded.drops.map((d) => d.slot).sort(), ['potion', 'scroll'])
  q.potions--
  q.scrolls[1]--
  act(loaded, 'pickup')
  assert.equal(q.potions, 5)
  assert.equal(q.scrolls[1], SCROLL_CAP)
  assert.equal(loaded.drops.length, 0)
})

test('a party keeps its upgrades and unclaimed scroll private when a disconnected mage returns', (t) => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-rewards-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const w = room.world
  const { id, hash, token } = enterParty(room, { name: 'Cinder' })
  const p = w.players[id]
  p.gold = 250
  p.kills = 2
  w.lootSeed = 1794
  w.enemies.length = 1
  w.enemies[0].hp = 1
  const run = (input) => step(w, { [id]: input }, 0.05)
  for (const action of ['travel:1', 'upgrade:weapon:0', 'upgrade:training:0', 'stock:2', 'scroll:0'])
    run({ action })
  const power = p.power
  assert.equal(power, 26)
  assert.deepEqual(p.scrolls, [1, 1, 2])
  step(w, { [id]: { cast: 0, auto: true } }, 0.45)
  const loot = structuredClone(w.drops)
  assert.ok(loot.some((d) => d.owner === id && d.slot === 'scroll'))
  depart(room, id, hash)
  store.save(room)
  const loaded = partyStore(dir).read(room.code)
  const ally = enterParty(loaded, { name: 'Ember' })
  assert.equal(loaded.world.players[ally.id].power, 22)
  assert.equal(loaded.world.drops.length, 0)
  assert.equal(enterParty(loaded, { token }).id, id)
  const q = loaded.world.players[id]
  assert.equal(q.power, power)
  assert.deepEqual(profileOf(q), profileOf(p))
  assert.deepEqual(loaded.world.drops, loot)
})
