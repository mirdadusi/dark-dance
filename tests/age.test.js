import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createWorld,
  join,
  saveWorld,
  loadWorld,
  step,
  advanceTime,
  profileOf,
  validAction,
} from '../src/core/sim.js'
import { climate } from '../src/world/climate.js'
import { rites } from '../src/core/disciplines.js'
import { readFrame, streamFrame } from '../src/net/stream.js'
import { threatened, caravan, cartNear, troves, hiddenDoors } from '../src/world/vigil.js'
import { passerby, streetPosition } from '../src/world/streets.js'
import { walkable } from '../src/world/land.js'

const play = (w, action) => step(w, { me: { action } }, 0.05)
const setup = (level = 20, other = {}) => {
  const w = createWorld()
  const p = join(w, 'me', 'Kara', { level, gold: 1000, ...other })
  return [w, p]
}
test('weather follows the same clock, including snow above Frostvein and a moon each evening', () => {
  for (const [time, kind] of [
    [0, 'fog'],
    [41, 'clear'],
    [95, 'rain'],
    [148, 'storm'],
    [472, 'blood'],
    [580, 'fog'],
  ]) {
    assert.equal(climate({ time }).kind, kind)
    assert.deepEqual(climate({ time }), climate({ time }, { x: 0, z: 0 }))
  }
  assert.equal(climate({ time: 40 }, { x: -59, z: -138 }).kind, 'snow')
})
test('world clock schedules the wagon, roadside attack, defense and changing towns, without duplicate waves', () => {
  const [w, p] = setup()
  const first = caravan(w)
  assert.ok(first.visible && first.open)
  assert.ok(!cartNear(w, p))
  play(w, 'supply:1')
  assert.equal(p.gold, 1000)
  Object.assign(p, { x: first.x, z: first.z })
  play(w, 'supply:1')
  assert.equal(p.gold, 982)
  advanceTime(w, 165)
  assert.equal(w.vigil.type, 'road')
  assert.equal(caravan(w).open, false)
  for (let i = 0; i < 5; i++) advanceTime(w, 0.1)
  assert.equal(w.enemies.filter((e) => e.raid).length, 4)
  const saved = loadWorld(saveWorld(w))
  assert.equal(saved.vigil.type, 'road')
  advanceTime(w, 280)
  assert.equal(w.vigil.type, 'moon')
  assert.equal(threatened(w).town, 0)
  assert.equal(w.enemies.filter((e) => e.raid).length, 6)
  advanceTime(w, 720)
  assert.equal(threatened(w).town, 1)
  assert.equal(w.enemies.filter((e) => e.raid).length, 6)
  advanceTime(w, 85)
  assert.equal(w.enemies.filter((e) => e.raid).length, 0)
})
for (const [time, x, z, kind] of [
  [172, 40, 24, 'road'],
  [455, -14, 9, 'moon'],
  [1170, 60, 24, 'moon'],
])
  test('Defend ' + kind + ' at ' + time + ' with real spells and a second allied mage', () => {
    const [w, p] = setup(17, { school: 'storm' })
    const ally = join(w, 'ally', 'Rima', { level: 17 })
    const away = join(w, 'away', 'Arno')
    Object.assign(p, { x, z })
    Object.assign(ally, { x: x + 2, z })
    advanceTime(w, time)
    assert.equal(w.vigil.type, kind)
    // Keep nearby neutral patrols from contributing unrelated party loot.
    w.enemies = w.enemies.filter((e) => e.raid)
    for (let i = 0; i < 500 && w.vigil.outcome === 'active'; i++)
      step(w, {
        me: { cast: i % 85 === 0 ? 2 : 0, action: !i ? 'ultimate' : '', auto: true },
        ally: { cast: i % 100 === 0 ? 4 : 0, auto: true },
      }, 0.05)
    assert.equal(w.vigil.outcome, 'won')
    const index = kind === 'moon' ? 2 : 1
    assert.ok(p.scrolls[index] && ally.scrolls[index])
    assert.equal(away.gold, 25)
    const back = loadWorld(saveWorld(w), { party: true })
    assert.equal(back, null, 'party files must not embed active heroes')
    advanceTime(w, 2)
    assert.equal(w.vigil.outcome, 'won')
    assert.ok(!w.enemies.some((e) => e.raid))
  })
