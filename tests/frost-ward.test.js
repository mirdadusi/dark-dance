import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { persistArena } from '../src/core/arena.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { decodeEffects } from '../src/net/packed.js'
import { partyView, partyFrames } from '../src/net/hero-snapshot.js'
import { readState } from '../src/net/stream.js'

function match(crowd = 0) {
  const w = createWorld()
  w.publicRealm = true
  w.enemies = []
  for (let i = 0; i < crowd; i++) join(w, 'p' + i, 'Mage' + i)
  const a = join(w, 'a', 'Alar'),
    b = join(w, 'b', 'Bran')
  for (const id of ['a', 'b']) step(w, { [id]: { action: 'duel:enter' } })
  step(w, { a: { action: 'duel:ask:b' } })
  step(w, { b: { action: 'duel:accept:' + b.duel.id } })
  for (let i = 0; i < 3; i++) step(w, {}, 1)
  step(w, {}, 0.1)
  assert.equal(b.duel.phase, 'fight')
  return { w, a, b }
}

const ice = { b: { cast: 2, auto: true } }
const shot = { a: { cast: 0, auto: true } }
const has = (events, type) => events.some((e) => e.type === type)

test('a successful Frost Nova catches exactly one direct shot and strengthens one primary Arc Bolt', () => {
  const { w, a, b } = match()
  const t = w.time
  const raised = step(w, { ...shot, ...ice }, 0.05)
  assert.ok(has(raised, 'ward'))
  assert.equal(b.duel.guardUntil, t + 0.5)
  assert.ok(b.mp < b.maxMp && b.cd[2] > 5)
  const normal = w.bolts[0].power
  assert.ok(has(step(w, {}, 0.35), 'parry'))
  assert.equal(w.bolts.length, 0)
  assert.equal(b.hp, b.maxHp)
  assert.equal(b.duel.guardUntil, undefined)
  assert.ok(Math.abs(b.duel.counterUntil - (t + (11 - 0.8) / 26 + 2)) < 1e-8)
  assert.equal(persistArena(b).duel, undefined)
  b.weapon = 6
  assert.ok(has(step(w, { b: { cast: 0, auto: true } }, 0.05), 'riposte'))
  assert.deepEqual(
    w.bolts.map((b) => b.power),
    [normal * 0.4, normal * 0.4, normal * 1.5],
  )
  assert.equal(b.duel.counterUntil, undefined)
  step(w, {}, 0.33)
  assert.ok(!has(step(w, { b: { cast: 0, auto: true } }, 0.05), 'riposte'))
  assert.equal(w.bolts.at(-1).power, normal)
  assert.ok(a.hp < a.maxHp)
})

test('a ward absorbs only one of two primary shots touching in the same window', () => {
  const { w, a, b } = match()
  step(w, { a: { cast: 1, auto: true } }, 0.1)
  step(w, { ...shot, ...ice }, 0.05)
  assert.equal(w.bolts.length, 2)
  const impacts = step(w, {}, 0.43)
  assert.equal(impacts.filter((e) => e.type === 'parry').length, 1)
  assert.equal(impacts.filter((e) => e.type === 'hit' && e.id === b.id && e.source === a.id).length, 1)
  assert.ok(has(impacts, 'fire'))
  assert.ok(b.hp < b.maxHp)
  assert.equal(w.bolts.length, 0)
})

test('private party frames merge only the recipient’s active clock into the common scene', () => {
  const { w, a, b } = match()
  w.publicRealm = false
  const spectator = join(w, 'c', 'Cora')
  const plain = partyFrames(w, [])
  assert.equal(plain(a.id), plain(b.id))
  const events = step(w, { a: { cast: 2 }, b: { cast: 2 } })
  const frame = partyFrames(w, events)
  for (const viewer of [a, b, spectator]) {
    const packet = JSON.parse(frame(viewer.id))
    assert.deepEqual(packet.events, events)
    assert.equal(packet.world.time, w.time)
    for (const owner of [a, b]) {
      assert.ok(owner.duel.guardUntil > w.time)
      assert.equal(
        packet.world.players[owner.id].duel.guardUntil,
        viewer === owner ? owner.duel.guardUntil : undefined,
      )
    }
  }
})

