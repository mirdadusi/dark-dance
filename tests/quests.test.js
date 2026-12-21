import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import {
  ARMORS,
  WEAPONS,
  createWorld,
  join,
  loadWorld,
  profileOf,
  saveWorld,
  step,
  validAction,
} from '../src/core/sim.js'
import { activeQuest, progress, questLabel, villagers, villagerAt } from '../src/core/quests.js'
import { SITES, walkable } from '../src/world/land.js'
import { throne } from '../src/world/places.js'
import { enterParty, depart, partyStore } from '../src/server/party-store.js'
import { createActor } from '../src/render/actors/actors.js'

function game(initial = {}) {
  const w = createWorld()
  const p = join(w, 'me', 'Moth', { version: 2, ...initial })
  const tick = (input = {}, dt = 1 / 60) => step(w, { me: input }, dt)
  const act = (action) => tick({ action })
  function visit({ x, z }) {
    Object.assign(p, { x, z })
    return tick()
  }
  return { w, p, tick, act, visit }
}

test('both villagers are a short walk west of the market and must be visited in person', () => {
  for (const [i, npc] of villagers.entries()) {
    const { w, p, act, tick } = game()
    assert.ok(walkable(npc.x, npc.z))
    assert.ok(act('quest:' + 2 * i).some((e) => e.type === 'notice'))
    assert.equal(activeQuest(p), null)
    act('travel:' + (1 + i))
    assert.equal(villagerAt(p), -1)
    tick({ x: -1 }, 0.6)
    assert.equal(villagerAt(p), i)
    assert.equal(questLabel(p, i), npc.name + ' · Quests')
    assert.ok(act('quest:' + 2 * i).some((e) => e.type === 'quest'))
    assert.ok(act('quest:' + 2 * i).some((e) => e.type === 'notice'))
    assert.equal(p.quests[2 * i], 1)
    assert.ok(act('quest:' + (2 - 2 * i)).some((e) => e.type === 'notice'))
    assert.ok(act('quest:' + (2 * i + 1)).some((e) => e.type === 'quest'))
    assert.deepEqual(p.quests, i ? [0, 0, 1, 1] : [1, 1, 0, 0])
    assert.equal(w.players.me.gold, 25)
  }
  for (const action of ['quest:-1', 'quest:4', 'quest:01', 'quest:2:1', 'weapon:8', 'upgrade:armor:8']) {
    assert.equal(validAction(action), false)
  }
})

test('old saves gain four blank oaths and two new forge tracks per equipment slot', () => {
  const { w, p } = game()
  delete p.quests
  p.forged.weapon = [0, 1, 2, 3, 4, 5]
  const q = loadWorld(saveWorld(w)).players.me
  assert.deepEqual(q.quests, [0, 0, 0, 0])
  assert.deepEqual(q.forged.weapon, [0, 1, 2, 3, 4, 5, 0, 0])
  q.quests = [55, '2', -3, 5]
  assert.deepEqual(profileOf(q).quests, [0, 0, 0, 0])
})

