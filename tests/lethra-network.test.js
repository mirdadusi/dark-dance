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
import { dials, skiff } from '../src/expeditions/lethra/lethra-plan.js'
import {
  atSkallvik,
  nearDial,
  lethraLord,
  lethraFight,
  lethraCommand,
} from '../src/expeditions/lethra/lethra.js'
import { enter } from './realm-client.js'

test(
  'Two sockets split both Lethra wards, restart during Azra’s second handoff and compare charts together',
  { timeout: 60000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-lethra-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    let halt, a, b
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })

    // Position and dress these two test characters between boots. Never
    // patch a quest, contribution, deadline, boss or inventory reward.
    async function boot(left, right = left) {
      const action = halt ? 'login' : 'register'
      halt?.()
      if (left !== undefined) {
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          const i = hero.name === 'Rune' ? left : right
          const { x, z } = i === -1 ? skiff : dials[i]
          Object.assign(hero, { x, z })
          if (i === -1)
            Object.assign(hero, {
              level: 81,
              talents: [27, 26, 27],
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: 1300,
              mp: 500,
            })
        }
        store.save(room)
      }
      const server = createServer()
      const stop = attachRooms(server, { dataDir })
      halt = () => {
        stop()
        server.close()
      }
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      ;[a, b] = await Promise.all([
        enter(server, 'Rune', password, action, 1),
        enter(server, 'Reed', password, action, 0),
      ])
    }
    const both = (fn) => Promise.all([a.until(fn), b.until(fn)])
    const send = (action) => {
      a.act(action)
      b.act(action)
    }
    const quest = (n) => both((_, p) => p.lethraQuest === n)
    const use = (c, i) => c.act(lethraCommand(c.world(), i))
    async function move(client, i) {
      await client.until((_, p) => {
        const x = dials[i].x - p.x,
          z = dials[i].z - p.z,
          d = Math.hypot(x, z)
        if (d < 2.1) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone, altar, opener, partner, goal) {
      const phase = (name) => both((w) => lethraFight(w, zone).phase === name)
      await boot(altar, partner)
      use(a, altar)
      await both((w) => lethraLord(w, zone))
      const { id, hp, maxHp } = lethraLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(lethraLord(a.world(), zone).id, id)
      await move(a, opener)
      const stale = lethraCommand(a.world(), opener)
      a.act(stale)
      await phase(zone === 1 ? 'sun' : 'west')
      const handoff = lethraFight(b.world(), zone)
      assert.ok(handoff.duo)
      assert.equal(handoff.first, a.id)
      use(b, partner)
      if (zone === 2) {
        await phase('shutterEast')
        // An early command in this room is not a ticket for the next pair.
        a.act(stale)
        use(a, opener)
        await phase('shutterWest')
        const second = lethraFight(b.world(), zone)
        assert.ok(second.duo)
        assert.equal(second.first, a.id)
        assert.notEqual(second.nonce, handoff.nonce)
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().lethra.crown.nonce, second.nonce)
        assert.equal(a.world().lethra.crown.first, a.id)
        assert.equal(lethraLord(a.world(), zone).id, id)
        use(b, partner)
      }
      await phase('strike')
      assert.equal(lethraLord(a.world(), zone).hp, maxHp)
      const kills = [a.hero().kills, b.hero().kills]
      await Promise.all(
        [a, b].map((client) =>
          client.until((w, p) => {
            if (p.lethraQuest === goal) return true
            const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
            if (cast != null) client.send({ cast, auto: true })
            return false
          }),
        ),
      )
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, kills[k] + 1)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!lethraLord(c.world(), zone))
        assert.ok(lethraFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].lethraQuest, undefined)
        const reward = zone === 1 ? 'Vault of Parallax · complete' : 'Crown of Night · complete'
        assert.deepEqual(
          c.log.filter((e) => e.name === reward).map((e) => e.id),
          [c.id],
        )
      }
    }

    await boot()
    await boot(-1)
    send('skiff:0')
    await both((w, p) => nearDial(p, 0) && w.lethra && !w.norrveil)
    for (const i of [1, 2, 3]) {
      await boot(i)
      send('dial:' + (i === 2 ? 19 : i))
      if (i === 3) await both((_, p) => nearDial(p, 4))
      else await quest(i)
    }
    await fight(1, 5, 7, 6, 3)
    await boot(8)
    send('dial:8')
    await quest(4)
    await boot(9)
    // The meridian is personal. Advancing one mage must not turn it for the other.
    a.act('dial:21')
    await a.until((_, p) => p.bearing === 7)
    assert.equal(b.hero().bearing, 0)
    b.act('dial:21')
    await both((_, p) => p.bearing === 7)
    send('dial:23')
    await quest(5)
    await boot(10)
    await both((_, p) => !p.combat)
    send('dial:10')
    await both((_, p) => nearDial(p, 11))
    await fight(2, 12, 14, 13, 6)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(17)
    send('dial:17')
    await quest(7)
    await boot(0)
    await both((_, p) => p.lethraQuest === 7 && !p.combat)
    send('skiff:1')
    await both((w, p) => atSkallvik(p) && p.lethraQuest === 8 && w.norrveil && !w.lethra)
    await boot()
    await quest(8)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
  },
)
