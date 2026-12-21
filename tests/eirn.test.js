import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createWorld,
  join,
  step,
  saveWorld,
  loadWorld,
  profileOf,
  validAction,
  leave,
  resumeHero,
} from '../src/core/sim.js'
import { ports, EIRN, tideLevel, inShallows, TIDE_SECONDS } from '../src/expeditions/eirn/eirn-plan.js'
import { WAYPOINTS, interiorAt } from '../src/world/places.js'
import { pathTo } from '../src/world/paths.js'
import { height, walkable } from '../src/world/land.js'

const fen = WAYPOINTS.findIndex((p) => p.name === 'Fen of Bells')
const at = (p, i) => Object.assign(p, { x: ports[i].x, z: ports[i].z })
const act = (w, p, action) => step(w, { [p.id]: { action } })
function start(w, id = 'me', level = 20) {
  const p = join(w, id, id, { level })
  act(w, p, 'travel:' + fen)
  act(w, p, 'sail:0')
  assert.ok(Math.abs(p.x - EIRN) < 4)
  return p
}
function use(w, p, i) {
  at(p, i)
  return act(w, p, 'coast:' + i)
}
function rope(w, p) {
  for (const i of [1, 2, 3]) use(w, p, i)
  assert.equal(p.eirnQuest, 3)
}
test('A crossing uses the Fen waystone, keeps its distance rules and admits new mages', () => {
  const w = createWorld(),
    p = join(w, 'me', 'Jade')
  assert.equal(validAction('sail:0'), true)
  for (const a of ['sail:2', 'sail:01', 'coast:0', 'coast:12', 'coast:-1', 'coast:1:0'])
    assert.ok(!validAction(a))
  act(w, p, 'sail:0')
  assert.equal(p.x, 0)
  act(w, p, 'travel:' + fen)
  const before = p.x
  p.combat = 1
  act(w, p, 'sail:0')
  assert.equal(p.x, before)
  p.combat = 0
  act(w, p, 'sail:0')
  assert.equal(interiorAt(p.x), interiorAt(EIRN))
  act(w, p, 'coast:1')
  assert.equal(p.eirnQuest, 0)
  act(w, p, 'exit')
  assert.ok(p.x > 2400)
  act(w, p, 'sail:1')
  assert.equal(interiorAt(p.x), -1)
  assert.equal(p.x, before)
})
test('Ebb opens faster routes, the dry spine and every quest target remain reachable at flood', () => {
  assert.ok(tideLevel(0) < tideLevel(TIDE_SECONDS / 2))
  assert.ok(!inShallows(ports[4], 0))
  assert.ok(inShallows(ports[4], TIDE_SECONDS / 2))
  for (let z = 59; z >= -75; z--) {
    assert.ok(walkable(EIRN, z), 'spine ' + z)
    assert.ok(height(EIRN, z) > tideLevel(TIDE_SECONDS / 2), 'wet ' + z)
  }
  for (const v of ports) assert.ok(pathTo(ports[0], v, 2), v.name)
  const speeds = [0, TIDE_SECONDS / 2].map((time) => {
    const w = createWorld(),
      p = start(w)
    at(p, 4)
    w.time = time
    step(w, { me: { x: 1 } }, 0.1)
    return p.x - ports[4].x
  })
  assert.ok(speeds[1] < speeds[0] * 0.85)
})
test('Shared winches survive reload, story progress stays personal and rewards cannot be collected twice', () => {
  let w = createWorld(),
    p = start(w)
  use(w, p, 8)
  assert.equal(w.eirn.fighting, false)
  use(w, p, 7)
  assert.equal(p.eirnQuest, 0)
  rope(w, p)
  const gold = p.gold
  use(w, p, 3)
  assert.equal(p.gold, gold)
  use(w, p, 4)
  assert.equal(w.eirn.mask, 1)
  w = loadWorld(saveWorld(w))
  p = w.players.me
  assert.equal(w.eirn.mask, 1)
  assert.equal(profileOf(p).eirnQuest, 3)
  const q = start(w, 'B', 18)
  rope(w, q)
  use(w, q, 5)
  use(w, q, 6)
  assert.equal(w.eirn.mask, 7)
  use(w, p, 7)
  assert.equal(p.eirnQuest, 4)
  assert.equal(q.eirnQuest, 3)
  use(w, p, 8)
  const run = w.eirn.run
  use(w, q, 7)
  use(w, q, 8)
  assert.equal(w.eirn.run, run)
  const boss = w.enemies.find((e) => e.vessa)
  assert.equal(w.enemies.filter((e) => e.vessa).length, 1)
  assert.equal(boss.unveiled, 0)
  use(w, p, 9 + ((w.eirn.bell + 1) % 3))
  assert.equal(boss.unveiled, 0)
  use(w, q, 9 + w.eirn.bell)
  assert.ok(boss.unveiled > 13)
  const old = structuredClone(q)
  leave(w, q.id)
  const ally = resumeHero(w, q.id, old)
  assert.equal(ally.bridalRun, run)
  const bystander = start(w, 'C')
  at(bystander, 9)
  boss.hp = 1
  Object.assign(p, { x: boss.x + 1, z: boss.z })
  step(w, { me: { cast: 2 } })
  assert.equal(w.eirn.fighting, false)
  assert.equal(w.won, false)
  assert.equal(p.eirnQuest, 5)
  assert.equal(ally.eirnQuest, 5)
  assert.equal(bystander.eirnQuest, 0)
  assert.equal(bystander.kills, 0)
  use(w, p, 1)
  assert.equal(p.eirnQuest, 6)
  const purse = p.gold
  use(w, p, 1)
  assert.equal(p.gold, purse)
  assert.equal(ally.eirnQuest, 5)
})
test('A level 20 solo mage can earn the ring by breaking the veil and casting at full-health Vessa', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Este', { level: 20, talents: [8, 5, 6], version: 2, armors: [4], weapons: [5] })
  act(w, p, 'travel:' + fen)
  act(w, p, 'sail:0')
  rope(w, p)
  for (let i = 4; i <= 8; i++) use(w, p, i)
  const e = w.enemies.find((a) => a.vessa)
  const full = e.hp
  assert.equal(e.hp, e.maxHp)
  const old = { ...p }
  Object.assign(p, { x: e.x - 2, z: e.z })
  step(w, { me: { cast: 2 } })
  assert.equal(e.hp, full)
  Object.assign(p, { x: old.x, z: old.z })
  let casts = 0
  for (let t = 0; t < 1200 && w.eirn.fighting && p.hp > 0; t++) {
    const bell = ports[w.eirn.bell + 9]
    const goal = w.eirn.exposed > 0 ? e : bell
    const gap = Math.hypot(p.x - goal.x, p.z - goal.z)
    const { x, z } = gap > (goal === e ? 6 : 2) ? { x: goal.x - p.x, z: goal.z - p.z } : { x: 0, z: 0 }
    const action =
      p.hp < 0.6 * p.maxHp && p.potionCd === 0
        ? 'potion'
        : goal === bell && gap <= 2
        ? 'coast:' + bell.i
        : undefined
    const cast =
      goal === e && gap <= 13 ? [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i]) : undefined
    const log = step(w, { me: { x, z, cast, action, auto: true } }, 0.05)
    casts += log.filter((a) => a.type === 'cast' && a.id === p.id).length
  }
  assert.ok(casts > 3)
  assert.equal(p.eirnQuest, 5, 'hp ' + p.hp + ' boss ' + e.hp)
  assert.ok(p.hp > 0)
  assert.equal(w.won, false)
  assert.ok(w.eirn.until > w.time)
})
test('An aisle flood hits once on the warned lane, even across a save, then the correct bell rotates', () => {
  const w = createWorld(),
    p = start(w),
    q = start(w, 'B')
  rope(w, p)
  for (let i = 4; i <= 8; i++) use(w, p, i)
  use(w, q, 9 + w.eirn.bell)
  const lane = w.eirn.lane
  at(p, 8)
  const boss = w.enemies.find((e) => e.vessa)
  boss.frozen = 30
  p.safe = q.safe = 0
  for (let j = 0; j < 5; j++) step(w, {}, 1)
  assert.equal(w.eirn.lane, lane)
  assert.ok(w.eirn.surge <= 2.5 && w.eirn.surge > 0)
  const snapshot = saveWorld(w)
  delete snapshot.world.players.B
  const resumed = loadWorld(snapshot)
  assert.ok(resumed.eirn.exposed > 0)
  for (const world of [w, resumed]) {
    const log = []
    for (let j = 0; j < 10; j++) log.push(...step(world, {}, 1))
    assert.equal(log.filter((v) => v.type === 'hit' && v.id === 'me').length, 1)
    assert.equal(log.filter((v) => v.type === 'hit' && v.id === 'B').length, 0)
    assert.equal(world.eirn.bell, 1)
    assert.equal(world.eirn.exposed, 0)
  }
})
test('Old worlds adopt the coast while malformed encounters cannot strand a restored player', () => {
  const w = createWorld()
  join(w, 'me', 'Ray')
  const legacy = saveWorld(w)
  delete legacy.world.eirn
  delete legacy.world.players.me.eirnQuest
  const clean = loadWorld(legacy)
  assert.equal(clean.players.me.eirnQuest, 0)
  assert.equal(clean.eirn.mask, 0)
  for (const field of [
    { mask: 8 },
    { fighting: true },
    { bell: 0.2 },
    { exposed: Infinity },
    { surge: -8 },
  ]) {
    const snapshot = saveWorld(w)
    Object.assign(snapshot.world.eirn, field)
    assert.equal(loadWorld(snapshot), null)
  }
})
