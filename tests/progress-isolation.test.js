import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { test } from 'node:test'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { admitCitizens, indexCitizens } from '../src/server/citizens.js'
import { commitProgress, PROGRESS_PAUSE_MS, waitForAdmission } from '../src/server/progress-commit.js'
import { enterParty, partyStore } from '../src/server/party-store.js'

// Hold one real file during its flush. No sleeps, patched game clock or
// network delay. Other files use the normal path, including shutdown saves.
async function fixture(t, publicRealm = false, rosters = false) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-isolation-'))
  const store = partyStore(dir)
  const server = createServer()
  const sockets = []
  const flushing = Promise.withResolvers()
  const release = Promise.withResolvers()
  const attempts = []
  let stop
  t.after(async () => {
    stop?.()
    for (const ws of sockets) ws.terminate()
    release.resolve(true)
    await Promise.allSettled(attempts.map(a => a.promise))
    if (server.listening) server.close()
    rmSync(dir, { recursive: true, force: true })
  })

  function prepare() {
    const room = store.create()
    const { id, hash, token } = enterParty(room, { name: 'Hale' })
    const observer = enterParty(room, { name: 'Runa' })
    const hero = room.world.players[id]
    Object.assign(hero, { hp: 10, level: 4, potions: 3 })
    store.save(room)
    return {
      code: room.code, id, token, observer: observer.token,
      replace() {
        const writer = partyStore(dir)
        const restored = writer.read(room.code)
        restored.accounts.get(hash).hero.potions = 1
        writer.save(restored)
      },
      read: () => store.read(room.code).accounts.get(hash).hero,
    }
  }
  async function prepareRealm() {
    const room = store.realm()
    room.members = new Set()
    indexCitizens(room)
    const account = { name: 'Hale', password: randomUUID(), conduct: true }
    const { id, hash } = await admitCitizens()(room, { ip: '192.0.2.1', ws: { readyState: 1 } },
      { ...account, action: 'register' }, () => true)
    Object.assign(room.world.players[id], { hp: 10, potions: 3 })
    const alternate = { name: 'Runa', password: randomUUID(), conduct: true }
    if (rosters)
      await admitCitizens()(room, { ip: '192.0.2.2', ws: { readyState: 1 } },
        { ...alternate, action: 'register' }, () => true)
    store.save(room)
    return {
      code: room.code, id, account, alternate,
      read: () => store.realm().accounts.get(hash).hero,
    }
  }
  const first = publicRealm ? await prepareRealm() : prepare()
  const second = prepare()
  const commit = store.commitProgress
  store.commitProgress = (room, trace) => {
    const promise = commit(room, trace)
    if (room.code === first.code) attempts.push({ promise, id: room.progressId })
    return promise
  }
  const handle = await open(join(dir, 'probe'), 'wx')
  const proto = Object.getPrototypeOf(handle)
  await handle.close()
  const sync = proto.sync
  let held = false
  t.mock.method(proto, 'sync', async function () {
    if (!held && attempts.length) {
      held = true
      flushing.resolve('pending')
      if (!await release.promise) throw Object.assign(Error('simulated flush failure'), { code: 'EIO' })
    }
    return sync.call(this)
  })
  stop = attachRooms(server, { dataDir: dir, store })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port

  async function connect(party, token = party.token) {
    const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host, perMessageDeflate: false })
    sockets.push(ws)
    await once(ws, 'open')
    const send = data => ws.send(JSON.stringify(data))
    if (!party.account) send({ type: 'join', code: party.code, token })
    else if (token) send({ type: 'resume', ticket: token })
    else send({ ...party.account, type: 'account', action: 'login', stream: 2, reconnect: 1, packed: 1 })
    const welcome = JSON.parse((await once(ws, 'message'))[0])
    if (welcome.type !== 'welcome') return welcome
    const frames = []
    const warning = Promise.withResolvers(), paused = Promise.withResolvers(), changed = Promise.withResolvers()
    ws.on('message', raw => {
      const m = JSON.parse(raw)
      if (m.type === 'notice' && /save failed/i.test(m.message)) warning.resolve()
      if (m.type === 'notice' && /paused/i.test(m.message)) paused.resolve()
      if (m.type !== 'state') return
      const potions = m.hero ? m.hero.potions : m.world.players[party.id]?.potions
      const uses = m.events.filter(e => e.id === party.id && e.type === 'potion').length
      frames.push({ potions, uses, at: performance.now() })
      if (potions === 2 || uses) changed.resolve('published')
    })
    return {
      ws, frames, welcome, changed: changed.promise, warning: warning.promise, paused: paused.promise,
      action: action => send({ type: 'input', action }),
      async nextTick() {
        send({ type: 'input', x: 1, z: 0, seq: 42 })
        for (;;) {
          const m = JSON.parse((await once(ws, 'message'))[0])
          if (m.ack === 42) return m
        }
      },
    }
  }

  const owner = await connect(first)
  const witness = publicRealm ? undefined : await connect(first, first.observer)
  const choices = []
  if (rosters) {
    for (let i = 0; i < 2; i++) {
      const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host, perMessageDeflate: false })
      sockets.push(ws)
      await once(ws, 'open')
      ws.send(JSON.stringify({ type: 'account', ...first.alternate, action: 'login', characters: true, stream: 2 }))
      assert.equal(JSON.parse((await once(ws, 'message'))[0]).type, 'characters')
      choices.push(ws)
    }
  }
  owner.action('potion')
  assert.equal(await Promise.race([flushing.promise, owner.changed]), 'pending',
    'The game must hold the potion until the asynchronous flush succeeds')
  assert.equal(first.read().potions, 3)
  assert.ok(attempts[0].id)
  return { first, second, owner, witness, connect, stop, attempts, host, choices, release: release.resolve }
}

