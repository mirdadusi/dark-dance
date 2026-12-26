import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { backup } from '../src/server/realm-backup.js'
import { reviewInbox } from '../src/server/review-inbox.js'

const password = randomUUID()
const sign = (name, action = 'register', pass = password) => ({
  type: 'account',
  conduct: true,
  name,
  action,
  password: pass,
})

async function world(t, options = {}, archive) {
  const root = mkdtempSync(join(tmpdir(), 'velthrain-public-'))
  const dataDir = archive ? join(root, 'worlds') : root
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
  t.after(() => {
    if (shutdown) stop()
    rmSync(root, { force: true, recursive: true })
  })
  if (archive) backup('stage', { ...archive, stageDir: root })
  await start()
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
    const result = await take((p) => ['error', 'welcome', 'accountDeleted', 'characters', 'recovery'].includes(p.type))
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
    status: () => http.realmStatus(),
    dataDir,
    save: () => readFileSync(join(dataDir, PUBLIC_CODE + '.dd-world.json'), 'utf8'),
    restart: async () => {
      stop()
      await start()
    },
  }
}
test('A saved roster is in memory when the host starts accepting connections', async t => {
  const r = await world(t)
  const first = await r.client(sign('Sanne'))
  assert.equal(first.type, 'welcome')
  await first.close()
  await r.restart()
  // Only a host that has already restored the roster can recognize Sanne.
  rmSync(join(r.dataDir, PUBLIC_CODE + '.dd-world.json'))
  const back = await r.client(sign('Sanne', 'login'))
  assert.equal(back.type, 'welcome')
  assert.equal(back.id, first.id)
  await back.close()
})

test('A failed public restore protects the save and leaves private parties usable', async t => {
  const r = await world(t)
  writeFileSync(join(r.dataDir, PUBLIC_CODE + '.dd-world.json'), 'incomplete')
  await r.restart()
  assert.equal(r.status().available, false)
  assert.equal((await r.client(sign('Sanne'))).type, 'error')
  const party = await r.client({ type: 'join', name: 'Sanne' })
  assert.equal(party.type, 'welcome')
  await party.close()
  assert.equal(r.save(), 'incomplete')
})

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
    assert.equal(one.capacity, 1000)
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

test('realm conduct is required before registration and filters apply before publication', { timeout: 10000 }, async (t) => {
  const r = await world(t)
  assert.match((await r.client({ ...sign('Flint'), conduct: 'yes' })).message, /conduct/)
  assert.match((await r.client(sign('Send_Nudes'))).message, /different/)
  const a = await r.client(sign('Flint'))
  const b = await r.client(sign('Sable'))
  a.send({ type: 'clan', action: 'create', name: 'Sénd Nudes', color: '#443322' })
  assert.match((await a.take('notice')).message, /different/)
  a.send({ type: 'chat', channel: 'world', text: 'https://spoof.invalid' })
  assert.match((await a.take('socialError')).message, /links/)
  a.send({ type: 'chat', channel: 'world', text: 'To the castle' })
  assert.equal((await b.take('chat')).text, 'To the castle')
  assert.doesNotMatch(r.save(), /spoof|Nudes|To the castle/)
})

