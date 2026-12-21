import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { stops, KILN } from '../src/expeditions/orsava/orsava-plan.js'
import { scar, atScar, nearStop, mirrorsAligned, sunLord } from '../src/expeditions/orsava/orsava.js'
import { WAYPOINTS } from '../src/world/places.js'
import { createActor } from '../src/render/actors/actors.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

function at(p, i) {
  Object.assign(p, { x: stops[i].x, z: stops[i].z })
}
function wait(world, seconds) {
  const events = []
  for (let i = 0; i < seconds; i++) events.push(...step(world, {}, Math.min(1, seconds - i)))
  return events
}
function pair(c, profile) {
  c.world = createWorld()
  c.a = join(c.world, 'a', 'Jade', profile)
  c.b = join(c.world, 'b', 'Onyx', profile)
}
function project(c) {
  const packet = JSON.parse(realmBroadcast(c, [])(c.peer))
  c.view = readState(c.view, packet, c.peer.id)
  return c.view.players.a
}
export const sunSteps = {
  'two new mages at the Red Scar'(c) {
    pair(c)
    const action = 'travel:' + WAYPOINTS.indexOf(scar)
    step(c.world, { a: { action }, b: { action } })
    assert.ok(atScar(c.a) && atScar(c.b))
    c.before = [c.a, c.b].map((p) => [p.gold, ...p.scrolls])
  },
  'both cross and only one accepts Iven’s request'({ world, a, b }) {
    step(world, { a: { action: 'barge:0' }, b: { action: 'barge:0' } })
    assert.ok(nearStop(a, 0) && nearStop(b, 0))
    at(a, 1)
    step(world, { a: { action: 'sun:1' } })
    at(a, 0)
  },
  'both can sail back free and only the volunteer is seeking Nima'({ world, a, b, before }) {
    step(world, { a: { action: 'barge:1' }, b: { action: 'barge:1' } })
    assert.ok(atScar(a) && atScar(b))
    assert.deepEqual(
      [a, b].map((p) => [p.gold, ...p.scrolls]),
      before,
    )
    assert.deepEqual([a.sunQuest, b.sunQuest], [1, 0])
  },
  'a mage beside each mirror in the Kiln'(c) {
    pair(c, { level: 21, sunQuest: 3 })
    at(c.a, 6)
    at(c.b, 7)
  },
  'they turn both mirrors twice and approach the copper lock together'({ world, a, b }) {
    for (let i = 0; i < 2; i++) step(world, { a: { action: 'sun:6' }, b: { action: 'sun:7' } })
    at(a, 8)
    at(b, 8)
    step(world, { a: { action: 'sun:8' }, b: { action: 'sun:8' } })
  },
  'only one Many-Faced One appears and both mirrors stay aligned'({ world }) {
    assert.equal(world.enemies.filter((e) => e.sunBoss === 1).length, 1)
    assert.equal(sunLord(world, 1).name, 'The Many-Faced One')
    assert.ok(mirrorsAligned(world))
  },
  'a fireball reflected down the west lane'(c) {
    c.world = createWorld()
    const p = (c.mage = join(c.world, 'me', 'Gold', { level: 21, sunQuest: 3 }))
    c.world.orsava.mirrors = [2, 2]
    at(p, 8)
    step(c.world, { me: { action: 'sun:8' } })
    sunLord(c.world, 1).frozen = 10
    p.x = KILN - 10
    step(c.world, { me: { cast: 1, auto: true } })
    wait(c.world, 2.4)
    assert.ok(c.world.orsava.kiln.echo > 0)
  },
  'its caster crosses east and casts another spell during the warning'(c) {
    c.mage.x = KILN + 10
    step(c.world, { me: { cast: 4, auto: true } })
    c.events = wait(c.world, 3)
  },
  'the reflection still lands in the west and grants no kill'({ world, mage, events }) {
    const boss = sunLord(world, 1)
    const shots = events.filter((e) => e.id === boss.id && e.type === 'fire')
    assert.ok(shots.length && shots.every((e) => e.x === KILN - 10))
    assert.equal(mage.hp, mage.maxHp)
    assert.equal(mage.kills, 0)
  },
  'Azra charging an inversion beside a tethered mage'(c) {
    const world = createWorld()
    const p = join(world, 'me', 'Citrine', { level: 23, sunQuest: 4 })
    at(p, 11)
    step(world, { me: { action: 'sun:11' } })
    at(p, 12)
    step(world, { me: { action: 'sun:12' } })
    assert.ok(p.tether)
    c.save = saveWorld(world)
  },
  'the saved encounter resumes and the mage holds position'(c) {
    c.world = loadWorld(c.save)
    const remaining = c.world.orsava.court.turn
    assert.ok(remaining > 6.9)
    wait(c.world, remaining + 0.001)
  },
  'the cage opens for fourteen seconds and the mage earns assist credit on stable ground'({ world }) {
    const p = world.players.me
    const s = world.orsava.court
    assert.ok(s.open > 13.95 && s.open <= 14)
    assert.ok(s.run > 0 && p.sunRun === -s.run)
    assert.deepEqual([p.x, p.z], [stops[12].x, stops[12].z])
  },
  'a saved woman mage from before the lineage choice'(c) {
    const world = createWorld()
    const p = join(world, 'me', 'Indigo', {
      version: 2,
      appearance: 'woman',
      level: 20,
      armors: [4],
      eirnQuest: 5,
    })
    delete p.darkElf
    c.save = saveWorld(world)
  },
  'the mage resumes that save'(c) {
    c.mage = loadWorld(c.save).players.me
  },
  'the mage remains a human woman with the same armor and progress'({ mage }) {
    assert.deepEqual(
      [mage.darkElf, mage.appearance, mage.armor, mage.level, mage.eirnQuest],
      [false, 'woman', 4, 20, 5],
    )
  },
  'a human mage beside a companion using compact frames'(c) {
    pair(c, { level: 23, sunQuest: 4, gold: 231 })
    c.peer = { id: 'b', packed: true }
    c.world.publicRealm = true
    assert.ok(!project(c).darkElf)
  },
  'the mage becomes a dark elf man and changes back to human'(c) {
    c.changes = ['appearance:elf-man', 'appearance:man'].map((action) => {
      step(c.world, { a: { action } })
      return project(c)
    })
  },
  'the companion sees both changes without receiving the mage’s private quest or gold'({ changes }) {
    assert.deepEqual(
      changes.map((p) => !!p.darkElf),
      [true, false],
    )
    for (const p of changes) {
      assert.equal(p.appearance, 'man')
      assert.equal(p.gold, undefined)
      assert.equal(p.sunQuest, undefined)
    }
  },
  'a mage wearing armor and the sun mantle'(c) {
    c.actor = createActor('mage')
    c.params = { portrait: true, appearance: 'woman', sunMantle: true, armor: 4, weapon: 5 }
    c.actor.animate(0, 0.02, c.params)
    c.head = c.actor.root.getObjectByName('mageHead')
    c.human = c.head.geometry
    c.suit = c.actor.root.children[0].geometry
  },
  'the player selects dark elf in the portrait'({ actor, params }) {
    actor.animate(0.02, 0.02, { ...params, darkElf: true })
  },
  'the face mesh changes while the armor and mantle keep their skeleton'({ actor, head, human, suit }) {
    const model = actor.root.children[0]
    const mantle = actor.root.getObjectByName('forgeInlay')
    assert.notEqual(head.geometry, human)
    assert.equal(model.geometry, suit)
    assert.ok(mantle.visible)
    assert.equal(mantle.skeleton, model.skeleton)
    assert.equal(head.skeleton, model.skeleton)
  },
}
