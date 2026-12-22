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
import { bells, cage } from '../src/expeditions/dhoram/dhoram-plan.js'
import { ironPrompt, ironTask } from '../src/expeditions/dhoram/dhoram-ui.js'
import {
  atVeyra,
  nearBell,
  dhoramLord,
  dhoramFight,
  dhoramCommand,
} from '../src/expeditions/dhoram/dhoram.js'
import { enter } from './realm-client.js'

async function czechAdapter() {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (key) => (key === 'dd.language' ? '"cs"' : null) },
    })
    return await import('../src/i18n/index.js?dhoram-cs')
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    else delete globalThis.localStorage
  }
}

test(
  'Two sockets split both Dhoram wards, restart during a high note and return the clapper together',
  { timeout: 60000 },
  async (t) => {
    const cs = await czechAdapter()
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-dhoram-'))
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
          const { x, z } = i === -1 ? cage : bells[i]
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
    const quest = (n) => both((_, p) => p.dhoramQuest === n)
    const use = (c, i) => c.act(dhoramCommand(c.world(), i))
    function cue(c, i, english, czech) {
      const prompt = ironPrompt(c.world(), c.hero())
      assert.deepEqual(prompt, [dhoramCommand(c.world(), i), english])
      assert.equal(cs.message(prompt[1]), czech)
      return prompt[0]
    }
    async function move(client, i) {
      await client.until((_, p) => {
        const x = bells[i].x - p.x,
          z = bells[i].z - p.z,
          d = Math.hypot(x, z)
        if (d < 2.1) {
          client.send({ x: 0, z: 0 })
          return true
        }
        client.send({ x: x / d, z: z / d })
      })
    }
    async function fight(zone, altar, opener, partner, goal) {
      const phase = (name) => both((w) => dhoramFight(w, zone).phase === name)
      await boot(altar, partner)
      use(a, altar)
      await both((w) => dhoramLord(w, zone))
      const { id, hp, maxHp } = dhoramLord(b.world(), zone)
      assert.equal(hp, maxHp)
      assert.equal(dhoramLord(a.world(), zone).id, id)
      await move(a, opener)
      const stale = zone === 1
        ? cue(a, opener, 'Ring the low bell', 'Rozezvuč hluboký zvon')
        : dhoramCommand(a.world(), opener)
      a.act(stale)
      await phase(zone === 1 ? 'high' : 'quench')
      const handoff = dhoramFight(b.world(), zone)
      assert.ok(handoff.duo)
      assert.equal(handoff.first, a.id)
      if (zone === 1) {
        const ids = [a.id, b.id]
        await boot()
        assert.deepEqual([a.id, b.id], ids)
        assert.equal(a.world().dhoram.choir.nonce, handoff.nonce)
        assert.equal(a.world().dhoram.choir.first, a.id)
        assert.equal(dhoramLord(a.world(), zone).id, id)
        assert.equal(ironPrompt(a.world(), a.hero()), undefined)
        assert.match(ironTask(a.world(), a.hero()).hint, /^Partner answers · /)
        b.act(cue(b, partner, 'Answer high', 'Odpověz vysokým tónem'))
      } else use(b, partner)
      await phase(zone === 1 ? 'echo' : 'steam')
      a.act(stale)
      if (zone === 1) a.act(cue(a, opener, 'Echo the low bell', 'Zopakuj hluboký tón'))
      else use(a, opener)
      await phase('strike')
      assert.equal(dhoramLord(a.world(), zone).hp, maxHp)
      const before = [a, b].map((c) => ({ ...c.hero() }))
      await Promise.all(
        [a, b].map((client) =>
          client.until((w, p) => {
            if (p.dhoramQuest === goal) return true
            const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01 && p.mp >= [0, 19, 0, 14, 42][i])
            if (cast != null) client.send({ cast, auto: true })
            return false
          }),
        ),
      )
      for (const [k, c] of [a, b].entries()) {
        assert.equal(c.hero().kills, before[k].kills + 1)
        assert.ok(c.hero().gold > before[k].gold)
        assert.ok(c.hero().xp > before[k].xp || c.hero().level > before[k].level)
        assert.ok(!c.world().completed && !c.world().won)
        assert.ok(!dhoramLord(c.world(), zone))
        assert.ok(dhoramFight(c.world(), zone).until > c.world().time)
        assert.equal(c.world().players[k ? a.id : b.id].dhoramQuest, undefined)
        const reward = zone === 1 ? 'The Hanging Choir · complete' : 'Black Crucible · complete'
        const awards = c.log.filter((e) => e.name === reward)
        assert.deepEqual(awards.map((e) => e.id), [c.id])
        if (zone === 1) assert.equal(cs.message(awards[0].name), 'The Hanging Choir · splněno')
      }
      return stale
    }

    await boot()
    await boot(-1)
    send('cage:0')
    await both((w, p) => nearBell(p, 0) && w.dhoram && !w.orsava)
    for (const i of [1, 2, 3]) {
      await boot(i)
      send('bell:' + i)
      if (i === 3) await both((_, p) => nearBell(p, 4))
      else await quest(i)
    }
    await t.test('Rejoin the bilingual Choir duet and credit each partner once across restarts', async () => {
      const stale = await fight(1, 5, 6, 7, 3)
      const credits = () => [a, b].map((c) => {
        const { gold, xp, level, kills, dhoramQuest } = c.hero()
        return { id: c.id, gold, xp, level, kills, dhoramQuest }
      })
      const awarded = credits()
      await boot()
      await quest(3)
      a.act(stale)
      await a.until(() => a.log.some((e) => e.message === 'Follow the current marker on the Dhoram chart.'))
      assert.deepEqual(credits(), awarded)
      for (const c of [a, b]) {
        assert.ok(!dhoramLord(c.world(), 1))
        assert.ok(!c.log.some((e) => e.name === 'The Hanging Choir · complete'))
      }
    })
    await boot(8)
    send('bell:8')
    await quest(4)
    await boot(9)
    send('bell:17')
    await both((_, p) => p.tuning === 1)
    send('bell:18')
    await both((_, p) => p.tuning === 2)
    send('bell:17')
    await quest(5)
    await boot(10)
    await both((_, p) => !p.combat)
    send('bell:10')
    await both((_, p) => nearBell(p, 11))
    await fight(2, 12, 14, 13, 6)
    const gold = [a.hero().gold, b.hero().gold]
    await boot(0)
    await both((_, p) => p.dhoramQuest === 6 && !p.combat)
    send('cage:1')
    await both((w, p) => atVeyra(p) && p.dhoramQuest === 7 && w.orsava && !w.dhoram)
    await boot()
    await quest(7)
    assert.deepEqual([a.hero().gold, b.hero().gold], gold)
  },
)