function unpublished(...players) {
  for (const p of players) assert.ok(p.frames.every(f => f.potions === 3 && !f.uses))
}
function publishedOnce(...players) {
  for (const p of players) {
    assert.equal(p.frames.at(-1).potions, 2)
    assert.equal(p.frames.reduce((total, f) => total + f.uses, 0), 1)
  }
}

test('A pending flush withholds the change while another party advances and saves', { timeout: 10000 }, async t => {
  const { first, second, owner, witness, connect, release } = await fixture(t)
  owner.action('talent:0')
  const visitor = await connect(first)
  assert.equal(visitor.type, 'error')
  assert.equal(visitor.reason, 'saving')
  const other = await connect(second)
  other.action('potion')
  await other.changed
  await other.nextTick()
  publishedOnce(other)
  await Promise.all([owner.paused, witness.paused])
  assert.equal(second.read().potions, 2)
  assert.equal(first.read().potions, 3)
  unpublished(owner, witness)
  release(true)
  await Promise.all([owner.changed, witness.changed])
  assert.equal(first.read().potions, 2)
  await Promise.all([owner.nextTick(), witness.nextTick()])
  publishedOnce(owner, witness)
  assert.equal(first.read().talents[0], 0)
})

test('A flush failure retries one frozen result with the original progress ID', { timeout: 12000 }, async t => {
  const { first, owner, witness, release, attempts } = await fixture(t)
  release(false)
  await Promise.all([owner.warning, witness.warning])
  // An action sent during a failed save must not run after the retry.
  assert.ok(owner.welcome.world.players[first.id].points > 0)
  owner.action('talent:0')
  unpublished(owner, witness)
  assert.equal(first.read().potions, 3)
  await Promise.all([owner.changed, witness.changed])
  await Promise.all([owner.nextTick(), witness.nextTick()])
  publishedOnce(owner, witness)
  assert.equal(first.read().potions, 2)
  assert.equal(first.read().talents[0], 0)
  assert.deepEqual(attempts.map(a => a.id), [attempts[0].id, attempts[0].id])
})

test('An owner disconnecting during the flush resumes with the committed balance', { timeout: 10000 }, async t => {
  const { first, owner, witness, release, connect, attempts } = await fixture(t)
  owner.ws.close()
  await once(owner.ws, 'close')
  assert.equal((await connect(first)).reason, 'saving')
  release(true)
  assert.equal(await attempts[0].promise, true)
  await witness.nextTick()
  const back = await connect(first)
  assert.equal(back.welcome.world.players[first.id].potions, 2)
  await back.nextTick()
  assert.ok(back.frames.every(f => !f.uses))
  assert.equal(first.read().potions, 2)
})

test('Shutdown protects an unfinished reward from a late write after restart', { timeout: 10000 }, async t => {
  const { first, stop, release, attempts } = await fixture(t)
  stop()
  assert.equal(first.read().potions, 2)
  first.replace()
  release(true)
  assert.equal(await attempts[0].promise, false)
  assert.equal(first.read().potions, 1)
})

test('Registration on one socket survives a short public save without a second request', { timeout: 10000 }, async t => {
  const { host, first, owner, release } = await fixture(t, true)
  const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host, perMessageDeflate: false })
  t.after(() => ws.terminate())
  await once(ws, 'open')
  const reply = once(ws, 'message').then(([raw]) => JSON.parse(raw))
  ws.send(JSON.stringify({
    type: 'account', action: 'register', name: 'Lark', password: randomUUID(), conduct: true, stream: 2,
  }))
  // The pong is ordered after the account request on this same connection.
  const received = once(ws, 'pong').then(() => 'waiting')
  ws.ping()
  assert.equal(await Promise.race([received, reply]), 'waiting')
  assert.equal(first.read().potions, 3)
  release(true)
  const welcome = await reply
  assert.equal(welcome.type, 'welcome')
  assert.equal(welcome.accountName, 'Lark')
  await owner.changed
  assert.equal(first.read().potions, 2)
  assert.equal(owner.frames.reduce((total, f) => total + f.uses, 0), 1)
})

