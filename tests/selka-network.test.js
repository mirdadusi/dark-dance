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
import { cutter, reeds } from '../src/expeditions/selka/selka-plan.js'
import { atGullwatch, nearReed, selkaFight, selkaLord, selkaCommand } from '../src/expeditions/selka/selka.js'
import { enter } from './realm-client.js'

test(
  'Two sockets take both handoffs, reconnect at the drain, defeat both full-strength bosses and keep their quest progress',
  { timeout: 50000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-selka-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    let halt, a, b
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })

    // Stage equipment and locations only. Every control, crossing, quest,
    // spell, kill and reward is computed by the running server.
    async function boot(left, right = left) {
      const action = halt ? 'login' : 'register'
      halt?.()
      if (left !== undefined) {
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          const i = hero.name === 'Rune' ? left : right
          const { x, z } = i === -1 ? cutter : reeds[i]
          Object.assign(hero, { x, z })
          if (i === -1)
            Object.assign(hero, {
              level: 65,
              talents: [24, 20, 20],
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: 1000,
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
    const use = (c, i) => c.act(selkaCommand(c.world(), i))
    const phase = (zone, name) => both((w) => selkaFight(w, zone).phase === name)
    const quest = (n) => both((w, p) => p.selkaQuest === n)
    async function move(client, i) {
      const goal = reeds[i]
      await client.until((_, p) => {
        const x = goal.x - p.x,
          z = goal.z - p.z,
          d = Math.hypot(x, z)
        if (d < 2.1) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone) {
      const i = zone === 1 ? 5 : 12
      const stage = zone === 1 ? 3 : 6
      await boot(i, i + 2)
      use(a, i)
      await both((w) => selkaLord(w, zone))
      const { id, hp, maxHp } = selkaLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(selkaLord(a.world(), zone).id, id)
      await move(a, i + 1)
      const stale = selkaCommand(a.world(), i + 1)
      a.act(stale)
      await phase(zone, zone === 1 ? 'drain' : 'gate')
      const s = selkaFight(b.world(), zone)
      assert.ok(s.duo)
      assert.equal(s.first, a.id)
      if (zone === 1) {
        // Persist the handoff while both participants are disconnected.
        // The clock sleeps while the realm is empty.
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().selka.mill.nonce, s.nonce)
        assert.equal(a.world().selka.mill.first, a.id)
        assert.equal(selkaLord(a.world(), zone).id, id)
      }
      a.act(stale)
      use(b, i + 2)
      if (zone === 2) {
        await phase(zone, 'back')
        use(a, i + 1)
      }
      await phase(zone, 'strike')
      assert.equal(selkaLord(a.world(), zone).hp, maxHp)
      const kills = [a.hero().kills, b.hero().kills]
      await Promise.all(
        [a, b].map((client) =>
          client.until((w, p) => {
            if (p.selkaQuest === stage) return true
            const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
            if (cast != null) client.send({ cast, auto: true })
            return false
          }),
        ),
      )
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, kills[k] + 1)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!selkaLord(c.world(), zone))
        assert.ok(selkaFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].selkaQuest, undefined)
        const reward = zone === 1 ? 'The Drowned Mill · complete' : 'Against the River · complete'
        assert.deepEqual(
          c.log.filter((e) => e.name === reward).map((e) => e.id),
          [c.id],
        )
      }
    }

    await boot()
    await boot(-1)
    send('river:0')
    await both((w, p) => nearReed(p, 0) && w.selka && !w.eirn)
    await boot(1)
    send('reed:1')
    await quest(1)
    await boot(2)
    send('reed:2')
    await quest(2)
    await boot(3)
    send('reed:3')
    await both((w, p) => nearReed(p, 4))
    await fight(1)
    await boot(8)
    send('reed:8')
    await quest(4)
    await boot(9)
    send('reed:9')
    await quest(5)
    await boot(10)
    await both((_, p) => !p.combat)
    send('reed:10')
    await both((w, p) => nearReed(p, 11))
    await fight(2)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(0)
    await quest(6)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
    await both((_, p) => !p.combat)
    send('river:1')
    await both((w, p) => atGullwatch(p) && w.eirn && !w.selka)
  },
)