test('seal and throne visits are distinct, personal and available after the campaign', () => {
  const { w, p, act, visit } = game()
  w.completed = true
  w.seals.fill(true)
  w.enemies = []
  visit(SITES[2])
  visit(villagers[0])
  act('quest:0')
  visit(villagers[1])
  act('quest:3')
  for (const point of [SITES[1], SITES[1], SITES[2], throne(0), throne(0)]) visit(point)
  assert.equal(progress(p, 0).count, 2)
  assert.equal(progress(p, 3).count, 1)
  assert.match(activeQuest(p)[1], /Thorn Abbey/)
  visit(throne(1))
  assert.equal(progress(p, 3).ready, true)
  assert.match(activeQuest(p)[1], /Tovan/)
  assert.equal(
    w.crowns.every((c) => !c),
    true,
  )
  visit(SITES[0])
  assert.equal(questLabel(p, 0), 'Ysra · Reward')
  assert.ok(act('quest:0').some((e) => e.type === 'notice'))
  visit(villagers[0])
  assert.ok(act('quest:0').some((e) => e.type === 'loot' && e.name === 'Moonbranch'))
  assert.equal(p.weapon, 6)
  assert.equal(p.power, 22 + WEAPONS[6].bonus)
  const gold = p.gold
  act('quest:0')
  assert.equal(p.gold, gold)
  act('upgrade:weapon:6')
  assert.equal(p.forged.weapon[6], 1)
  visit(villagers[1])
  assert.ok(act('quest:3').some((e) => e.type === 'loot' && e.name === 'Sunward'))
  assert.equal(p.armor, 7)
  assert.equal(p.defense, ARMORS[7].bonus)
  assert.equal(activeQuest(p), null)
  act('restart')
  const q = loadWorld(JSON.parse(JSON.stringify(saveWorld(w)))).players.me
  assert.deepEqual(q.quests, [-1, 0, 0, -1])
  assert.equal(q.power, p.power)
  assert.equal(q.forged.weapon[6], 1)
  assert.equal(q.armor, 7)
})

test('only different foes and different hunt bosses count, including kills by nearby allies', () => {
  const { w, p, act, visit } = game()
  const friend = join(w, 'friend', 'Wolf')
  const seed = w.enemies
  w.enemies = []
  visit(villagers[0])
  act('quest:1')
  visit(villagers[1])
  act('quest:2')
  visit({ x: 0, z: 0 })
  function defeat(kind, hunt) {
    const enemy = structuredClone(seed.find((e) => e.kind === kind) ?? seed[0])
    Object.assign(enemy, { kind, hunt, hp: 1, x: 1, z: 0, frozen: 5, home: { x: 1, z: 0 } })
    w.enemies = [enemy]
    friend.cd.fill(0)
    step(w, { friend: { cast: 0, auto: true } }, 0.1)
    assert.equal(w.enemies.length, 0)
  }
  for (const kind of ['archer', 'wraith', 'archer']) defeat(kind)
  assert.equal(progress(p, 1).count, 2)
  defeat('knight')
  assert.equal(progress(p, 1).ready, true)
  for (const i of [1, 1]) defeat('warden', i)
  assert.equal(progress(p, 2).count, 1)
  defeat('warden', 2)
  assert.equal(progress(p, 2).ready, true)
  assert.deepEqual(friend.quests, [0, 0, 0, 0])
  visit(villagers[0])
  act('quest:1')
  assert.equal(p.armor, 6)
  visit(villagers[1])
  act('quest:2')
  assert.equal(p.weapon, 7)
})

test('a traded piece pays salvage once and cannot be farmed by trading it away', () => {
  const { p, act, visit } = game({ quests: [8, 0, 0, 0], weapons: [0, 6] })
  visit(villagers[0])
  const before = p.gold
  const events = act('quest:0')
  assert.ok(events.some((e) => e.message?.includes('salvaged')))
  assert.equal(p.gold, before + 170)
  p.weapons = [0]
  act('quest:0')
  assert.equal(p.gold, before + 170)
  assert.deepEqual(p.weapons, [0])
})

test('Moonbranch and Dawnspike fire real projectiles tuned with their own spell', () => {
  const { w, p, tick, act } = game({
    level: 3,
    weapons: [0, 6, 7],
    weapon: 6,
    hues: [3, 0, 0, 0, 1],
    styles: [1, 0, 0, 0, 2],
  })
  w.enemies = []
  tick({ cast: 0, ax: 0, az: 10 })
  assert.equal(w.bolts.length, 3)
  assert.equal(w.bolts.filter((b) => b.power === p.power * 0.4).length, 2)
  assert.ok(w.bolts.every((b) => b.hue === 3 && b.style === 1 && b.owner === p.id))
  assert.equal(new Set(w.bolts.map((b) => b.vx)).size, 3)
  tick({}, 1)
  act('weapon:7')
  tick({ cast: 4, ax: 0, az: 10 })
  assert.equal(w.bolts.length, 8)
  assert.ok(w.bolts.every((b) => b.hue === 1 && b.style === 2 && b.power === p.power * 0.5))
  assert.equal(new Set(w.bolts.map((b) => Math.atan2(b.vx, b.vz))).size, 8)
  tick({}, 1)
  tick({ cast: 0 })
  assert.equal(w.bolts.length, 1)
})