test('privacy changes cancel unwanted contact, gate incoming chat and persist across restart', { timeout: 15000 }, async (t) => {
  const r = await world(t)
  const a = await r.client(sign('Flint')), b = await r.client(sign('Sable')), c = await r.client(sign('Fern'))
  assert.deepEqual((await b.take('friends')).privacy, { chat: 'all', invites: 'all' })
  a.send({ type: 'friends', action: 'request', id: b.id })
  await b.take('friends', (m) => m.requests[0]?.id === a.id)
  b.send({ type: 'friends', action: 'accept', id: a.id })
  await a.take('friends', (m) => m.friends[0]?.id === b.id)
  c.send({ type: 'friends', action: 'request', id: b.id })
  await c.take('friends', (m) => m.sent[0]?.id === b.id)
  c.send({ type: 'trade', action: 'invite', target: b.id })
  await b.take('trade', (m) => m.trade)
  b.send({ type: 'privacy', chat: 'friends', invites: 'friends' })
  assert.deepEqual((await b.take('friends', (m) => m.privacy.chat === 'friends')).requests, [])
  assert.equal((await c.take('trade', (m) => !m.trade)).message, 'Mage unavailable.')
  c.send({ type: 'friends', action: 'request', id: b.id })
  assert.match((await c.take('socialError')).message, /unavailable/)
  c.send({ type: 'chat', channel: 'world', text: 'Hidden' })
  await a.take('chat', (m) => m.text === 'Hidden')
  a.send({ type: 'chat', channel: 'world', text: 'Visible' })
  assert.equal((await b.take('chat')).text, 'Visible')
  a.send({ type: 'trade', action: 'invite', target: b.id })
  await b.take('trade', (m) => m.trade?.players.includes(a.id))
  b.send({ type: 'privacy', chat: 'off', invites: 'off' })
  await b.take('friends', (m) => m.privacy.invites === 'off')
  await r.restart()
  const back = await r.client(sign('Sable', 'login'))
  assert.deepEqual((await back.take('friends')).privacy, { chat: 'off', invites: 'off' })
  back.send({ type: 'chat', channel: 'world', text: 'No sending' })
  assert.match((await back.take('socialError')).message, /Enable/)
  back.send({ type: 'privacy', chat: 'all', invites: 'spoof' })
  await back.take('socialError')
  const friend = await r.client(sign('Flint', 'login'))
  friend.send({ type: 'trade', action: 'invite', target: b.id })
  assert.match((await friend.take('trade')).message, /unavailable/)
})

test('only delivered chat is reportable and private owner actions affect live and future sessions', { timeout: 20000 }, async (t) => {
  const r = await world(t)
  const admin = (...args) => execFileSync(process.execPath, ['src/server/moderate.js', ...args], {
    env: { ...process.env, VELTHRAIN_DATA_DIR: r.dataDir }, encoding: 'utf8',
  })
  const a = await r.client(sign('Caster')), b = await r.client(sign('Healer')), c = await r.client(sign('Bard'))
  a.send({ type: 'clan', action: 'create', name: 'North Watch', color: '#114973' })
  const clan = (await a.take('state', (s) => s.hero.clan)).hero.clan
  b.send({ type: 'clan', action: 'join', id: clan })
  await b.take('notice')
  a.send({ type: 'chat', channel: 'clan', text: 'Message for my clan', messageId: 'spoof' })
  const { messageId } = await b.take('chat')
  assert.match(messageId, /^[a-f0-9]{24}$/)
  const packet = { type: 'report', id: a.id, reason: 'harassment', messageId, text: 'forged' }
  c.send(packet)
  assert.match((await c.take('socialError')).message, /no longer/)
  b.send({ ...packet, id: c.id })
  await b.take('socialError')
  assert.doesNotMatch(r.save(), /Message for my clan|forged evidence/)
  b.send(packet)
  await b.take('reported')
  b.send(packet)
  assert.match((await b.take('socialError')).message, /Already/)
  const saved = JSON.parse(r.save())
  assert.equal(saved.reports.length, 1)
  assert.equal(saved.reports[0].message.text, 'Message for my clan')
  assert.equal(saved.reports[0].message.channel, 'clan')
  assert.equal(saved.reports[0].reporter, b.id)
  assert.doesNotMatch(JSON.stringify((await c.take('state'))), /reports|reportTimes|Message for my clan/)
  await r.restart()
  const list = admin('list')
  assert.doesNotMatch(list, /verifier|salt|password|Healer|Bard/)
  const [report] = JSON.parse(list).cases
  assert.equal(report.target, a.id)
  const caster = await r.client(sign('Caster', 'login'))
  admin('mute', report.id)
  await caster.take('notice', (m) => m.message.includes('muted'))
  caster.send({ type: 'chat', channel: 'world', text: 'Silenced' })
  assert.match((await caster.take('socialError')).message, /muted/)
  assert.doesNotMatch(r.save(), /Message for my clan/)
  const player = await r.client(sign('Bard', 'login'))
  player.send({ type: 'report', id: a.id, reason: 'cheating' })
  await player.take('reported')
  admin('suspend', JSON.parse(admin('list')).cases[0].id)
  assert.match((await caster.take('error')).message, /suspended/)
  await r.restart()
  assert.match((await r.client(sign('Caster', 'login'))).message, /suspended/)
  assert.equal((await r.client(sign('Caster', 'delete'))).type, 'accountDeleted')
  assert.deepEqual(JSON.parse(admin('list')), { cases: [], active: [] })
})