test('A closed roster cannot take a waiting character away from its replacement', { timeout: 10000 }, async t => {
  const { choices, release } = await fixture(t, true, true)
  const [closed, current] = choices
  for (const ws of choices) {
    const seen = Promise.race([once(ws, 'pong').then(() => true), once(ws, 'message').then(() => false)])
    ws.send(JSON.stringify({ type: 'character', action: 'enter', slot: 0 }))
    ws.ping()
    assert.equal(await seen, true)
  }
  closed.close()
  await once(closed, 'close')
  const reply = once(current, 'message')
  release(true)
  const welcome = JSON.parse((await reply)[0])
  assert.equal(welcome.type, 'welcome')
  assert.equal(welcome.accountName, 'Runa')
})

test('A slow public write refuses the original registration and never replays it on success', { timeout: 10000 }, async t => {
  const { host, owner, release } = await fixture(t, true)
  const name = 'Rook'
  const password = randomUUID()
  const send = async () => {
    const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host, perMessageDeflate: false })
    t.after(() => ws.terminate())
    await once(ws, 'open')
    ws.send(JSON.stringify({ type: 'account', action: 'register', name, password, conduct: true, stream: 2 }))
    return JSON.parse((await once(ws, 'message'))[0])
  }
  assert.equal((await send()).reason, 'saving')
  await owner.paused
  assert.equal((await send()).reason, 'saving')
  release(true)
  await owner.changed
  assert.equal((await send()).accountName, name)
})

test('An admission can wait for one batch only and does not outlive its storage deadline', async () => {
  const room = { members: new Set() }
  const begin = () => {
    const gate = Promise.withResolvers()
    commitProgress(room, [{ type: 'gold' }], () => gate.promise, () => {})
    return gate
  }
  const gate = begin()
  const waits = Array.from({ length: 8 }, () => waitForAdmission(room))
  assert.equal(await waitForAdmission(room), false)
  gate.resolve(true)
  assert.ok((await Promise.all(waits)).every(Boolean))

  const old = begin()
  const stale = waitForAdmission(room)
  room.savingProgress = null // shutdown superseded the old write
  old.resolve(true)
  assert.equal(await stale, false)

  const slow = begin()
  const onTime = waitForAdmission(room)
  room.savingProgress.started -= PROGRESS_PAUSE_MS
  assert.equal(await waitForAdmission(room), false)
  room.savingProgress.paused = true
  slow.resolve(true)
  assert.equal(await onTime, false)

  const failed = begin()
  const blocked = waitForAdmission(room)
  failed.reject(Error('write failed'))
  assert.equal(await blocked, false)
  assert.equal(await waitForAdmission(room), false)
})

test('A public return ticket survives a pending save and rotates once on recovery', { timeout: 10000 }, async t => {
  const { first, owner, connect, release, attempts } = await fixture(t, true)
  const ticket = owner.welcome.ticket
  assert.ok(ticket)
  owner.ws.terminate()
  await once(owner.ws, 'close')
  assert.equal((await connect(first, ticket)).reason, 'saving')
  release(true)
  assert.equal(await attempts[0].promise, true)
  const resumed = await connect(first, ticket)
  assert.equal(resumed.welcome.world.players[first.id].potions, 2)
  assert.ok(resumed.welcome.ticket && resumed.welcome.ticket !== ticket)
  assert.equal((await connect(first, ticket)).type, 'error')
  await resumed.nextTick()
  assert.ok(resumed.frames.every(f => !f.uses))
  assert.equal(first.read().potions, 2)
})

// A manual timing observation on a quiet machine. Ordinary unit checks
// above use explicit release signals and do not depend on frame rate.
if (process.env.VELTHRAIN_REPLAY_FLUSH === '1')
  test('Replay the Ubuntu flush duration in the public room', { timeout: 15000 }, async t => {
    const { first, second, owner, connect, release } = await fixture(t, true)
    const start = performance.now()
    const other = await connect(second)
    other.action('potion')
    await other.changed
    await other.nextTick()
    const privateCommitMs = performance.now() - start
    await owner.paused
    await wait(Math.max(0, Math.ceil(4374 - (performance.now() - start))))
    assert.equal(first.read().potions, 3)
    assert.equal(owner.frames.some(frame => frame.uses || frame.potions === 2), false)
    assert.equal(second.read().potions, 2)
    publishedOnce(other)
    const end = performance.now()
    const times = [start, ...other.frames.map(f => f.at), end]
    const worstGapMs = Math.max(...times.slice(1).map((at, i) => at - times[i]))
    t.diagnostic(JSON.stringify({ heldMs: end - start, privateCommitMs, privateFrames: other.frames.length, worstGapMs }))
    assert.ok(worstGapMs < 1000)
    release(true)
    await owner.changed
    await owner.nextTick()
    assert.equal(first.read().potions, 2)
    assert.equal(owner.frames.reduce((n, f) => n + f.uses, 0), 1)
  })
