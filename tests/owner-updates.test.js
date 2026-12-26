import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { readDefender } from './realm-route.mjs'

const wire = (value) => JSON.parse(JSON.stringify(value))

function fixture() {
  const world = createWorld()
  world.publicRealm = true
  const hero = join(world, 'owner', 'Nela')
  const other = join(world, 'other', 'Lev')
  const owner = { id: hero.id, packed: true }
  const plain = { id: hero.id }
  const neighbour = { id: other.id, packed: true }
  const room = { world }
  const controls = {}
  function update() {
    const send = realmBroadcast(room, [])
    for (const peer of [owner, plain, neighbour]) {
      const message = JSON.parse(send(peer))
      peer.view = readState(peer.view, message, peer.id)
      assert.deepEqual(peer.view.players[peer.id], wire(world.players[peer.id]))
      peer.packet = message
    }
    const raw = owner.packet.hero
    const current = world.players[owner.id]
    readDefender(controls, owner.packet)
    for (const key of ['cd', 'mp', 'potionCd', 'maxHp', 'potions'])
      assert.deepEqual(controls[key], current[key])
    for (const key of ['x', 'z', 'hp', 'combat']) assert.equal(raw[key], current[key])
    return raw
  }
  assert.deepEqual(update(), wire(hero))
  return { owner, plain, neighbour, hero, other, update }
}

test('packed rewards replace changed subtrees and preserve exact motion and previous snapshots', () => {
  const { owner, plain, neighbour, hero, update } = fixture()
  const previous = owner.view.players.owner
  const initial = wire(previous)
  hero.gold += 17
  hero.xp += 2
  hero.potions = 0
  hero.maxHp++
  hero.forged.armor[3]++
  hero.pilgrimage[1].mask = 4
  hero.cd[1] = 1 / 7
  hero.x += 1 / 3
  const delta = update()
  assert.equal(delta.id, undefined)
  assert.equal(delta.weapons, undefined)
  assert.deepEqual(delta.forged, hero.forged)
  assert.deepEqual(previous, initial)
  assert.deepEqual(plain.packet.hero, wire(hero))
  assert.ok(Buffer.byteLength(JSON.stringify(delta)) < Buffer.byteLength(JSON.stringify(hero)))
  assert.equal(neighbour.view.players.owner.gold, undefined)
  assert.equal(neighbour.view.players.owner.forged.armor[3], undefined)
  assert.equal(neighbour.packet.hero.pilgrimage, undefined)
  const unchanged = update()
  for (const key of ['gold', 'xp', 'forged', 'pilgrimage', 'potions', 'maxHp'])
    assert.equal(unchanged[key], undefined)
  hero.forged.armor[3]++
  assert.equal(update().forged.armor[3], 2)
})

test('lost send and new recipient both require complete private state', () => {
  const { hero, owner, other, update } = fixture()
  hero.weapons.push(2)
  hero.xp++
  owner.rows = null
  owner.view = undefined
  assert.deepEqual(update(), wire(hero))
  assert.equal(owner.packet.patch.reset, true)
  assert.equal(update().id, undefined)
  owner.id = other.id
  assert.deepEqual(update(), wire(other))
  assert.equal(update().id, undefined)
})

test('layout changes and disappearing values clear old fields even with stable key counts', () => {
  const { hero, update } = fixture()
  hero.leap = 1
  assert.deepEqual(update(), wire(hero))
  delete hero.leap
  hero.duel = { peer: 'other', phase: 'received' }
  assert.deepEqual(update(), wire(hero))
  hero.duel = undefined
  assert.deepEqual(update(), wire(hero))
  assert.equal(update().id, undefined)
  delete hero.duel
  assert.deepEqual(update(), wire(hero))
  hero.frozen = 0.3
  assert.deepEqual(update(), wire(hero))
  hero.frozen = undefined
  assert.deepEqual(update(), wire(hero))
  hero.gust = 1
  assert.equal(update().gust, 1)
  hero.gust = 0
  hero.gold++
  assert.equal(update().gust, 0)
  assert.equal(update().gust, undefined)
})

test('packed owner statuses omit repeats, report exact recovery and keep mutable echoes', () => {
  const { update, hero, owner, plain } = fixture()
  assert.ok(!('rescue' in update()))
  assert.equal(plain.packet.hero.rescue, 0)
  Object.assign(hero, { rescue: 1 / 7, signatureCd: 2, echo: { remaining: 3, timer: 1 } })
  assert.equal(update().rescue, 1 / 7)
  hero.echo.remaining--
  const changed = update()
  assert.ok(!('signatureCd' in changed))
  assert.equal(changed.echo.remaining, 2)
  Object.assign(hero, { rescue: 0, signatureCd: 0, echo: null })
  const clear = update()
  assert.equal(clear.rescue, 0)
  assert.equal(clear.signatureCd, 0)
  assert.equal(clear.echo, null)
  assert.ok(!('echo' in update()))
  owner.rows = null
  assert.deepEqual(update(), wire(hero))
})
