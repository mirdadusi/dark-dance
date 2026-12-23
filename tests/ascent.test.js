import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, loadWorld, profileOf, saveWorld, step, validAction } from '../src/core/sim.js'
import { combatXP, milestones, MAX_LEVEL, xpFor, xpUntil, questXP } from '../src/core/ascent.js'
import { rifts, inRift } from '../src/expeditions/rifts/rifts.js'

test('99 increasingly expensive steps follow the High Five anchors and extend to 100', () => {
  assert.equal(MAX_LEVEL, 100)
  let last = 0,
    total = 0
  for (let level = 1; level < MAX_LEVEL; ++level) {
    const cost = xpFor(level)
    assert.ok(Number.isSafeInteger(cost) && cost > last)
    if (level >= 85) assert.equal(cost, Math.round(1.2 * last))
    total += cost
    last = cost
  }
  assert.equal(total, 267762245970)
  for (const [level, xp] of [[2,68], [10,48229], [25,2118876], [50,40154162], [75,804225364], [85,13180481103]])
    assert.equal(xpUntil({ level: 1, xp: 0 }, level), xp)
  const w = createWorld()
  join(w, 'me', 'Mara', { level: 25, talents: [8, 8, 8] })
  const save = saveWorld(w)
  save.world.players.me.mastery = [2, 1, 2, 1, 2, 2]
  const p = loadWorld(save).players.me
  assert.equal(p.level, 25)
  assert.equal(p.points, 0)
  assert.equal(p.xp, 0)
  assert.deepEqual(p.mastery.slice(0, 6), [2, 1, 2, 1, 2, 2])
  assert.equal(p.mastery.length, milestones.length)
  assert.ok(p.mastery.slice(6).every((m) => !m))
  const prior = join(w, 'me', 'Mara', { level: 24, xp: xpFor(24) - 1 })
  assert.equal(loadWorld(saveWorld(w)).players.me.xp, prior.xp)
})

test('fourfold combat XP is independent of fixed quest and rift rewards', () => {
  const p = { level: 25 }
  assert.equal(combatXP(p, { level: 25, kind: 'wraith' }), 15220)
  assert.equal(combatXP(p, { level: 25, kind: 'warden' }), 36822)
  assert.equal(
    combatXP(p, { level: 1, kind: 'warden' }),
    combatXP({ level: 1 }, { level: 1, kind: 'warden' }),
  )
  assert.ok(combatXP(p, { level: 1, kind: 'wraith' }) < combatXP({ level: 1 }, { level: 1, kind: 'wraith' }))
})

test('the last combat payout stops at level 100 and unlocks one permanent final choice', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Kest', { level: 99, xp: xpFor(99) - 2, mastery: Array(14).fill(1) })
  assert.equal(p.mastery.at(-1), 0)
  for (const id of ['mastery:13:0', 'mastery:14:1', 'mastery:01:2', 'mastery:-1:1'])
    assert.ok(!validAction(id))
  assert.ok(validAction('mastery:13:1'))
  step(w, { me: { action: 'mastery:13:1' } })
  assert.equal(p.mastery.at(-1), 0)
  const log = []
  for (let i = 0; i < 30; i++) log.push(...step(w, { me: { auto: true, cast: 0 } }, 0.1))
  assert.ok(p.kills > 1)
  assert.deepEqual(
    log.filter((e) => e.type === 'level').map((e) => e.value),
    [100],
  )
  assert.deepEqual(
    log.filter((e) => e.type === 'xp').map((e) => e.value),
    [2],
  )
  assert.equal(p.level, 100)
  assert.equal(p.points, 99)
  assert.equal(p.xp, 0)
  const old = p.power
  for (const action of ['mastery:13:2', 'mastery:13:1']) step(w, { me: { action } })
  assert.equal(p.mastery.at(-1), 2)
  assert.ok(p.power > old)
  const q = join(createWorld(), 'me', 'Kest', { ...profileOf(p), xp: 10000 })
  assert.equal(q.power, p.power)
  assert.equal(q.xp, 0)
  assert.deepEqual(profileOf(loadWorld(saveWorld(w)).players.me), profileOf(p))
})

