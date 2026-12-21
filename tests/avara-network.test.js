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
import { lines, ferry } from '../src/expeditions/avara/avara-plan.js'
import { atHalion, nearLine, avaraLord, avaraFight, avaraCommand } from '../src/expeditions/avara/avara.js'
import { enter } from './realm-client.js'

test(
  'Two sockets split both Avara wards, restart during Vesper’s second handoff and register the tracing together',
  { timeout: 60000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-avara-'))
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
          const { x, z } = i === -1 ? ferry : lines[i]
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
    const quest = (n) => both((_, p) => p.avaraQuest === n)
    const use = (c, i) => c.act(avaraCommand(c.world(), i))
    async function move(client, i) {
      await client.until((_, p) => {
        const x = lines[i].x - p.x,
          z = lines[i].z - p.z,
          d = Math.hypot(x, z)
        if (d < 1.6) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone, altar, opener, partner, goal) {
      const phase = (name) => both((w) => avaraFight(w, zone).phase === name)
      await boot(altar, partner)
      use(a, altar)
      await both((w) => avaraLord(w, zone))
      const { id, hp, maxHp } = avaraLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(avaraLord(a.world(), zone).id, id)
      await move(a, opener)
      const stale = avaraCommand(a.world(), opener)
      a.act(stale)
      await phase(zone === 1 ? 'brake' : 'port')
      const handoff = avaraFight(b.world(), zone)
      assert.ok(handoff.duo)
      assert.equal(handoff.first, a.id)
      const firstReply = avaraCommand(b.world(), partner)
      b.act(firstReply)
      if (zone === 2) {
        await phase('starboardAgain')
        // Replaying the opening packet must leave the new pair untouched.
        a.act(stale)
        use(a, opener)
        await phase('portAgain')
        const second = avaraFight(b.world(), zone)
        assert.ok(second.duo)
        assert.equal(second.first, a.id)
        assert.notEqual(second.nonce, handoff.nonce)
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().avara.basilica.nonce, second.nonce)
        assert.equal(a.world().avara.basilica.first, a.id)
        assert.equal(avaraLord(a.world(), zone).id, id)
        b.act(firstReply)
        await b.until(() => b.log.some((e) => e.type === 'notice' && e.message.includes('cue has passed')))
        assert.equal(avaraFight(b.world(), zone).phase, 'portAgain')
        use(b, partner)
      }
      await phase('strike')
      assert.equal(avaraLord(a.world(), zone).hp, maxHp)
      const kills = [a.hero().kills, b.hero().kills]
      await Promise.all(
        [a, b].map((client) =>
          client.until((w, p) => {
            if (p.avaraQuest === goal) return true
            // Vesper often survives a full strike window at this level.
            // Each client may only answer its own cue on the new nonce.
            const ward = avaraFight(w, zone)
            if (ward.phase !== 'strike') {
              const lead = ['lower', 'starboard', 'starboardAgain'].includes(ward.phase)
              const answer = ['brake', 'port', 'portAgain'].includes(ward.phase)
              if ((lead && client === a) || (answer && client === b)) use(client, lead ? opener : partner)
              return false
            }
            const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
            if (cast != null) client.send({ cast, auto: true })
            return false
          }),
        ),
      )
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, kills[k] + 1)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!avaraLord(c.world(), zone))
        assert.ok(avaraFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].avaraQuest, undefined)
        const reward = zone === 1 ? 'The Sky Gaol · complete' : 'Basilica of Sails · complete'
        assert.deepEqual(
          c.log.filter((e) => e.name === reward).map((e) => e.id),
          [c.id],
        )
      }
    }

    await boot()
    await boot(-1)
    send('kite:0')
    await both((w, p) => nearLine(p, 0) && w.avara && !w.lethra)
    for (const i of [1, 2, 3]) {
      await boot(i)
      send('line:' + (i === 2 ? 26 : i))
      if (i === 3) await both((_, p) => nearLine(p, 4))
      else await quest(i)
    }
    await fight(1, 5, 6, 7, 3)
    await boot(8)
    send('line:8')
    await quest(4)
    await boot(9)
    // Each player plucks their own three notes, even after a restart.
    a.act('line:28')
    await a.until((_, p) => p.knots === 1)
    assert.equal(b.hero().knots, 0)
    b.act('line:28')
    await both((_, p) => p.knots === 1)
    send('line:29')
    await both((_, p) => p.knots === 2)
    await boot()
    await both((_, p) => p.knots === 2)
    send('line:30')
    await quest(5)
    await boot(10)
    await both((_, p) => !p.combat)
    send('line:10')
    await both((_, p) => nearLine(p, 11))
    await fight(2, 12, 14, 13, 6)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(17)
    send('line:17')
    await quest(7)
    await boot(8)
    send('line:8')
    await quest(8)
    await boot(0)
    await both((_, p) => p.avaraQuest === 8 && !p.combat)
    send('kite:1')
    await both((w, p) => atHalion(p) && p.avaraQuest === 8 && w.lethra && !w.avara)
    await boot()
    await quest(8)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
  },
)
