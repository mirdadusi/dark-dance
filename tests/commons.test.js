import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { PUBLIC_CODE } from '../src/citizens.js'

const password = randomUUID()
const sign = (name, action = 'register', pass = password) => ({
  type: 'account',
  name,
  action,
  password: pass,
})

async function world(t, options = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-public-'))
  let http, shutdown
  const stop = () => {
    shutdown()
    http.close()
  }
  async function start() {
    http = createServer()
    shutdown = attachRooms(http, { dataDir, ...options })
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
  }
  await start()
  t.after(() => {
    stop()
    rmSync(dataDir, { force: true, recursive: true })
  })
  async function client(first, validOrigin = true) {
    const host = '127.0.0.1:' + http.address().port
    const ws = new WebSocket('ws://' + host + '/party', validOrigin ? { origin: 'http://' + host } : {})
    const messages = []
    const send = (packet) => ws.send(JSON.stringify(packet))
    let listener
    ws.on('message', (buffer) => {
      const m = JSON.parse(buffer.toString())
      if (m.type === 'state') {
        const old = messages.findIndex((p) => p.type === 'state')
        if (old >= 0) messages.splice(old, 1)
      }
      messages.push(m)
      listener?.()
    })
    async function take(type, match = () => true) {
      const predicate = typeof type === 'function' ? type : (p) => p.type === type && match(p)
      for (;;) {
        const i = messages.findIndex(predicate)
        if (i !== -1) return messages.splice(i, 1)[0]
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Missing ' + type)), 3500)
          listener = () => {
            clearTimeout(timeout)
            resolve()
          }
        })
      }
    }
    await once(ws, 'open')
    send(first)
    const result = await take((p) => ['error', 'welcome'].includes(p.type))
    return {
      ...result,
      ws,
      send,
      take,
      messages,
      close: async () => {
        ws.close()
        await once(ws, 'close')
      },
    }
  }
  return {
    client,
    save: () => readFileSync(join(dataDir, PUBLIC_CODE + '.dd-world.json'), 'utf8'),
    restart: async () => {
      stop()
      await start()
    },
  }
}
test(
  'registration, sign-in, one active login and separate character saves across restart',
  { timeout: 15000 },
  async (t) => {
    const r = await world(t)
    const one = await r.client({ ...sign('Arwen'), gold: 6000, level: 25, clan: 'c' })
    assert.equal(one.type, 'welcome')
    assert.equal(one.world.players[one.id].gold, 25)
    assert.equal(one.world.players[one.id].clan, null)
    assert.equal(one.token, undefined)
    assert.equal(one.capacity, 64)
    assert.equal(one.world.publicRealm, true)
    assert.ok(one.world.enemies.length > 100)
    assert.ok(one.world.enemies.every((e) => !('home' in e) && !('patrol' in e) && 'windup' in e))
    const two = await r.client(sign('Bracken'))
    assert.ok(two.world.players[one.id])
    assert.equal(two.world.players[one.id].gold, undefined)
    assert.equal(two.world.players[one.id].weapons, undefined)
    assert.equal((await two.take('state')).hero.gold, 25)
    assert.doesNotMatch(JSON.stringify(two.world), /password|verifier|requests|friends|blocked|salt/)
    assert.ok(!r.save().includes(password))
    const [a, b] = JSON.parse(r.save()).roster
    assert.notEqual(a.profile.verifier, b.profile.verifier)
    assert.match((await r.client(sign('arwen'))).message, /taken/)
    assert.match((await r.client(sign('Arwen', 'login', randomUUID()))).message, /password/)
    assert.match((await r.client(sign('Arwen', 'login'))).message, /Already playing/)
    assert.equal((await r.client({ type: 'join', code: PUBLIC_CODE })).type, 'error')
    await r.restart()
    const back = await r.client(sign('ARWEN', 'login'))
    assert.equal(back.id, one.id)
    assert.equal(back.world.players[one.id].name, 'Arwen')
    assert.ok(back.world.time > 0)
  },
)

test(
  'an offline friend request, acceptance, presence and removal survive a server restart',
  { timeout: 15000 },
  async (t) => {
    const r = await world(t)
    const a = await r.client(sign('Runa')),
      b = await r.client(sign('Erik'))
    await b.close()
    a.send({ type: 'friends', action: 'request', name: 'ERIK' })
    const result = await a.take('friends', (m) => m.sent.length)
    assert.equal(result.sent[0].online, false)
    await r.restart()
    const c = await r.client(sign('Erik', 'login'))
    assert.equal((await c.take('friends')).requests[0].name, 'Runa')
    c.send({ type: 'friends', action: 'accept', id: a.id })
    assert.equal((await c.take('friends', (m) => m.friends.length)).friends[0].online, false)
    const d = await r.client(sign('Runa', 'login'))
    assert.equal((await d.take('friends')).friends[0].name, 'Erik')
    await c.take('friends', (m) => m.friends[0]?.online)
    d.send({ type: 'friends', action: 'remove', id: b.id })
    await c.take('friends', (m) => !m.friends.length)
    assert.ok(
      JSON.parse(r.save()).roster.every((e) => !e.profile.friends.length && !e.profile.requests.length),
    )
  },
)

