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
import { stops } from '../src/expeditions/orsava/orsava-plan.js'
import { atScar, nearStop, sunLord, mirrorsAligned, guideSafe } from '../src/expeditions/orsava/orsava.js'
import { enter } from './realm-client.js'

test(
  'Two online mages share the mirrors, defeat both bosses and restore a live tether across a restart',
  { timeout: 50000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-orsava-'))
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
          const first = hero.name === 'Farah'
          const { x, z } = stops[first ? left : right]
          Object.assign(hero, { x, z })
          if (equip)
            Object.assign(hero, {
              level: first ? 55 : 25,
              talents: first ? [22, 16, 16] : [8, 8, 8],
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: first ? 950 : 528,
              mp: first ? 515 : 300,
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
        enter(http, 'Farah', password, action, 1),
        enter(http, 'Torvi', password, action, 0),
      ])
    }
    const both = (predicate) => Promise.all([a.until(predicate), b.until(predicate)])
    function use(i) {
      a.act('sun:' + i)
      b.act('sun:' + i)
    }
    function strike(client, done) {
      return client.until((w, p) => {
        if (done(w, p)) return true
        const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
        if (cast != null) client.send({ cast, auto: true })
        return false
      })
    }

    await boot()
    const ids = [a.id, b.id]
    const scar = WAYPOINTS.findIndex((v) => v.name === 'The Red Scar')
    a.act('appearance:elf-woman')
    await both((w) => w.players[a.id]?.darkElf && w.players[a.id].appearance === 'woman')
    for (const client of [a, b]) client.act('travel:' + scar)
    await both((_, p) => atScar(p))
    for (const client of [a, b]) client.act('barge:0')
    await both((w, p) => nearStop(p, 0) && w.orsava && !guideSafe(w))
    await boot(1, 1, true)
    assert.equal(a.hero().darkElf, true)
    use(1)
    await both((_, p) => p.sunQuest === 1)
    await boot(2)
    assert.equal(a.world().enemies.filter((e) => e.mirrorHound).length, 2)
    await Promise.all([strike(a, guideSafe), strike(b, guideSafe)])
    use(2)
    await both((_, p) => p.sunQuest === 2)
    await boot(3)
    use(3)
    await both((_, p) => p.sunQuest === 3)
    await boot(6, 7)
    a.act('sun:6')
    b.act('sun:7')
    await both((w) => w.orsava.mirrors.every((n) => n === 1))
    a.act('sun:6')
    b.act('sun:7')
    await both(mirrorsAligned)
    await boot(8)
    const kills = [a.hero().kills, b.hero().kills]
    use(8)
    await both((w) => sunLord(w, 1))
    assert.equal(sunLord(a.world(), 1).id, sunLord(b.world(), 1).id)
    assert.equal(sunLord(a.world(), 1).hp, sunLord(a.world(), 1).maxHp)
    const clear = (_, p) => p.sunQuest === 4
    await Promise.all([strike(a, clear), strike(b, clear)])
    assert.equal(a.world().players[b.id].sunQuest, undefined)
    assert.ok(a.world().orsava.kiln.until > a.world().time)

    await boot(11, 12)
    a.act('sun:11')
    await both((w) => sunLord(w, 2))
    b.act('sun:12')
    await both((w) => w.orsava.court.held)
    const before = a.world().orsava.court
    assert.ok(before.turn > 0)
    await boot()
    assert.deepEqual([a.id, b.id], ids)
    assert.equal(a.world().orsava.court.beat, before.beat)
    assert.equal(b.hero().tether, true)
    await both((w) => ids.every((id) => w.players[id]))
    assert.equal(a.world().players[b.id].tether, undefined)
    await both((w) => w.orsava.court.open > 0)
    assert.equal(sunLord(a.world(), 2).hp, sunLord(a.world(), 2).maxHp)
    assert.equal(b.hero().sunRun, -before.run)
    await strike(a, (_, p) => p.sunQuest === 5)
    await both((w, p) => p.sunQuest === 5 && !sunLord(w, 2))
    for (const [i, client] of [a, b].entries()) {
      assert.equal(client.hero().kills, kills[i] + 2)
      assert.ok(!client.world().won && !client.world().completed)
      const reward = client.log.filter((e) => e.name === 'The second sun')
      assert.deepEqual(
        reward.map((e) => e.id),
        [client.id],
      )
    }
    await boot(1)
    const gold = b.hero().gold
    b.act('sun:1')
    await both((w) => w.players[b.id]?.sunMantle)
    assert.equal(a.hero().sunQuest, 5)
    assert.equal(a.world().players[b.id].sunQuest, undefined)
    assert.equal(b.hero().gold, gold + 400)
    await boot()
    assert.equal(b.hero().sunQuest, 6)
    assert.equal(b.hero().gold, gold + 400)
    assert.equal(a.hero().sunQuest, 5)
    assert.equal(a.hero().darkElf, true)
  },
)
