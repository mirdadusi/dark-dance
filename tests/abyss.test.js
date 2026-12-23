import test from 'node:test'
import assert from 'node:assert/strict'
import { floors, floorAt, abyssHeight } from '../src/expeditions/abyss/abyss-plan.js'
import { floorPrompt, floorTask, floorBoss, checkpoint, phaseHit } from '../src/expeditions/abyss/abyss.js'
import { paving } from '../src/expeditions/abyss/abyss-art.js'
import { directBoss } from '../src/expeditions/abyss/abyss-film.js'
import { interaction, objective, atlas } from '../src/client/expansion.js'
import {
  createWorld,
  join,
  step,
  saveWorld,
  loadWorld,
  profileOf,
  validAction,
  advanceTime,
} from '../src/core/sim.js'
import { pathTo } from '../src/world/paths.js'
import { walkable, height } from '../src/world/land.js'
import { atExit, interiorAt } from '../src/world/places.js'

const act = (w, action, id = 'me') => step(w, { [id]: { action } })
function setup(i, depths = 0) {
  const w = createWorld()
  const p = join(w, 'me', 'Elanor', { version: 2, level: 18, armors: [5], weapons: [6], depths })
  act(w, i < 3 ? 'travel:5' : 'travel:6')
  act(w, 'abyss:' + i)
  return { w, p }
}
function move(p, a) {
  p.x = a.x
  p.z = a.z
}
function cast(w, condition) {
  for (let j = 0; j < 800 && condition(); j++) {
    const p = w.players.me
    const spell = [4, 1, 2, 0].find((c) => p.cd[c] <= 0.01 && p.mp >= [0, 19, 26, 0, 42][c])
    step(w, { me: { cast: spell, auto: true, action: p.hp < 0.48 * p.maxHp ? 'potion' : '' } }, 0.1)
  }
  assert.ok(!condition(), 'fight resolved')
}
test('Both deep campaigns preserve the location contract across all 30 map routes and their descending bridges', () => {
  for (const f of floors) {
    const spans = paving(f)
    assert.ok(spans.length > 64)
    const { w, p } = setup(f.i, 63)
    assert.equal(floorAt(p.x), f)
    assert.ok(atExit(w, p, interiorAt(p.x)))
    assert.ok(height(f.cx, 20) - height(f.cx, -124) > 8.5)
    for (let j = 0; j < 5; j++) {
      const point = f.points[j]
      assert.ok(walkable(point.x, point.z))
      assert.ok(pathTo(p, point, 1.55)?.length, f.name + ' ' + point.name)
      assert.equal(height(point.x, point.z), abyssHeight(point.z))
      assert.ok(
        spans.some(
          ([x, z, width, depth]) =>
            Math.abs(point.x - f.cx - x) <= width / 2 && Math.abs(point.z - z) <= depth / 2,
        ),
      )
      move(p, point)
    }
    assert.ok(!walkable(f.cx + 36.2, -138))
    assert.ok(!walkable(f.cx + f.columns[0][0], f.columns[0][1]))
    assert.match(atlas(p, w), /guide:abyss0/)
    assert.match(objective(w, p)[1], /Defeat guards/)
  }
})
test('Lower floors and guarded seals enforce gate, floor and checkpoint restrictions', () => {
  for (const bad of ['abyss:6', 'abyss:00', 'abyss:3:0', 'bind:-1', 'bind:3'])
    assert.equal(validAction(bad), false)
  const { w, p } = setup(2)
  assert.equal(floorAt(p.x), null)
  act(w, 'abyss:3')
  assert.equal(floorAt(p.x), null)
  act(w, 'abyss:0')
  const f = floors[0]
  assert.equal(floorAt(p.x), f)
  act(w, 'bind:1')
  move(p, f.points[0])
  act(w, 'bind:0')
  assert.equal(w.abyss[0].mask, 0)
  move(p, f.points[2])
  act(w, 'bind:2')
  assert.equal(floorBoss(w, f), undefined)
  move(p, f.points[3])
  act(w, 'abyss:1')
  act(w, 'exit')
  assert.equal(floorAt(p.x), f)
  assert.equal(interaction(p, w)[0], 'map')
  assert.equal(checkpoint(p, floors[1]), false)
})
for (const start of [0, 3])
  test(
    floors[start].group + ' · seal guards, three lords, phased attacks, rewards, stairs and restored hero',
    () => {
      const { w, p } = setup(start)
      for (const f of floors.slice(start, start + 3)) {
        assert.equal(floorAt(p.x), f)
        for (const j of [0, 1]) {
          move(p, f.points[j])
          cast(w, () => w.enemies.some((e) => e.abyss === f.i && e.guard === j))
          assert.equal(floorPrompt(w, p)?.[0], 'bind:' + j)
          act(w, 'bind:' + j)
          assert.equal(p.mp, p.maxMp)
        }
        move(p, f.points[2])
        assert.equal(floorTask(w, p).slot, 2)
        act(w, 'bind:2')
        act(w, 'bind:2')
        const boss = floorBoss(w, f)
        assert.ok(boss)
        assert.equal(w.enemies.filter((e) => e.abyss === f.i && e.kind === 'warden').length, 1)
        // Seal guards may have wounded the mage. Natural regeneration can
        // continue during the intro, but the boss cannot deal or take damage.
        for (let j = 0; j < 3; j++) {
          const hp = p.hp
          step(w, { me: { cast: 0, auto: true } }, 1)
          assert.ok(p.hp >= hp)
        }
        assert.equal(boss.hp, boss.maxHp)
        const reloaded = loadWorld(saveWorld(w))
        assert.equal(floorBoss(reloaded, f).intro, boss.intro)
        assert.equal(floorAt(reloaded.players.me.x), f)
        cast(w, () => !w.abyss[f.i].done)
        assert.equal(boss.act, 2)
        assert.equal(w.won, false)
        assert.equal(floorTask(w, p).slot, 3)
        assert.ok(p.depths & (1 << f.i))
        const restored = loadWorld(saveWorld(w)).players.me
        assert.equal(restored.depths, p.depths)
        assert.equal(restored.power, p.power)
        assert.equal(restored.maxMp, p.maxMp)
        move(p, f.points[3])
        act(w, floorPrompt(w, p)[0])
      }
      assert.equal(floorAt(p.x), null)
      assert.equal(profileOf(p).depths, start ? 56 : 7)
      assert.ok(start ? p.weapons.includes(7) : p.armors.includes(6))
    },
  )