test('Hidden discoveries, the inn and the Silk House follow the clock and private mage record', () => {
  const [w, p] = setup()
  for (const [i, trove] of troves.entries()) {
    const gold = p.gold
    play(w, 'cache:' + i)
    assert.equal(p.gold, gold)
    Object.assign(p, { x: trove.x, z: trove.z })
    assert.ok(walkable(p.x, p.z))
    play(w, 'cache:' + i)
    play(w, 'cache:' + i)
    assert.equal(p.gold, gold + 85)
  }
  assert.equal(loadWorld(saveWorld(w)).players.me.caches, 7)
  play(w, 'hidden:0')
  assert.equal(p.x, troves.at(-1).x)
  for (const d of hiddenDoors) {
    Object.assign(p, { x: d.x, z: d.z })
    play(w, 'hidden:0')
    assert.equal(p.x, d.to.cx)
  }
  for (let i = 0; i < 7; i++) {
    const p = streetPosition(i, 377)
    assert.ok(p.x > 500 && walkable(p.x, p.z))
    assert.equal(passerby(p, 377), i)
    assert.equal(passerby(p, 533), -1)
  }
})
test('schools enforce level, proximity and gold and retain separate permanent branches', () => {
  const [low, kid] = setup(9, { school: 'blood' })
  play(low, 'school:4')
  assert.equal(kid.school, '')
  const [w, p] = setup()
  const power = p.power
  play(w, 'school:0')
  play(w, 'branch:0:1')
  play(w, 'branch:0:2')
  assert.equal(p.power, power + 8)
  p.z = 18
  play(w, 'school:4')
  assert.equal(p.school, 'fire')
  p.z = 0
  play(w, 'school:4')
  assert.equal(p.power, power)
  assert.equal(p.gold, 500)
  play(w, 'school:0')
  assert.equal(p.power, power + 8)
  assert.equal(p.gold, 0)
  play(w, 'school:1')
  assert.equal(p.school, 'fire')
  assert.equal(validAction('school:6'), false)
  assert.equal(validAction('branch:1:0'), false)
  assert.equal(join(createWorld(), 'x', 'Test', profileOf(p)).power, p.power)
})
for (const r of rites)
  test(r.title + ' learns gifts, casts, saves cooldown and cannot immediately repeat', () => {
    const [w, p] = setup()
    play(w, 'school:' + r.index)
    play(w, 'branch:0:2')
    play(w, 'branch:1:1')
    p.hp = p.maxHp * 0.55
    const hp = p.hp
    const foes = w.enemies.slice(0, 3)
    for (const [i, e] of foes.entries()) Object.assign(e, { x: 1 + i, z: 3, hp: 1e5, maxHp: 1e5 })
    p.cd.fill(4)
    const events = play(w, 'ultimate')
    assert.ok(events.some((e) => e.type === 'signature' && e.school === r.key))
    assert.ok(p.signatureCd > 21)
    assert.ok(foes.some((e) => e.hp < 1e5))
    if (r.key === 'ice') assert.ok(foes[0].frozen > 5)
    if (r.key === 'blood') assert.ok(p.hp > hp + 10)
    if (r.key === 'time') assert.deepEqual(p.cd, [0, 0, 0, 0, 0])
    if (r.key === 'storm') assert.ok(events.filter((e) => e.type === 'chain').length >= 3)
    if (r.key === 'death') assert.equal(p.echo.remaining, 8)
    if (r.key === 'fire') assert.equal(p.echo.remaining, 4)
    const saved = loadWorld(saveWorld(w))
    const restored = saved.players.me
    assert.deepEqual(restored.echo, p.echo)
    assert.deepEqual(restored.branches, p.branches)
    assert.equal(restored.signatureCd, p.signatureCd)
    assert.equal(restored.school, r.key)
    assert.ok(!play(saved, 'ultimate').some((e) => e.type === 'signature'))
  })
test('shared realm stream removes departed players and slain enemies and preserves row order', () => {
  const before = {
    players: { p: { id: 'p' }, q: { id: 'q' } },
    enemies: [{ id: 'm' }, { id: 'n' }],
    time: 1,
    bolts: [],
  }
  const after = {
    players: { q: { id: 'q', school: 'ice' } },
    enemies: [{ id: 'new' }, { id: 'm' }],
    time: 2,
    bolts: [{ id: 'shot' }],
  }
  const patch = JSON.parse(streamFrame(after, streamFrame(before).next).patch)
  assert.deepEqual(
    patch.changed.map((v) => v.id),
    ['q', 'new'],
  )
  assert.deepEqual(readFrame(before, patch), after)
})
