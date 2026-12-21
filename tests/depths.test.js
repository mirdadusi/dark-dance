import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createWorld, join, step, saveWorld, loadWorld, advanceTime, spellFor } from '../src/core/sim.js'
import { clearShot, walkable, SITES } from '../src/world/land.js'
import { DUNGEONS, bossPoint, wingPoint, interiorAt, atExit } from '../src/world/places.js'

const realm = () => ({ ...createWorld(), publicRealm: true, lootSeed: 121 })
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const act = (w, id, action) => step(w, { [id]: { action } }, 0.05)
const bosses = (w, d) => w.enemies.filter((e) => e.dungeon === d && e.kind === 'warden')
const lord = (w, d) => bosses(w, d).find((e) => e.wing == null)
const wing = (w, d, i) => bosses(w, d).find((e) => e.wing === i)
const fights = (w, d) => w.enemies.filter((e) => e.dungeon === d)
const hero = { level: 11, weapons: [0, 3], weapon: 3, armors: [0, 3], armor: 3, potions: 5 }
function descend(w, d, id) {
  const p = join(w, id, id, hero)
  act(w, id, 'travel:' + (5 + d))
  act(w, id, 'enter:' + (2 + d))
  assert.equal(interiorAt(p.x), d + 2)
  return p
}

test('full realm of 64 lands safely at sanctuary, dungeon gate and inside', () => {
  const w = realm()
  const check = () => {
    const heroes = Object.values(w.players)
    assert.equal(new Set(heroes.map((p) => p.x + ',' + p.z)).size, 64)
    assert.ok(heroes.every((p) => walkable(p.x, p.z)))
  }
  for (let i = 0; i < 64; ++i) join(w, 'p' + i, 'Mage')
  check()
  const all = Object.values(w.players)
  assert.ok(all.every((p) => Math.hypot(p.x, p.z) <= 3))
  for (const action of ['travel:5', 'enter:2']) {
    step(w, Object.fromEntries(all.map((p) => [p.id, { action }])), 0.05)
    check()
  }
  assert.ok(all.every((p) => interiorAt(p.x) === 2))
  assert.equal(bosses(w, 0).length, 3)
})

for (const [d, dungeon] of DUNGEONS.entries()) {
  test(
    dungeon.name + ' has traversable bridges, real voids, three reachable bosses and one party instance',
    () => {
      const w = realm()
      const first = descend(w, d, 'first')
      const ids = fights(w, d).map((e) => e.id)
      descend(w, d, 'second')
      assert.deepEqual(
        fights(w, d).map((e) => e.id),
        ids,
      )
      assert.ok(fights(w, d).every((e) => walkable(e.x, e.z)))
      assert.equal(bosses(w, d).length, 3)
      const { cx } = dungeon
      for (let z = first.z; z >= bossPoint(d).z; z -= 0.2) assert.ok(walkable(cx, z))
      for (const n of [0, 1]) {
        const spot = wingPoint(d, n)
        assert.equal(dist(wing(w, d, n), spot), 0)
        for (let a = 0; a < 26; a += 0.1) assert.ok(walkable(cx + (n ? a : -a), spot.z))
      }
      assert.ok(clearShot(wingPoint(d, 0), wingPoint(d, 1)))
      assert.ok(!walkable(cx + 10, -44))
      assert.ok(!clearShot({ x: cx + 10, z: -36 }, { x: cx + 10, z: -60 }))
      assert.equal(dist(lord(w, d), bossPoint(d)), 0)
    },
  )

  test(
    dungeon.name +
      ' two mages clear both wings and the lord using movement and spells, then the realm renews',
    () => {
      const w = realm()
      const players = [descend(w, d, 'one'), descend(w, d, 'two')]
      const visitor = descend(w, d, 'third')
      const cx = dungeon.cx
      const events = []
      function travel(x, z, goal) {
        for (let i = 0; i < 700; i++) {
          const input = {}
          for (const [n, p] of players.entries()) {
            const foes = fights(w, d).filter((e) => clearShot(p, e))
            const near = Math.min(...foes.map((e) => dist(p, e)))
            const cast = [2, 4, 1, 0].find((i) => {
              const spell = spellFor(p, i)
              return spell.cost <= p.mp && !p.cd[i] && near < spell.range
            })
            const to = { x: x + (n === 0 ? -0.75 : 0.75), z }
            const move = near > 6 && dist(to, p) > 0.42 ? 1 / dist(to, p) : 0
            input[p.id] = {
              x: (to.x - p.x) * move,
              z: (to.z - p.z) * move,
              cast: cast ?? -1,
              auto: true,
              action: p.hp < p.maxHp * 0.55 ? 'potion' : '',
            }
          }
          events.push(...step(w, input, 0.05))
          assert.ok(players.every((p) => p.hp > 0 && walkable(p.x, p.z)))
          if (goal ? goal() : players.every((p) => dist(p, { x, z }) < 1.6)) return
        }
        assert.fail('Failed to reach ' + x + ',' + z + ' from ' + players.map((p) => p.x + ',' + p.z))
      }
      for (const n of [0, 1]) {
        travel(cx, -17)
        const point = wingPoint(d, n)
        travel(point.x, point.z, () => !wing(w, d, n))
        assert.equal(w.dungeons[d], false)
        assert.equal(lord(w, d).wards[n], false)
        assert.ok(players.every((p) => !p.weapons.includes(4 + d) && !p.armors.includes(4 + d)))
      }
      travel(cx, -17)
      assert.equal(events.filter((e) => e.type === 'wing' && e.gold === 60).length, 4)
      assert.equal(events.filter((e) => e.type === 'wing' && e.id === visitor.id).length, 0)
      travel(cx, -62, () => w.dungeons[d])
      assert.equal(events.filter((e) => e.type === 'dungeon').length, 2)
      assert.ok(players.every((p) => p.weapons.includes(4 + d) && p.armors.includes(4 + d)))
      assert.ok(!visitor.weapons.includes(4 + d))
      assert.equal(w.won, false)
      const due = w.renewal.dungeons[d]
      assert.ok(due - w.time > 119)
      travel(cx, -62)
      for (const p of players) {
        assert.equal(atExit(w, p, 2 + d), true)
        act(w, p.id, 'exit')
        assert.equal(interiorAt(p.x), -1)
      }
      advanceTime(w, due - w.time - 1)
      assert.equal(w.dungeons[d], true)
      const respawns = []
      advanceTime(w, 1.1, respawns)
      assert.equal(w.dungeons[d], false)
      assert.equal(bosses(w, d).length, 3)
      assert.equal(respawns.filter((e) => e.type === 'reborn').length, 1)
      assert.equal(visitor.safe, 5)
      assert.equal(w.renewal.dungeons[d], 0)
    },
  )
}