test('password-confirmed deletion removes linked data atomically, through the last account', { timeout: 18000 }, async (t) => {
  const r = await world(t)
  const a = await r.client(sign('Elm')), b = await r.client(sign('Willow'))
  a.send({ type: 'clan', action: 'create', name: 'Last Watch', color: '#484848' })
  await a.take('notice')
  a.send({ type: 'market', action: 'open' })
  const { nonce } = await a.take('market')
  a.send({ type: 'market', action: 'list', nonce, slot: 'potion', tier: 0, count: 1, rank: 0, price: 8 })
  await a.take('market', (m) => m.complete === 'list')
  a.send({ type: 'friends', action: 'request', id: b.id })
  await b.take('friends', (m) => m.requests.length)
  b.send({ type: 'chat', channel: 'world', text: 'Evidence' })
  const { messageId } = await a.take('chat')
  a.send({ type: 'report', id: b.id, reason: 'spam', messageId })
  await a.take('reported')
  b.send({ type: 'report', id: a.id, reason: 'other' })
  await b.take('reported')
  a.send({ type: 'deleteAccount', password: randomUUID() })
  assert.match((await a.take('socialError')).message, /password/)
  assert.equal((await r.client(sign('Elm', 'delete', randomUUID()))).type, 'error')
  const before = JSON.parse(r.save())
  assert.equal(before.reports.length, 2)
  assert.equal(before.market.lots.length, 1)
  // The target cannot be supplied by a signed-in client.
  a.send({ type: 'deleteAccount', password, name: 'Willow', id: b.id })
  a.send({ type: 'input', x: 1 })
  await a.take('accountDeleted')
  assert.equal((await b.take('forget')).id, a.id)
  await b.take('friends', (m) => !m.requests.length)
  const after = JSON.parse(r.save())
  assert.equal(after.roster[0].hero.id, b.id)
  assert.equal(after.market.lots.length, 0)
  assert.equal(after.reports, undefined)
  assert.equal(after.roster[0].profile.requests.length, 0)
  assert.deepEqual(after.snapshot.world.clans, {})
  assert.ok(!r.save().includes(a.id) && !r.save().includes('Evidence'))
  assert.ok(!r.save().includes(before.roster[0].profile.verifier))
  assert.equal((await r.client(sign('Elm', 'login'))).type, 'error')
  assert.equal((await r.client(sign('Willow', 'delete'))).type, 'accountDeleted')
  await b.take('accountDeleted')
  assert.deepEqual(JSON.parse(r.save()).roster, [])
  await r.restart()
  assert.equal((await r.client(sign('Willow', 'login'))).type, 'error')
  const reused = await r.client(sign('Willow'))
  assert.equal(reused.type, 'welcome')
  assert.notEqual(reused.id, b.id)
})

test('public capacity controls concurrent play independently of saved accounts', async (t) => {
  for (const capacity of [NaN, 0, 2.5, 1001])
    assert.throws(() => attachRooms(createServer(), { capacity }), /VELTHRAIN_REALM_SIZE/)
  const r = await world(t, { capacity: 1 })
  assert.deepEqual(r.status(), { available: true, online: 0, capacity: 1 })
  const first = await r.client(sign('Vilma'))
  assert.equal(first.capacity, 1)
  assert.equal(r.status().online, 1)
  assert.match((await r.client(sign('Rodan'))).message, /full/)
  await first.close()
  const second = await r.client(sign('Rodan'))
  assert.equal(second.capacity, 1)
  await second.close()
  await r.restart()
  assert.equal((await r.client(sign('Vilma', 'login'))).id, first.id)
  assert.match((await r.client(sign('Rodan', 'login'))).message, /full/)
})