test('Tideweave heals only on successful Blink and Sunward blocks an incoming projectile', () => {
  const { w, p, tick, act } = game({ armors: [0, 6, 7], armor: 6 })
  w.enemies = []
  p.hp = 60
  p.mp = 0
  assert.ok(!tick({ cast: 3 }).some((e) => e.type === 'potion'))
  p.mp = p.maxMp
  const heal = tick({ cast: 3 }).find((e) => e.type === 'potion')
  assert.equal(heal.value, 18)
  assert.equal(p.potions, 3)
  assert.ok(!tick({ cast: 3 }).some((e) => e.type === 'potion'))
  act('armor:7')
  p.safe = 0
  tick({ cast: 2 })
  assert.ok(p.safe > 1.45)
  const hit = () => {
    w.bolts.push({ hostile: true, kind: 'arrow', x: p.x, z: p.z, vx: 0, vz: 0, power: 75, life: 0.1 })
    return tick().find((e) => e.type === 'hit')
  }
  assert.equal(hit(), undefined)
  tick({}, 1)
  tick({}, 0.55)
  assert.ok(hit())
})

test('the party store restores partial journal marks and completed rewards across reconnects', () => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-oaths-'))
  try {
    const store = partyStore(dir)
    const room = store.create()
    const { id, token, hash } = enterParty(room, { name: 'Moth' }, false)
    const p = room.world.players[id]
    p.quests = [8, 2, 0, 0]
    p.x = villagers[0].x
    p.z = villagers[0].z
    step(room.world, { [id]: { action: 'quest:0' } })
    depart(room, id, hash)
    store.save(room)
    const restored = partyStore(dir).read(room.code)
    assert.equal(enterParty(restored, { token }, false).id, id)
    const q = restored.world.players[id]
    assert.equal(q.weapon, 6)
    assert.deepEqual(q.quests, [-1, 2, 0, 0])
    assert.deepEqual(progress(q, 1).marks, [true, false, false])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('new villagers and mixed relic outfits animate with valid skinning and distinct geometry', () => {
  const models = new Set()
  const faces = new Set()
  for (const kind of ['ysra', 'tovan', 'mage']) {
    const actor = createActor(kind)
    for (const [weapon, armor] of kind === 'mage'
      ? [
          [6, 0],
          [0, 1],
          [6, 6],
          [7, 7],
          [7, 6],
          [6, 7],
        ]
      : [[0, 0]]) {
      actor.animate(1, 1 / 60, { weapon, armor })
      actor.root.traverse((o) => {
        if (!o.isSkinnedMesh) return
        const { attributes } = o.geometry
        assert.ok(attributes.position.array.every(Number.isFinite))
        assert.ok(attributes.skinIndex.array.every((j) => j < o.skeleton.bones.length))
        if (o.name === 'mageHead') faces.add(o.geometry)
        else models.add(o.geometry)
      })
    }
    actor.dispose()
  }
  assert.equal(models.size, 8)
  assert.equal(faces.size, 1, 'a mage shares its face across every outfit')
})

test('a legendary reward cannot unequip an active spell effect or reduce a forged bonus', () => {
  const { act, p, visit } = game({
    quests: [8, 0, 4, 0],
    weapons: [0, 3],
    weapon: 3,
    forged: { weapon: [0, 0, 0, 5] },
  })
  visit(villagers[0])
  act('quest:0')
  assert.ok(p.weapons.includes(6))
  assert.equal(p.weapon, 3)
  act('weapon:6')
  visit(villagers[1])
  act('quest:2')
  assert.ok(p.weapons.includes(7))
  assert.equal(p.weapon, 6)
})