test('ward effects and cooldown survive restart, damaged old lords migrate exactly once', () => {
  const w = realm()
  descend(w, 1, 'p')
  w.players = {}
  const snapshot = saveWorld(w)
  const copy = () => loadWorld(snapshot, { party: true })
  const boss = lord(snapshot.world, 1)
  boss.wards[0] = false
  snapshot.world.renewal.spire = 180
  assert.deepEqual(copy(), {
    ...w,
    players: Object.create(null),
    enemies: snapshot.world.enemies,
    renewal: snapshot.world.renewal,
  })
  snapshot.world.renewal.spire = -1
  assert.equal(copy(), null)
  delete snapshot.world.renewal
  delete snapshot.world.publicRealm
  delete boss.wards
  boss.hp -= 65
  boss.z = boss.home.z = -18
  snapshot.world.enemies = snapshot.world.enemies.filter(
    (e) => e.wing == null && (e.z >= 0 || e.id === boss.id || e.dungeon == null),
  )
  const old = copy()
  assert.equal(lord(old, 1).hp, boss.hp)
  assert.equal(lord(old, 1).z, -18)
  assert.equal(bosses(old, 1).length, 3)
  assert.deepEqual(loadWorld(saveWorld(old), { party: true }), old)
})

test('the public Warden never pauses a battle, rewards the local party and renews all seals offline', () => {
  const w = realm()
  const p = join(w, 'p', 'Pal', hero)
  const aid = join(w, 'ally', 'Ally')
  const spectator = join(w, 'spectator', 'Spectator')
  for (let i = 0; i < 3; i++) {
    for (const e of w.enemies.filter((e) => e.site === i)) e.hp = 1
    Object.assign(p, { x: SITES[i].x, z: SITES[i].z })
    p.cd[2] = 0
    const log = step(w, { p: { cast: 2, auto: true } }, 0.1)
    assert.equal(log.find((e) => e.type === 'seal').site, i)
  }
  assert.equal(spectator.weapon, 0)
  const boss = w.enemies.find((e) => e.site === 3)
  boss.hp = 1
  p.x = aid.x = boss.x
  p.z = aid.z = boss.z + 2
  p.cd[2] = 0
  p.mp = p.maxMp
  const log = step(w, { p: { cast: 2, auto: true } }, 0.1)
  assert.ok(log.some((e) => e.type === 'spire'))
  assert.ok(!log.some((e) => e.type === 'win'))
  assert.ok(w.completed && !w.won)
  assert.equal(p.kills, 16)
  assert.equal(aid.kills, 1)
  assert.equal(spectator.kills, 0)
  assert.equal(spectator.armor, 0)
  assert.ok(act(w, 'spectator', 'restart').some((e) => e.type === 'notice'))
  assert.equal(w.cycle, 0)
  assert.equal(w.completed, true)
  w.players = {}
  const resumed = loadWorld(saveWorld(w), { party: true })
  const events = []
  advanceTime(resumed, 3 * 24 * 3600, events)
  assert.ok(!resumed.completed && !resumed.won)
  assert.deepEqual(resumed.seals, [false, false, false])
  assert.equal(resumed.enemies.filter((e) => e.site >= 0).length, 15)
  assert.equal(events.filter((e) => e.type === 'reborn').length, 1)
  advanceTime(resumed, 3 * 24 * 3600, events)
  assert.equal(events.filter((e) => e.type === 'reborn').length, 1)
})

test('starter foes return in an inhabited realm without multiplying survivors or spawning on mages', () => {
  const w = realm()
  const p = join(w, 'p', 'Pal', hero)
  const camp = () => w.enemies.filter((e) => e.camp != null)
  const n = camp().length
  const removed = w.enemies.shift()
  Object.assign(p, removed.home)
  advanceTime(w, 91)
  assert.equal(camp().length, n - 1)
  p.x = p.z = 0
  advanceTime(w, 90)
  assert.equal(camp().length, n)
  advanceTime(w, 90)
  assert.equal(camp().length, n)
})