const roster = (name, pass) => ({ ...sign(name, 'login', pass), characters: true })
const createCharacter = (name) => ({ type: 'character', action: 'create', name })
const enterCharacter = (slot) => ({ type: 'character', action: 'enter', slot })

test('one-use public recovery survives a restart and invalidates a waiting roster without joining the realm', async t => {
  const r = await world(t, { capacity: 1 })
  const player = await r.client(sign('Opal'))
  const issue = sign('Opal', 'issueRecovery')
  assert.equal((await r.client(issue)).type, 'error')
  await player.close()
  assert.equal((await r.client(issue, false)).type, 'error')
  const waiting = await r.client(roster('Opal'))
  const unrelated = await r.client(sign('Cedar'))
  const ticket = await r.client(issue)
  assert.equal(ticket.type, 'recovery')
  assert.equal(ticket.reset, false)
  assert.equal(ticket.hash, undefined)
  assert.equal(ticket.profile, undefined)
  assert.equal(r.status().online, 1)
  const newPassword = randomUUID()
  const reset = { ...sign('OPAL', 'resetPassword', newPassword), recoveryCode: ticket.code }
  const rotated = await r.client(reset)
  assert.equal(rotated.type, 'recovery')
  assert.equal(rotated.reset, true)
  assert.equal((await waiting.take('error')).message, 'Sign in again.')
  assert.equal(r.status().online, 1)
  await unrelated.close()
  await r.restart()
  assert.equal((await r.client(reset)).type, 'error')
  assert.equal((await r.client(roster('Opal'))).type, 'error')
  const returned = await r.client(sign('Opal', 'login', newPassword))
  assert.equal(returned.id, player.id)
  const save = r.save()
  for (const secret of [ticket.code, rotated.code, password, newPassword]) {
    assert.ok(!save.includes(secret))
    assert.ok(!save.includes(secret.replaceAll('-', '').toLowerCase()))
  }
})

test('a staged restore keeps privacy and suspension through recovery and permits deletion after restart', { timeout: 20000 }, async t => {
  const source = await world(t)
  const mage = await source.client(sign('Mora'))
  const witness = await source.client(sign('Lark'))
  const privacy = { chat: 'off', invites: 'friends' }
  mage.send({ type: 'privacy', ...privacy })
  await mage.take('friends', m => m.privacy.chat === 'off')
  mage.send({ type: 'report', id: witness.id, reason: 'other' })
  await mage.take('reported')
  witness.send({ type: 'report', id: mage.id, reason: 'cheating' })
  await witness.take('reported')
  const decision = JSON.parse(source.save()).reports.find(r => r.target === mage.id)
  reviewInbox(source.dataDir).queue('suspend', decision.id)
  assert.match((await mage.take('error')).message, /suspended/)
  await witness.close()
  const issued = await source.client(sign('Mora', 'issueRecovery'))
  assert.equal(issued.type, 'recovery')
  const profile = host => JSON.parse(host.save()).roster.find(row => row.hero.id === mage.id).profile
  const { suspendedUntil } = profile(source)
  assert.ok(suspendedUntil > Date.now())

  const backupDir = mkdtempSync(join(tmpdir(), 'velthrain-archive-'))
  t.after(() => rmSync(backupDir, { force: true, recursive: true }))
  const dirs = { dataDir: source.dataDir, backupDir }
  const { snapshot } = backup('create', dirs)
  const staged = await world(t, {}, { ...dirs, snapshot })
  const replacement = randomUUID()
  const reset = { ...sign('Mora', 'resetPassword', replacement), recoveryCode: issued.code }
  assert.equal((await staged.client(reset)).reset, true)
  await staged.restart()
  assert.equal((await staged.client(reset)).type, 'error')
  assert.match((await staged.client(sign('Mora', 'login', replacement))).message, /suspended/)
  assert.deepEqual(profile(staged).privacy, privacy)
  assert.equal(profile(staged).suspendedUntil, suspendedUntil)
  assert.equal(JSON.parse(staged.save()).reports.length, 1)
  assert.equal((await staged.client(sign('Mora', 'delete'))).type, 'error')
  assert.equal((await staged.client(sign('Mora', 'delete', replacement))).type, 'accountDeleted')

  await staged.restart()
  assert.equal((await staged.client(sign('Mora', 'login', replacement))).type, 'error')
  assert.equal((await staged.client(sign('Lark', 'login'))).id, witness.id)
  assert.equal(JSON.parse(staged.save()).reports, undefined)
  assert.ok(!staged.save().includes(mage.id))
  assert.equal(backup('verify', { backupDir, snapshot }).verified, true)
})

