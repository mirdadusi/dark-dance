import assert from 'node:assert/strict'
import { milestones } from '../src/core/ascent.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'
import { createWorld, join, step, saveWorld, loadWorld, advanceTime } from '../src/core/sim.js'

function cinderbrand(c) {
  c.w = createWorld()
  c.p = join(c.w, 'me', 'Mara', {
    version: 2, level: 10, weapons: [5], talents: [8], mastery: [1, 1],
    forged: { weapon: [0, 0, 0, 0, 0, 5] }, training: [5], runes: [1, 0, 0, 0, 1],
  })
}

function patrol(c, kind, z) {
  cinderbrand(c)
  Object.assign(c.p, { z: -5, safe: 0 })
  c.e = c.w.enemies.find((e) => e.patrol && e.kind === kind && e.level === 10)
  Object.assign(c.e, { x: 0, z, home: { x: 0, z }, patrol: { x: 0, z } })
  c.w.enemies = [c.e]
}

export const fieldCombatSteps = {
  'a saved Cinderbrand mage at the Rookhaven attack and nineteen onlookers'(c) {
    cinderbrand(c)
    c.w.publicRealm = true
    advanceTime(c.w, 455)
    c.w.enemies = c.w.enemies.filter(e => e.raid)
    const first = c.w.enemies[0]
    Object.assign(c.p, { x: first.x - 3, z: first.z })
    c.w = loadWorld(saveWorld(c.w))
    c.e = c.w.enemies[0]
    for (let i = 0; i < 19; i++)
      Object.assign(join(c.w, 'watch' + i, 'Anvil'), { x: c.e.x - 4, z: c.e.z })
  },
  'only the defender casts Potency Tempest on the first archer'(c) {
    step(c.w, { me: { cast: 4, ax: c.e.x, az: c.e.z } })
  },
  'the archer takes the same 810 damage as it would with an empty street'({ e }) {
    assert.equal(e.kind, 'archer')
    assert.equal(e.maxHp - e.hp, 810)
  },
  'two mages and a bystander beside the last public caravan raider'(c) {
    c.w = { ...createWorld(), publicRealm: true, lootSeed: 123 }
    advanceTime(c.w, 172)
    c.e = c.w.enemies.find(e => e.raid)
    c.w.enemies = [c.e]
    for (const id of ['one', 'two', 'watch'])
      Object.assign(join(c.w, id, id, { level: 10 }), { x: c.e.x, z: c.e.z + 3 })
  },
  'one mage wounds the raider and the other finishes the fight'(c) {
    step(c.w, { one: { cast: 2 } })
    assert.ok(c.e.hp > 0 && c.e.hp < c.e.maxHp)
    for (let i = 0; i < 100 && c.e.hp; i++) step(c.w, { two: { cast: 0, auto: true } }, 0.1)
  },
  'both defenders earn one kill and one rescue each and the bystander earns nothing'({ w }) {
    assert.equal(w.vigil.outcome, 'won')
    for (const id of ['one', 'two']) {
      const p = w.players[id]
      assert.deepEqual([p.kills, p.scrolls[1]], [1, 2])
    }
    const p = w.players.watch
    assert.deepEqual([p.kills, p.xp, p.gold, p.scrolls[1]], [0, 0, 25, 1])
    assert.ok(!w.drops.some(d => d.owner === p.id))
  },
  'a level 10 mage with a honed Cinderbrand facing a level 10 patrol wraith'(c) {
    patrol(c, 'wraith', -11)
  },
  'the mage opens with Potency Tempest'(c) {
    step(c.w, { me: { cast: 4, auto: true } })
  },
  'the wraith takes all 810 damage and a follow-up Arc Bolt finishes it'({ w, p, e }) {
    assert.equal(e.maxHp - e.hp, 810)
    assert.ok(e.hp > 0)
    step(w, { me: { cast: 0, auto: true } })
    step(w, {}, 0.35)
    assert.equal(e.hp, 0)
    assert.equal(p.kills, 1)
  },
  'an elite patrol knight within sweeping distance'(c) {
    patrol(c, 'knight', -8)
  },
  'the mage walks out of the announced opening sweep'(c) {
    c.warning = step(c.w, {}).find((event) => event.type === 'attack')
    assert.ok(c.warning?.radius >= 3 && c.warning.delay >= 1)
    c.swing = [
      ...step(c.w, { me: { x: 1 } }, 0.85),
      ...step(c.w, {}, 0.35),
    ].find((event) => event.type === 'slam')
  },
  'the blow lands at the original aim point and misses the mage'({ p, warning, swing }) {
    assert.deepEqual([swing.x, swing.z, swing.radius], [warning.tx, warning.tz, warning.radius])
    assert.ok(Math.hypot(p.x - swing.x, p.z - swing.z) > swing.radius)
    assert.equal(p.hp, p.maxHp)
  },
  'a checkpoint with a half-wounded veteran at a camp'(c) {
    const w = createWorld()
    join(w, 'me', 'Mara')
    c.record = saveWorld(w)
    const old = c.record.world.enemies.find((e) => e.camp != null && e.kind === 'wraith' && e.level === 3)
    c.id = old.id
    old.maxHp = 78
    old.hp = 39
  },
  'the game restores the encounter twice'(c) {
    c.w = loadWorld(saveWorld(loadWorld(c.record)))
  },
  'the veteran has the new health budget and remains half wounded'({ w, id }) {
    const veteran = w.enemies.find((e) => e.id === id)
    assert.ok(veteran.maxHp > 78)
    assert.equal(veteran.hp, Math.round(veteran.maxHp / 2))
  },
  'a level 100 mage entering the Ascended Crown alone'(c) {
    c.w = createWorld()
    c.p = join(c.w, 'me', 'Mara', {
      version: 2, level: 100, talents: [46], training: [5], riftMarks: 4, runes: [0, 0, 0, 0, 1],
      weapons: [7], forged: { weapon: Array(8).fill(5) }, school: 'fire', branches: [[1, 2]],
      mastery: milestones.map(m => 1 + m.options.findIndex(o => o.stat === 'power')),
    })
    Object.assign(c.p, { x: rifts[2].x, z: rifts[2].z })
    step(c.w, { me: { action: 'rift:2:ascend' } })
    step(c.w, {}, 1)
    step(c.w, {}, 1)
    c.e = c.w.enemies.find(e => e.rift === 2 && e.kind === 'archer')
  },
  'the mage strikes the wave archer with a Potency Tempest and a direct Dawnspike shard'({ w, e }) {
    step(w, { me: { cast: 4, ax: e.x, az: e.z } })
    step(w, {}, 0.35)
  },
  'the archer survives and its wounds persist through a reload'({ w, e }) {
    assert.equal(e.maxHp - e.hp, 4957)
    assert.ok(e.hp > 0)
    const resumed = loadWorld(saveWorld(w)).enemies.find(a => a.id === e.id)
    assert.deepEqual([resumed.hp, resumed.maxHp], [e.hp, e.maxHp])
  },
  'a level 25 mage replaying Lantern Scar on the seventh journey'(c) {
    c.w = createWorld()
    const p = join(c.w, 'me', 'Mara', { level: 25 })
    c.w.won = true
    c.w.cycle = 5
    step(c.w, { me: { action: 'restart' } })
    Object.assign(p, { x: rifts[0].x, z: rifts[0].z })
    step(c.w, { me: { action: 'rift:0' } })
  },
  'the Bellkeeper appears after the second wave'({ w }) {
    for (let wave = 1; wave <= 3; wave++) {
      w.time = w.rifts[0].until
      step(w, {})
      assert.equal(w.rifts[0].wave, wave)
      if (wave === 3) break
      w.enemies = w.enemies.filter(e => e.rift !== 0)
      step(w, {})
    }
  },
  'his health exceeds one honed Potency Tempest'({ w }) {
    const boss = w.enemies.find(e => e.riftBoss)
    assert.equal(boss.level, 25)
    assert.ok(boss.hp > 1476)
    assert.equal(loadWorld(saveWorld(w)).enemies.find(e => e.riftBoss).hp, boss.hp)
  },
}