test('The cinematic returns to the player before the telegraph, and large hits stop at the act thresholds', () => {
  const pose = { fx: 0, fy: 2, fz: 1, eyeX: 0, eyeY: 4, eyeZ: 1 }
  const original = { ...pose },
    boss = { x: 22, z: -136, hp: 2020, maxHp: 2020, intro: 4, act: 0 }
  directBoss(pose, boss, -8, 1.6)
  assert.deepEqual(pose, original)
  boss.intro = 2
  directBoss(pose, boss, -8, 1.6)
  assert.equal(pose.fx, 22)
  boss.intro = 0.15
  const last = { ...original }
  directBoss(last, boss, -8, 1.6)
  assert.deepEqual(last, original)
  const events = []
  boss.hp -= phaseHit(boss, 1e6, events)
  assert.ok(boss.hp > 0)
  assert.equal(boss.act, 1)
  boss.hp -= phaseHit(boss, 1e6, events)
  assert.ok(boss.hp > 0)
  assert.equal(boss.act, 2)
  assert.equal(events.length, 2)
})
test('Legacy profiles migrate and a cleared floor renews only after everyone has left', () => {
  const { w, p } = setup(0)
  const snapshot = saveWorld(w)
  delete snapshot.world.abyss
  assert.equal(loadWorld(snapshot), null)
  const old = createWorld()
  join(old, 'me', 'New')
  const legacy = saveWorld(old)
  delete legacy.world.abyss
  delete legacy.world.players.me.depths
  assert.equal(loadWorld(legacy).players.me.depths, 0)
  assert.equal(join(old, 'forged', 'Invalid', { depths: 64 }).depths, 0)
  const before = w.enemies.filter((e) => e.abyss === 0).length
  const state = w.abyss[0]
  state.mask = 3
  state.done = true
  state.until = w.time + 120
  const peer = join(w, 'guest', 'Other')
  move(peer, p)
  act(w, 'exit')
  advanceTime(w, 125)
  act(w, 'abyss:0')
  assert.equal(w.abyss[0].done, true)
  act(w, 'exit')
  act(w, 'exit', 'guest')
  act(w, 'abyss:0')
  assert.equal(w.abyss[0].mask, 0)
  assert.equal(w.enemies.filter((e) => e.abyss === 0).length, before)
})
test('A co-op victory grants nearby survivors their own shortcut and never stacks the bonus', () => {
  const { w, p } = setup(0, 1)
  const f = floors[0],
    guest = join(w, 'guest', 'Mara', { level: 20 }),
    out = join(w, 'outside', 'Dain')
  const prevMp = p.maxMp,
    guestMp = guest.maxMp
  for (const j of [0, 1]) {
    move(p, f.points[j])
    cast(w, () => w.enemies.some((e) => e.abyss === 0 && e.guard === j))
    act(w, 'bind:' + j)
  }
  move(p, f.points[2])
  move(guest, f.points[2])
  guest.x += 2
  act(w, 'bind:2')
  for (let j = 0; j < 600 && !w.abyss[0].done; j++) {
    const input = { cast: j % 16 === 0 ? 1 : 0, auto: true }
    step(w, { me: input, guest: input }, 0.1)
  }
  assert.equal(w.abyss[0].done, true)
  assert.equal(p.maxMp, prevMp)
  assert.equal(guest.maxMp, guestMp + 5)
  assert.equal(guest.depths, 1)
  assert.equal(out.depths, 0)
  assert.equal(checkpoint(guest, floors[1]), true)
  assert.equal(checkpoint(out, floors[1]), false)
})