test('post-25 talent ceilings leave room to specialize and all 99 points can be spent', () => {
  for (let level = 25; level <= 100; ++level) {
    const p = join(createWorld(), 'me', 'Mara', { level, talents: [1000, 1000, 1000] })
    assert.equal(p.talents[0], 8 + Math.ceil((level - 25) / 2))
    assert.equal(
      p.talents.reduce((a, b) => a + b),
      level - 1,
    )
    assert.equal(p.points, 0)
  }
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level: 26, talents: [8, 8, 8] })
  step(w, { me: { action: 'talent:2' } })
  assert.equal(p.talents[2], 9)
  assert.equal(p.points, 0)
})

const ascend = 'rift:2:ascend'
function setup(level, marks = 4) {
  const w = createWorld()
  const p = join(w, 'me', 'Sae', { level, riftMarks: marks, talents: [46, 28, 25] })
  const { x, z } = rifts[2]
  Object.assign(p, { x, z })
  return [w, p]
}
test('only proven mages can raise the Crown, and a standard replay remains available', () => {
  for (const bad of ['rift:1:ascend', 'rift:2:ascend:99', 'rift:2:100']) assert.ok(!validAction(bad))
  for (const [level, marks] of [
    [24, 4],
    [25, 0],
  ]) {
    const [w] = setup(level, marks)
    step(w, { me: { action: ascend } })
    assert.equal(w.rifts[2], null)
  }
  const [w] = setup(99)
  step(w, { me: { action: 'rift:2' } })
  step(w, {}, 1)
  step(w, {}, 1)
  assert.equal(w.enemies.find((e) => e.rift === 2).level, 14)
})

for (const level of [25, 55, 99])
  test('level ' + level + ' · Ascended Crown plays through with real spells and a saved checkpoint', () => {
    const [w] = setup(level)
    step(w, { me: { action: ascend } })
    assert.equal(w.rifts[2].ascended, level)
    step(w, {}, 1)
    step(w, {}, 1)
    assert.equal(w.enemies.find((e) => e.rift === 2).level, level)
    const save = saveWorld(w)
    const game = loadWorld(save)
    save.world.rifts[2].ascended = 101
    assert.equal(loadWorld(save), null)
    const p = game.players.me
    const visitor = join(game, 'visitor', 'Dara', { level: 14, school: 'ice' })
    Object.assign(visitor, { x: p.x, z: p.z })
    assert.ok(!inRift(visitor, 2, game.rifts[2]))
    const log = []
    for (let i = 0; i < 600 && game.rifts[2] && game.rifts[2].phase !== 'cooldown'; i++) {
      const cast = [4, 1, 2, 0].find((c) => p.cd[c] <= 0.01 && p.mp >= [0, 19, 26, 0, 42][c])
      const action = p.hp < p.maxHp * 0.47 ? 'potion' : ''
      log.push(...step(game, { me: { cast, auto: true, action }, visitor: { action: 'ultimate' } }, 0.1))
    }
    assert.equal(game.rifts[2]?.phase, 'cooldown')
    assert.equal(visitor.hp, visitor.maxHp)
    assert.equal(visitor.xp, 0)
    assert.equal(visitor.riftRun, 0)
    assert.equal(visitor.signatureCd, 0)
    const pay = log.filter((e) => e.type === 'riftReward')
    assert.equal(pay.length, 1)
    assert.equal(pay[0].xp, ({ 25: 110465, 55: 670798, 99: 777286620 })[level])
    assert.equal(p.xp, pay[0].xp)
  })

test('legacy saved bars migrate once, retaining the level even for malformed XP', () => {
  for (let level = 1; level < 100; level++) {
    const cost = 54 + 24 * (level - 1) + 3 * Math.max(0, level - 3) ** 2 + Math.floor(Math.max(0, level - 25) ** 3 / 24)
    const p = join(createWorld(), 'me', 'Mara', { version: 2, level, xp: cost - 1 })
    assert.equal(p.xp, Math.floor((cost - 1) * xpFor(level) / cost))
    assert.equal(p.level, level)
    const current = JSON.parse(JSON.stringify(profileOf(p)))
    assert.equal(join(createWorld(), 'me', 'Mara', current).xp, p.xp)
  }
  const p = join(createWorld(), 'me', 'Mara', { version: 2, level: 99, xp: Number.MAX_SAFE_INTEGER })
  assert.ok(p.xp > 2 ** 32 && p.xp < xpFor(99))
  assert.equal(questXP(p, 100, 3), 789)
  assert.equal(questXP({ level: 2, xp: 14 }, 700, 25), xpFor(2))
  assert.equal(questXP({ level: 100, xp: 0 }, 700, 25), 0)
})