test(
  'clan chat uses membership at send time, sender identity is server-owned and blocking is bilateral',
  { timeout: 15000 },
  async (t) => {
    const r = await world(t)
    const a = await r.client(sign('Runa')),
      b = await r.client(sign('Erik')),
      c = await r.client(sign('Roan'))
    const say = (peer, channel, text) =>
      peer.send({ type: 'chat', channel, text, id: 'someone', name: 'spoof', clan: 'pretend' })
    a.send({ type: 'clan', action: 'create', name: 'North Watch', color: '#114973' })
    await a.take('notice')
    const clan = (await b.take('state', (s) => s.world.players[a.id].clan)).world.players[a.id].clan
    b.send({ type: 'clan', action: 'join', id: clan })
    await b.take('notice')
    say(a, 'clan', 'Inside the keep')
    const m = await b.take('chat')
    assert.equal(m.clan, clan)
    assert.equal(m.name, 'Runa')
    assert.equal(m.id, a.id)
    say(c, 'clan', 'false membership')
    await c.take('socialError')
    b.send({ type: 'clan', action: 'leave' })
    await b.take('notice')
    say(a, 'clan', 'Only Runa')
    say(a, 'world', 'Heading north')
    assert.equal((await c.take('chat')).text, 'Heading north')
    assert.equal((await b.take('chat')).text, 'Heading north')
    c.send({ type: 'friends', action: 'block', id: a.id })
    await c.take('friends', (f) => f.blocked.length)
    say(a, 'world', 'The second bell')
    await b.take('chat', (p) => p.text === 'The second bell')
    say(c, 'world', 'From the east')
    await b.take('chat', (p) => p.text === 'From the east')
    assert.ok(!c.messages.some((p) => p.type === 'chat' && p.id === a.id))
    assert.ok(!a.messages.some((p) => p.type === 'chat' && p.id === c.id))
    a.send({ type: 'friends', action: 'request', id: c.id })
    await a.take('socialError')
    a.send({ type: 'trade', action: 'invite', target: c.id })
    assert.match((await a.take('trade')).message, /unavailable/)
    assert.doesNotMatch(r.save(), /Only Runa|Inside the keep|second bell|Heading north/)
  },
)

test(
  'invalid inputs never start a realm session, private tunnel hosting is isolated',
  { timeout: 10000 },
  async (t) => {
    const r = await world(t)
    assert.equal((await r.client(sign('Mira', 'register', 'short'))).type, 'error')
    assert.equal((await r.client(sign('<script>'))).type, 'error')
    assert.equal((await r.client(sign('Mira'), false)).type, 'error')
    const closed = await world(t, { hostKey: 'local' })
    assert.equal((await closed.client(sign('Tester'))).type, 'error')
  },
)

test(
  'concurrent registration reserves only one spelling and chat limits are enforced',
  { timeout: 10000 },
  async (t) => {
    const r = await world(t)
    const attempts = await Promise.all(['Mage', 'mage'].map((n) => r.client(sign(n))))
    assert.equal(attempts.filter((x) => x.type === 'welcome').length, 1)
    assert.equal(JSON.parse(r.save()).roster.length, 1)
    const p = attempts.find((x) => x.type === 'welcome')
    p.send({ type: 'chat', channel: 'world', text: 'x'.repeat(201) })
    await p.take('socialError')
    for (let i = 0; i < 7; i++) p.send({ type: 'chat', channel: 'world', text: 'hello' + i })
    await p.take('socialError', (m) => m.message.includes('quickly'))
    assert.equal(p.messages.filter((m) => m.type === 'chat').length, 6)
  },
)

test('Peers see appearance changes and signing in restores the saved mage', { timeout: 15000 }, async (t) => {
  const realm = await world(t)
  const a = await realm.client({ ...sign('Adria'), appearance: 'woman' })
  const b = await realm.client({ ...sign('Beren'), appearance: 'invalid' })
  assert.equal(b.world.players[a.id].appearance, 'woman')
  assert.equal(b.world.players[b.id].appearance, 'man')
  a.send({ type: 'input', action: 'appearance:man' })
  await b.take('state', (s) => s.world.players[a.id]?.appearance === 'man')
  b.send({ type: 'input', action: 'appearance:woman' })
  await a.take('state', (s) => s.world.players[b.id]?.appearance === 'woman')
  await realm.restart()
  const back = await realm.client({ ...sign('Beren', 'login'), appearance: 'man' })
  assert.equal(back.world.players[b.id].appearance, 'woman')
})
