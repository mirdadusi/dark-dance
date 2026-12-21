import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld, spellFor } from '../src/core/sim.js'
import { weaves, WEAVE_WINDOW } from '../src/core/attunement.js'
import { riftSites } from '../src/expeditions/rifts/rift-sites.js'
import { WAYPOINTS } from '../src/world/places.js'
import { walkable } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'

function run(mark, level = 14) {
  const w = createWorld()
  w.enemies = []
  const p = join(w, 'me', 'Wren', { level, riftMarks: 7, attunement: mark })
  const cast = (i) => step(w, { me: { cast: i, ax: p.x, az: p.z - 8 } }, 0.01)
  return { w, p, cast }
}
const effect = (events) => events.find((e) => e.type === 'weave')?.stage

test('Cinderwake adds symmetric firebolts to a paid cast and preserves the chosen rune and style', () => {
  const { w, p, cast } = run(0)
  p.hues[1] = 3
  p.styles[1] = 2
  p.runes[1] = 1
  assert.equal(effect(cast(3)), 'ready')
  assert.equal(effect(cast(1)), 'release')
  assert.equal(p.weaveUntil, 0)
  const shots = w.bolts.filter((b) => b.kind === 'fire')
  assert.equal(shots.length, 3)
  const [core, left, right] = shots
  assert.ok(left.vx * right.vx < 0)
  assert.ok(Math.abs(left.power - core.power * 0.4) < 1e-6)
  assert.equal(left.life, core.life, 'the side flames should burst at the chosen range')
  assert.equal(left.hue, 3)
  assert.equal(right.style, 2)
  assert.equal(p.cd[1], spellFor(p, 1).cd)
})
test('Briar Volley adds four distinct trajectories to exactly one bolt after a nova', () => {
  const { w, p, cast } = run(1)
  assert.equal(effect(cast(2)), 'ready')
  assert.equal(effect(cast(0)), 'release')
  assert.equal(new Set(w.bolts.map((b) => b.vx)).size, 5)
  assert.equal(w.bolts[1].power, p.power * 0.65)
  const ids = new Set(w.bolts.map((b) => b.id))
  step(w, {}, 0.4)
  assert.equal(effect(cast(0)), undefined)
  assert.equal(w.bolts.filter((b) => !ids.has(b.id)).length, 1)
})
test('White Silence freezes on arrival, returns mana, and cannot activate twice per Tempest', () => {
  const { w, p, cast } = run(2)
  assert.equal(effect(cast(4)), 'ready')
  const before = p.mp
  const [enemy] = createWorld().enemies
  Object.assign(enemy, { x: 0, z: -8, home: { x: 0, z: -8 }, level: 15, hp: 500, maxHp: 500 })
  w.enemies = [enemy]
  const events = cast(3)
  assert.equal(effect(events), 'release')
  const nova = events.find((e) => e.type === 'nova')
  assert.equal(nova.z, p.z)
  assert.ok(enemy.frozen > 1 && enemy.hp < 500)
  assert.ok(p.mp >= before - 14 + 18 && p.mp <= p.maxMp)
  assert.equal(p.weaveUntil, 0)
})
test('only successful ordered casts trigger a mark and rejoining cannot store the window', () => {
  for (const [i, { primer, finisher }] of weaves.entries()) {
    const { w, p, cast } = run(i)
    p.mp = 0
    assert.equal(effect(cast(primer)), undefined)
    p.mp = p.maxMp
    assert.equal(effect(cast(primer)), 'ready')
    const until = p.weaveUntil
    assert.equal(effect(cast(primer)), undefined)
    assert.equal(p.weaveUntil, until)
    const restored = loadWorld(saveWorld(w))
    assert.equal(restored.players.me.attunement, i)
    assert.ok(!restored.players.me.weaveUntil)
    for (let n = 0; n < WEAVE_WINDOW + 1; n++) step(w, {}, 1)
    assert.equal(effect(cast(finisher)), undefined)
  }
})
test('each gate has a walkable approach from the advertised waystone and a clear fighting floor', () => {
  for (const site of riftSites) {
    assert.ok(pathTo(WAYPOINTS[site.waypoint], site, 2.95)?.length)
    for (let x = -4; x <= 4; x++)
      for (let z = -4; z <= 4; z++) {
        if (x * x + z * z <= 16) assert.ok(walkable(site.x + x, site.z + z))
      }
  }
})