test('direct fire is extinguished while a ground burst beside a warded mage still deals area damage', () => {
  for (const direct of [true, false]) {
    const { w, b } = match()
    step(w, { a: { cast: 1, ax: b.x, az: b.z - (direct ? 0 : 2) } }, 0.16)
    const events = step(w, ice, 0.44)
    assert.equal(has(events, 'parry'), direct)
    assert.equal(has(events, 'fire'), !direct)
    assert.equal(b.hp === b.maxHp, direct)
    assert.equal(w.bolts.length, 0)
  }
})

test('substep contact time decides expiry, a missed window cannot be refreshed on cooldown', () => {
  for (const early of [true, false]) {
    const { w, b } = match()
    const margin = early ? -0.002 : 0.002
    step(w, ice, 0.5 - (11 - 0.8) / 26 + margin)
    step(w, shot, 0.03)
    const events = step(w, ice, 0.4)
    assert.equal(has(events, 'ward'), false)
    assert.equal(has(events, 'parry'), early)
    assert.equal(b.hp === b.maxHp, early)
    if (early) {
      for (let i = 0; i < 2; i++) step(w, {}, 1)
      assert.equal(has(step(w, { b: { cast: 0, auto: true } }), 'riposte'), false)
    }
  }
})

test('no charge is granted outside a fight or retained on surrender', () => {
  const { w, a, b } = match()
  step(w, { ...shot, ...ice }, 0.4)
  assert.ok(b.duel.counterUntil > w.time)
  step(w, { b: { action: 'duel:yield:' + b.duel.id } })
  assert.equal(b.duel, undefined)
  assert.equal(has(step(w, { b: { cast: 0, auto: true } }), 'riposte'), false)
  assert.equal(has(step(w, ice), 'ward'), false)
  assert.equal(has(step(w, { a: { cast: 2, auto: true } }), 'ward'), false)
  assert.equal(a.duel, undefined)
})

test('both duelists see cues in dense packed, plain and legacy frames, only the owner gets clocks', () => {
  const { w, a, b } = match(72)
  for (const p of Object.values(w.players)) if (!p.duel) Object.assign(p, { x: a.x, z: a.z })
  const room = { world: w, byId: new Map([a, b].map(({ id }) => [id, { profile: { friends: [] } }])) }
  const feeds = [a, b].flatMap(({ id }) => [{ id, packed: true }, { id }, { id, legacy: true }])
  function check(events, type) {
    const send = realmBroadcast(room, events)
    for (const peer of feeds) {
      const packet = JSON.parse(send(peer, peer.legacy))
      decodeEffects(packet)
      const cue = packet.events.find((e) => e.type === type)
      assert.equal(cue.id, b.id)
      assert.ok(Number.isFinite(cue.yaw))
      assert.deepEqual(Object.keys(cue).sort(), ['id', 'type', 'x', 'yaw', 'z'])
      peer.world = readState(peer.world, packet, peer.id)
      for (const shot of peer.world.bolts) {
        assert.equal(shot.duel, undefined)
        assert.equal(shot.parryable, undefined)
      }
      const mine = peer.id === b.id
      assert.equal(peer.world.players.b.duel?.guardUntil, mine ? b.duel.guardUntil : undefined)
      assert.equal(peer.world.players.b.duel?.counterUntil, mine ? b.duel.counterUntil : undefined)
      const party = partyView(w, peer.id)
      assert.equal(party.players.b.duel.guardUntil, mine ? b.duel.guardUntil : undefined)
      assert.equal(party.players.b.duel.counterUntil, mine ? b.duel.counterUntil : undefined)
    }
  }
  check(step(w, { ...shot, ...ice }, 0.05), 'ward')
  check(step(w, {}, 0.35), 'parry')
  check(step(w, { b: { cast: 0, auto: true } }), 'riposte')
})
