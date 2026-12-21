import assert from 'node:assert/strict'
import { createWorld, join, step, leave, loadWorld, saveWorld, resumeHero } from '../src/core/sim.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { northAction, northLord } from '../src/expeditions/norrveil/norrveil.js'

function team(c, northQuest, count = 2) {
  c.world = createWorld()
  c.mages = ['Edda', 'Loki', 'Inga']
    .slice(0, count)
    .map((id) => join(c.world, id, id, { level: 55, northQuest }))
}
function move(p, i) {
  Object.assign(p, { x: beacons[i].x, z: beacons[i].z })
}
function use(w, p, i) {
  move(p, i)
  step(w, { [p.id]: { action: 'north:' + i } })
}
function together(w, mages, i) {
  const inputs = {}
  for (const p of mages) {
    move(p, i)
    inputs[p.id] = { action: 'north:' + i }
  }
  step(w, inputs)
}

export const northSteps = {
  'two mages at the abbey organ with the Moon glyph lit'(c) {
    team(c, 3)
    use(c.world, c.mages[0], 6)
    assert.equal(c.world.norrveil.organ, 1)
  },
  'one plays Star too soon and the pair retry using the visible glyphs'(c) {
    const {
      world,
      mages: [a, b],
    } = c
    use(world, b, 7)
    c.afterMistake = world.norrveil.organ
    assert.match(northAction(world, b, 7), /Moon → Sun → Star/)
    use(world, a, 6)
    use(world, b, 8)
    use(world, a, 7)
    together(world, c.mages, 9)
  },
  'the mistake clears the sequence and the corrected melody awakens one Cantor'({ world, afterMistake }) {
    assert.equal(afterMistake, 0)
    assert.equal(world.norrveil.organ, 3)
    assert.equal(world.enemies.filter((e) => e.northBoss === 1).length, 1)
  },
  'a lantern bearer has nearly reached the Drift stand'(c) {
    team(c, 4, 3)
    const p = c.mages[0]
    use(c.world, p, 12)
    move(p, 13)
    p.z += 3
    assert.equal(c.world.norrveil.lantern.carrier, p.id)
  },
  'the bearer disconnects and two companions reach for the lantern together'({ world, mages }) {
    const [bearer, ...others] = mages
    leave(world, bearer.id)
    assert.equal(world.norrveil.lantern.carrier, '')
    assert.equal(world.norrveil.lantern.stand, 1)
    together(world, others, 13)
  },
  'the nearest stand releases the only light to exactly one companion'({ world, mages }) {
    const others = mages.slice(1)
    assert.equal(others.filter((p) => northAction(world, p, 14)).length, 1)
    for (const p of others) for (const i of [12, 13]) assert.equal(northAction(world, p, i), null)
  },
  'Hadrun has sunk the centre floe and a mage has struck his reflection'(c) {
    team(c, 4, 1)
    const [p] = c.mages
    for (const i of [12, 13, 13, 14, 15]) use(c.world, p, i)
    for (let i = 0; i < 8; i++) step(c.world, {}, 1)
    const boss = northLord(c.world, 2)
    assert.equal(c.world.norrveil.meridian.phase, 'dive')
    step(c.world, { [p.id]: { cast: 4, auto: true } })
    assert.ok(boss.hp < boss.maxHp)
    c.hp = boss.hp
    c.before = structuredClone(c.world.norrveil.meridian)
  },
  'the realm restarts and the mage rejoins before the ice returns'(c) {
    const [p] = c.mages
    const saved = saveWorld({ ...c.world, players: {} })
    c.world = loadWorld(saved, { party: true })
    c.mage = resumeHero(c.world, p.id, p)
  },
  'the same floe is submerged for the remaining dive time and the hit still counts'({
    world,
    before,
    hp,
    mage,
  }) {
    assert.equal(before.lane, 1)
    assert.deepEqual(world.norrveil.meridian, before)
    assert.equal(northLord(world, 2).hp, hp)
    assert.equal(mage.northRun, -before.run)
  },
  'one mage has wounded the Cantor beside two companions'(c) {
    team(c, 3, 3)
    const [p] = c.mages
    for (const i of [6, 8, 7, 9]) use(c.world, p, i)
    for (const mage of c.mages) move(mage, 9)
    step(c.world, { [p.id]: { cast: 4, auto: true } })
    const boss = northLord(c.world, 1)
    assert.ok(boss.hp < boss.maxHp)
  },
  'a second mage finishes the fight while the third watches'({ world, mages }) {
    const p = mages[1]
    for (let tick = 0; tick < 600 && northLord(world, 1); tick++) {
      const cast = [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i])
      step(world, { [p.id]: { cast, auto: true } }, 0.05)
    }
  },
  'both attackers earn a kill and passage to the Meridian and the spectator earns neither'({ world, mages }) {
    assert.equal(northLord(world, 1), undefined)
    assert.deepEqual(
      mages.map((p) => p.kills),
      [1, 1, 0],
    )
    assert.deepEqual(
      mages.map((p) => p.northQuest),
      [4, 4, 3],
    )
    assert.deepEqual(
      mages.map((p) => !!northAction(world, p, 10)),
      [true, true, false],
    )
  },
}
