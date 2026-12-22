import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { attachRooms } from '../src/rooms.js'
import { inArena } from '../src/world/arena.js'
import { enter } from './realm-client.js'

test(
  'Packed and standard clients exchange private challenges and respect invitation privacy and blocks',
  { timeout: 30000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-arena-'))
    const server = createServer()
    const stop = attachRooms(server, { dataDir })
    t.after(() => {
      stop()
      server.close()
      rmSync(dataDir, { recursive: true, force: true })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const [a, b, c] = await Promise.all(
      ['Alar', 'Bran', 'Cora'].map((name, i) => enter(server, name, randomUUID(), 'register', i % 2)),
    )
    const clients = [a, b, c]
    for (const client of clients) client.act('duel:enter')
    await Promise.all(clients.map((client) => client.until((w, p) => inArena(p))))
    const invite = 'duel:ask:' + b.id
    a.act(invite)
    await Promise.all([
      a.until((w, p) => p.duel?.phase === 'sent'),
      b.until((w, p) => p.duel?.phase === 'received'),
    ])
    const terms = b.hero().duel
    assert.equal(terms.peer, a.id)
    assert.equal(terms.mode, 'ring')
    await c.until((w) => w.time > terms.until - 29.8 && w.players[b.id])
    assert.equal(c.world().players[b.id].duel, undefined)
    assert.equal(c.world().players[a.id].duel, undefined)
    b.send({ type: 'privacy', chat: 'all', invites: 'off' })
    await Promise.all([a.until((w, p) => !p.duel), b.until((w, p) => !p.duel)])
    c.act(invite)
    const sent = c.world().time
    await c.until((w) => w.time > sent + 0.25)
    assert.equal(c.hero().duel, undefined)
    // Recipient may still issue their own invitations.
    b.act('duel:ask:' + a.id)
    await a.until((w, p) => p.duel?.phase === 'received')
    a.act('duel:accept:' + a.hero().duel.id)
    await Promise.all([a, b].map((client) => client.until((w, p) => p.duel?.phase === 'fight')))
    assert.equal(a.hero().duel.starts, b.hero().duel.starts)
    assert.equal(a.hero().duel.peer, b.id)
    b.send({ type: 'friends', action: 'block', id: a.id })
    await Promise.all([a, b].map((client) => client.until((w, p) => !p.duel)))
    for (const client of clients) {
      assert.ok(!client.hero().markUntil)
      client.act('duel:leave')
    }
    await Promise.all(clients.map((client) => client.until((w, p) => !inArena(p))))
  },
)
