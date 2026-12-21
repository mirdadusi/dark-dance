import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { WAYPOINTS } from '../src/world/places.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { atRidge, nearBeacon, northLord, ridge, starSafe } from '../src/expeditions/norrveil/norrveil.js'
import { enter } from './realm-client.js'

test(
  'Two public mages relay the light, restart mid-dive and earn separate mantle rewards',
  { timeout: 50000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-norrveil-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    let halt, a, b
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })

    // Checkpoints only equip the two mages and move them between landmarks.
    // Every quest, ability, encounter timer, kill and reward is server-owned.
    async function boot(left, right = left, equip = false) {
      const action = halt ? 'login' : 'register'
      halt?.()
      if (left != null) {
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          const first = hero.name === 'Rune'
          const { x, z } = beacons[first ? left : right]
          Object.assign(hero, { x, z })
          if (equip)
            Object.assign(hero, {
              level: 55,
              talents: [22, 16, 16],
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: 950,
              mp: 515,
            })
        }
        store.save(room)
      }
      const http = createServer()
      const stop = attachRooms(http, { dataDir })
      halt = () => {
        stop()
        http.close()
      }
      http.listen(0, '127.0.0.1')
      await once(http, 'listening')
      ;[a, b] = await Promise.all([
        enter(http, 'Rune', password, action, 1),
        enter(http, 'Reed', password, action, 0),
      ])
    }
    const both = (predicate) => Promise.all([a.until(predicate), b.until(predicate)])
    function use(i) {
      a.act('north:' + i)
      b.act('north:' + i)
    }
    function strike(client, done) {
      return client.until((w, p) => {
        if (done(w, p)) return true
        const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
        if (cast != null) client.send({ cast, auto: true })
        return false
      })
    }

    async function carry(client, i) {
      const goal = beacons[i]
      await client.until((_, p) => {
        const x = goal.x - p.x,
          z = goal.z - p.z
        const d = Math.hypot(x, z)
        if (d <= 2.2) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }

    await boot()
    const ids = [a.id, b.id]
    for (const c of [a, b]) c.act('travel:' + WAYPOINTS.indexOf(ridge))
    await both((_, p) => atRidge(p))
    for (const c of [a, b]) c.act('ice:0')
    await both((w, p) => nearBeacon(p, 0) && w.norrveil && !starSafe(w))
    await boot(1, 1, true)
    use(1)
    await both((_, p) => p.northQuest === 1)
    await boot(2)
    assert.equal(a.world().enemies.filter((e) => e.frostGuard).length, 2)
    await Promise.all([strike(a, starSafe), strike(b, starSafe)])
    use(2)
    await both((_, p) => p.northQuest === 2)
    await boot(3)
    use(3)
    await both((_, p) => p.northQuest === 3)
    await boot(6, 8)
    a.act('north:6')
    await both((w) => w.norrveil.organ === 1)
    b.act('north:8')
    await both((w) => w.norrveil.organ === 2)
    await boot(7, 9)
    a.act('north:7')
    await both((w) => w.norrveil.organ === 3)
    await boot(9)
    const kills = [a.hero().kills, b.hero().kills]
    use(9)
    await both((w) => northLord(w, 1))
    assert.equal(northLord(a.world(), 1).id, northLord(b.world(), 1).id)
    const clear = (_, p) => p.northQuest === 4
    await Promise.all([strike(a, clear), strike(b, clear)])
    assert.equal(a.world().players[b.id].northQuest, undefined)
    assert.ok(a.world().norrveil.abbey.until > a.world().time)

    await boot(12, 13)
    a.act('north:12')
    await both((w) => w.norrveil.lantern.carrier === a.id)
    await carry(a, 13)
    // The carrier disconnects. The next mage retrieves the single light
    // from the closest stand, even if nobody was online during restart.
    await boot()
    await both((w) => w.norrveil.lantern.stand === 1 && !w.norrveil.lantern.carrier)
    b.act('north:13')
    await both((w) => w.norrveil.lantern.carrier === b.id)
    await carry(b, 14)
    b.act('north:14')
    await both((w) => w.norrveil.lantern.stand === 2 && !w.norrveil.lantern.carrier)
    await boot(15)
    a.act('north:15')
    await both((w) => northLord(w, 2))
    await both((w) => w.norrveil.meridian.phase === 'wake')
    a.send({ cast: 0, auto: true })
    await both((w) => w.norrveil.meridian.phase === 'dive')
    const before = a.world().norrveil.meridian
    const boss = northLord(a.world(), 2)
    assert.equal(boss.hp, boss.maxHp)
    assert.ok(before.remaining > 0)
    await boot()
    assert.deepEqual([a.id, b.id], ids)
    for (const c of [a, b]) {
      const current = c.world().norrveil.meridian
      assert.equal(current.run, before.run)
      assert.equal(current.phase, 'dive')
      assert.equal(current.lane, before.lane)
      assert.ok(current.remaining <= before.remaining + 0.001)
      assert.equal(northLord(c.world(), 2).id, boss.id)
    }
    const finish = (_, p) => p.northQuest === 5
    await Promise.all([strike(a, finish), strike(b, finish)])
    for (const [i, c] of [a, b].entries()) {
      assert.equal(c.hero().kills, kills[i] + 2)
      assert.ok(!c.world().completed && !c.world().won)
      assert.deepEqual(
        c.log.filter((e) => e.name === 'The Black Meridian · complete').map((e) => e.id),
        [c.id],
      )
    }
    await boot(3)
    const gold = b.hero().gold
    b.act('north:3')
    await both((w) => w.players[b.id]?.starMantle)
    assert.equal(a.hero().northQuest, 5)
    assert.equal(a.world().players[b.id].northQuest, undefined)
    assert.equal(b.hero().gold, gold + 450)
    await boot()
    assert.equal(b.hero().northQuest, 6)
    assert.equal(b.hero().gold, gold + 450)
    assert.equal(a.hero().northQuest, 5)
  },
)