test('character selection requires proof, reserves no capacity, and rejects concurrent or stale sessions', async (t) => {
  const r = await world(t, { capacity: 1 })
  const a = await r.client(sign('Opal'))
  await a.close()
  assert.equal((await r.client(enterCharacter(0))).type, 'error')
  assert.equal((await r.client(roster('Opal', randomUUID()))).type, 'error')
  const first = await r.client(roster('Opal'))
  const other = await r.client(roster('OPAL'))
  assert.equal(first.type, 'characters')
  assert.equal(r.status().online, 0)
  assert.equal(first.active, 0)
  assert.equal(first.characters.length, 1)
  assert.doesNotMatch(JSON.stringify(first.characters), /profile|hash|gold|verifier|id"|drops/)
  first.send(enterCharacter('0'))
  assert.match((await first.take('characters')).message, /existing/)
  first.send(createCharacter('OpAl'))
  assert.match((await first.take('characters')).message, /taken/)
  first.send(createCharacter('Send_Nudes'))
  assert.match((await first.take('characters')).message, /different/)
  first.send({ ...createCharacter('Pearl'), slot: 0, gold: 900, level: 99, dwarf: true })
  const next = await first.take('welcome')
  assert.equal(next.accountName, 'Opal')
  assert.equal(next.id, a.id)
  assert.equal(next.characterSlot, 1)
  const p = next.world.players[next.id]
  assert.deepEqual([p.gold, p.level, p.dwarf], [25, 1, true])
  other.send(enterCharacter(0))
  assert.match((await other.take('error')).message, /Already playing/)
  await first.close()
  assert.equal((await r.client(roster('Pearl'))).type, 'error')
  assert.match((await r.client(sign('pearl'))).message, /taken/)
  const waiting = await r.client(roster('Opal'))
  const stranger = await r.client(sign('Quartz'))
  waiting.send(enterCharacter(0))
  assert.match((await waiting.take('error')).message, /full/)
  await stranger.close()
  await r.restart()
  const stale = await r.client(roster('Opal'))
  assert.equal((await r.client(sign('Opal', 'delete'))).type, 'accountDeleted')
  const replacement = await r.client(sign('Opal'))
  assert.notEqual(replacement.id, a.id)
  assert.equal((await stale.take('accountDeleted')).type, 'accountDeleted')
})

test('market sales pay only the posting mage, while login, clan and deletion span character slots', async (t) => {
  const r = await world(t)
  const first = await r.client(sign('Larch'))
  first.send({ type: 'clan', action: 'create', name: 'Wardens', color: '#765432' })
  await first.take('notice')
  first.send({ type: 'market', action: 'open' })
  const market = await first.take('market')
  const listing = { type: 'market', action: 'list', slot: 'potion', tier: 0, count: 1, rank: 0, price: 8 }
  first.send({ ...listing, nonce: market.nonce, sellerSlot: 1 })
  const {
    listings: [lot],
  } = await first.take('market', (m) => m.complete === 'list')
  await first.close()
  const second = await r.client(roster('Larch'))
  second.send({ ...createCharacter('Cedar'), darkElf: true, appearance: 'woman' })
  const { world: w } = await second.take('welcome')
  assert.ok(w.players[first.id].clan)
  assert.equal(w.players[first.id].potions, 3)
  second.send({ type: 'market', action: 'open' })
  const own = await second.take('market')
  assert.deepEqual(own.listings, [])
  assert.equal(own.accountSpaces, 1)
  second.send({ type: 'market', action: 'cancel', nonce: own.nonce, id: lot.id })
  assert.match((await second.take('market')).message, /unavailable/)
  second.send({ type: 'market', action: 'buy', nonce: own.nonce, id: lot.id, price: 8 })
  assert.match((await second.take('market')).message, /own listing/)
  const buyer = await r.client(sign('Aspen'))
  assert.equal(buyer.world.players[first.id].name, 'Cedar')
  assert.doesNotMatch(JSON.stringify(buyer.world), /Larch|bench|accountName/)
  buyer.send({ type: 'market', action: 'open' })
  const board = await buyer.take('market')
  assert.equal(board.listings[0].seller, 'Larch')
  buyer.send({ type: 'market', action: 'buy', nonce: board.nonce, id: lot.id, price: 8 })
  await buyer.take('market', (m) => m.complete === 'buy')
  const update = await second.take('market')
  assert.deepEqual(update.sales, [])
  assert.equal(update.sold, undefined)
  second.send({ ...listing, nonce: own.nonce, sellerSlot: 0 })
  await second.take('market', (m) => m.complete === 'list')
  await r.restart()
  const resumed = await r.client({ ...sign('LARCH', 'login'), characters: false })
  assert.equal(resumed.accountName, 'Larch')
  assert.equal(resumed.characterSlot, 1)
  const alt = resumed.world.players[first.id]
  assert.deepEqual(
    [alt.name, alt.appearance, alt.darkElf, alt.gold, alt.potions],
    ['Cedar', 'woman', true, 25, 2],
  )
  await resumed.close()
  // Legacy bundles use self.name as the next username.
  const legacy = await r.client(sign('Larch', 'login'))
  assert.equal(legacy.world.players[first.id].name, 'Larch')
  await legacy.close()
  const back = await r.client(roster('Larch'))
  assert.deepEqual(
    back.characters.map((m) => m.name),
    ['Larch', 'Cedar'],
  )
  back.send(enterCharacter(0))
  const p = (await back.take('welcome')).world.players[first.id]
  assert.deepEqual([p.name, p.gold, p.potions], ['Larch', 33, 2])
  back.send({ type: 'market', action: 'open' })
  const history = await back.take('market')
  assert.equal(history.sales[0].price, 8)
  assert.deepEqual(history.listings, [])
  await back.close()
  const erase = await r.client(roster('Larch'))
  erase.send(enterCharacter(1))
  await erase.take('welcome')
  erase.send({ type: 'deleteAccount', password })
  await erase.take('accountDeleted')
  assert.doesNotMatch(r.save(), /Larch|Cedar|Wardens/)
  assert.deepEqual(JSON.parse(r.save()).market, { lots: [], sales: [] })
  assert.equal((await r.client(sign('Cedar'))).type, 'welcome')
})

test('a compact crypt arrival stays out of legacy welcomes and original map patches', { timeout: 15000 }, async t => {
  const r = await world(t)
  const old = await r.client({ ...sign('Road'), stream: 1 })
  const mage = await r.client({ ...sign('Garden'), stream: 2, packed: 1 })
  await old.take('state', m => m.patch?.players.includes(mage.id))
  mage.send({ type: 'input', action: 'travel:5' })
  mage.send({ type: 'input', action: 'enter:2' })
  const inside = await mage.take('state', m => m.hero.x > 344)
  assert.equal(inside.patch.v, 2)
  const road = await old.take('state', m => m.world?.entered[2])
  assert.deepEqual(Object.keys(road.world.players), [old.id])
  assert.ok(!road.world.enemies.some(e => e.dungeon === 0))
  const later = await r.client(sign('Seer'))
  assert.equal(later.type, 'welcome')
  assert.equal(later.world.online, 3)
  assert.ok(!later.world.players[mage.id])
  assert.ok(!later.world.enemies.some(e => e.dungeon === 0))
  await later.close()
  mage.send({ type: 'input', action: 'exit' })
  const back = await old.take('state', m => m.world?.players[mage.id])
  assert.equal(back.world.players[mage.id].name, 'Garden')
  assert.ok(!('gold' in back.world.players[mage.id]))
  const next = await old.take('state', m => m.patch?.players.includes(mage.id))
  assert.equal(next.patch.world.online, 2)
  await Promise.all([old.close(), mage.close()])
})
