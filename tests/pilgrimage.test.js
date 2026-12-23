import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld, profileOf } from '../src/core/sim.js'
import { CAVES, caveAt, elders } from '../src/world/caverns.js'
import { springs, shrines, chapters } from '../src/core/pilgrimage.js'
import { combatXP, xpFor, milestones } from '../src/core/ascent.js'

function move(p, { x, z }) {
  Object.assign(p, { x, z })
}

test('Later ranks take longer, dangerous enemies remain worth hunting, choices are permanent', () => {
  const cost = Array.from({ length: 24 }, (_, i) => xpFor(i + 1))
  assert.deepEqual(cost.slice(0, 3), [68, 295, 805])
  assert.equal(
    cost.reduce((a, b) => a + b),
    2118876,
  )
  const foe = { level: 2, kind: 'wraith' }
  assert.ok(combatXP({ level: 15 }, foe) < combatXP({ level: 2 }, foe))
  assert.ok(combatXP({ level: 2 }, foe) < combatXP({ level: 2 }, { ...foe, rank: 2 }))
  const w = createWorld()
  const p = join(w, 'me', 'Wren', { level: 8, xp: 89, mastery: [-1, 4, 2, 1] })
  assert.deepEqual(p.mastery, milestones.map(() => 0))
  const hp = p.maxHp,
    mp = p.maxMp
  for (const action of ['mastery:0:1', 'mastery:0:2', 'mastery:1:2', 'mastery:2:1', 'mastery:5:2'])
    step(w, { me: { action } })
  assert.deepEqual(p.mastery, milestones.map((_, i) => (i < 2 ? i + 1 : 0)))
  assert.equal(p.maxHp, hp + 28)
  assert.equal(p.maxMp, mp + 32)
  const q = join(createWorld(), 'me', 'Wren', profileOf(p))
  assert.equal(q.maxHp, p.maxHp)
  assert.equal(q.maxMp, p.maxMp)
  assert.equal(q.xp, 89)
  assert.equal(milestones[5].level, 25)
  assert.equal(milestones.at(-1).level, 100)
})

for (const [i, c] of CAVES.entries())
  test(c.name + ' · water, both relics, guardian combat, blessing and return', () => {
    const w = createWorld(),
      level = c.level + 2,
      t = Math.floor((level - 1) / 2),
      s = i ? 3 : 2
    const p = join(w, 'me', 'Mara', {
      level,
      weapons: [s],
      armors: [s],
      talents: [t, t, 2],
      mastery: [1, 1, 1, 1],
    })
    const q = p.pilgrimage[i]
    const act = (verb, at) => {
      if (at) move(p, at)
      return step(w, { me: { action: verb } }, 0.05)
    }
    const pledge = 'pledge:' + i,
      draw = 'draw:' + i,
      enter = 'grotto:' + i,
      awaken = 'awaken:' + i + ':'
    act(pledge)
    act(enter)
    assert.equal(q.phase, 0)
    assert.equal(caveAt(p.x), -1)
    act('travel:' + (10 + i))
    act(pledge)
    act(draw)
    assert.equal(q.phase, 1)
    act(draw, springs[i])
    assert.equal(q.phase, 2)
    act(pledge, elders[i])
    act(pledge)
    assert.equal(p.gold, 25 + chapters[i][0].gold)
    act(enter, c)
    assert.equal(caveAt(p.x), i)
    const boss = w.enemies.find((e) => e.cave === i && e.kind === 'warden')
    assert.equal(boss.name, c.boss)
    act(awaken + '0')
    assert.equal(q.mask, 0)
    act(awaken + '1', shrines[i][1])
    act(awaken + '1')
    assert.equal(q.mask, 2)
    const saved = loadWorld(saveWorld(w))
    assert.deepEqual(saved.players.me.pilgrimage[i], { phase: 3, mask: 2 })
    assert.equal(saved.enemies.filter((e) => e.cave === i).length, 5)
    act(awaken + '0', shrines[i][0])
    assert.equal(q.phase, 4)
    act(awaken + '2', shrines[i][2])
    assert.equal(q.phase, 4, 'The northern relic needs a truce')
    // Fight a full-health encounter from the door with normal spells and potions.
    move(p, { x: c.cx, z: c.entryZ })
    for (let f = 0; f < 1500 && !w.caveReturn[i] && p.hp > 0; f++) {
      const nearest = Math.min(
        ...w.enemies.filter((e) => e.cave === i).map((e) => Math.hypot(p.x - e.x, p.z - e.z)),
      )
      const cast = p.mp > 40 && !p.cd[4] ? 4 : p.mp > 25 && !p.cd[1] ? 1 : !p.cd[2] && nearest < 5 ? 2 : 0
      step(
        w,
        {
          me: {
            z: p.z > -20 && nearest > 8 ? -1 : 0,
            auto: true,
            cast,
            action: p.hp < 0.53 * p.maxHp ? 'potion' : '',
          },
        },
        0.05,
      )
    }
    assert.ok(p.hp > 0)
    assert.ok(w.caveReturn[i] > w.time + 179)
    assert.ok(boss.attacks >= 2)
    assert.equal(w.won, false)
    act(awaken + '2', shrines[i][2])
    assert.equal(q.phase, 5)
    const again = loadWorld(saveWorld(w))
    assert.equal(again.caveReturn[i], w.caveReturn[i])
    again.time = again.caveReturn[i]
    step(again, {})
    assert.equal(again.enemies.filter((e) => e.kind === 'warden' && e.cave === i).length, 1)
    assert.equal(again.caveReturn[i], 0)
    act('exit', { x: c.cx, z: c.entryZ })
    assert.equal(caveAt(p.x), -1)
    const cash = p.gold
    act(pledge, elders[i])
    act(pledge)
    assert.equal(q.phase, 6)
    assert.equal(p.gold, cash + chapters[i][2].gold)
    const profile = profileOf(p)
    const unblessed = join(createWorld(), 'guest', 'Mara', { ...profile, pilgrimage: [] })
    const blessed = join(createWorld(), 'guest', 'Mara', profile)
    assert.equal(blessed.power - unblessed.power, i ? 9 : 0)
    assert.equal(blessed.mpRegen - unblessed.mpRegen, i ? 0 : 1.5)
  })

test('Two mages share one encounter and its rewards while keeping personal progress', () => {
  const w = createWorld()
  const c = CAVES[0]
  const mages = ['me', 'ally', 'away'].map((id) => join(w, id, id, { level: 14, pilgrimage: [{ phase: 3 }] }))
  for (const p of mages.slice(0, 2)) move(p, c)
  step(w, { me: { action: 'grotto:0' }, ally: { action: 'grotto:0' } })
  assert.equal(w.enemies.filter((e) => e.cave === 0).length, 5)
  move(mages[0], shrines[0][0])
  step(w, { me: { action: 'awaken:0:0' } })
  assert.deepEqual(
    mages.map((p) => p.pilgrimage[0].mask),
    [1, 0, 0],
  )
  for (const p of mages.slice(0, 2)) move(p, { x: c.cx, z: 6 })
  for (let k = 0; k < 110 && !mages[0].kills; k++)
    step(w, { me: { cast: 0, auto: true }, ally: { cast: 0, auto: true } }, 0.05)
  assert.ok(mages[0].kills)
  assert.equal(mages[1].kills, mages[0].kills)
  assert.equal(mages[2].kills, 0)
})
