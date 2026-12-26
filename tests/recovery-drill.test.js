import assert from 'node:assert/strict'
import { execFileSync, fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'
import { emptyOffer } from '../src/core/barter.js'
import { reconnect } from '../src/net/reconnect.js'
import { partyStore } from '../src/server/party-store.js'
import { backup } from '../src/server/realm-backup.js'

const game = fileURLToPath(new URL('../', import.meta.url))
const drill = process.env.VELTHRAIN_RECOVERY_DRILL === '1'
const retention = process.env.VELTHRAIN_SESSION_DRILL === '1'
const account = (name, action, password) =>
  ({ name, action, password, type: 'account', stream: 2, packed: 1, reconnect: 1, conduct: true })

// The full exercise requires local Git history. Normal test runs, including
// shallow checkouts, still verify two distinct generations of the candidate.
function previousRelease(root, revision = '8fcfd1583c40f77cedc9a414aea2dd9903ca8b7b') {
  const dir = join(root, 'release')
  mkdirSync(dir, { mode: 0o700 })
  const archive = execFileSync('git', ['archive', revision, 'src', 'package.json'], {
    cwd: game, maxBuffer: 8 << 20,
  })
  execFileSync('tar', ['-xf', '-', '-C', dir], { input: archive })
  symlinkSync(join(game, 'node_modules'), join(dir, 'node_modules'), 'dir')
  return dir
}

function generation(release, dataDir, backupDir) {
  const run = (...args) => JSON.parse(execFileSync(process.execPath, [
    'src/server/realm-backup.js', ...args, '--backup-dir', backupDir,
  ], { cwd: release }))
  const { snapshot } = run('create', '--data-dir', dataDir)
  const source = join(backupDir, snapshot)
  const info = JSON.parse(readFileSync(join(source, 'manifest.json')))
  function verify() {
    assert.deepEqual(run('verify', '--snapshot', snapshot), { snapshot, worlds: 2, verified: true })
  }
  return {
    release, verify, snapshot, version: info.gameVersion,
    stage(name) {
      const target = join(backupDir, '..', name)
      mkdirSync(target, { mode: 0o700 })
      const result = JSON.parse(execFileSync(process.execPath, [
        'src/server/realm-backup.js', 'stage', '--backup-dir', backupDir,
        '--snapshot', snapshot, '--stage-dir', target,
      ], { cwd: game }))
      assert.deepEqual(result, { snapshot, worlds: 2, verified: true, staged: true })
      return join(target, 'worlds')
    },
    copy(name) {
      verify()
      const target = join(backupDir, '..', name)
      mkdirSync(target, { mode: 0o700 })
      for (const file of info.files) copyFileSync(join(source, file.name), join(target, file.name))
      return target
    },
  }
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'velthrain-drill-'))
  const running = new Set()
  t.after(async () => {
    await Promise.all([...running].map(async child => {
      const ended = once(child, 'exit')
      child.kill('SIGKILL')
      await ended
    }))
    rmSync(root, { recursive: true, force: true })
  })
  return { root, launch: (release, dir) => host(running, release, dir) }
}

async function host(running, release, dataDir) {
  const child = fork(new URL('fixtures/recovery-host.mjs', import.meta.url), [dataDir], {
    cwd: release, ...(retention ? { execArgv: ['--expose-gc'] } : {}),
  })
  running.add(child)
  child.once('exit', () => running.delete(child))
  const [addr] = await once(child, 'message', { signal: AbortSignal.timeout(8000) })
  const url = 'ws://' + addr + '/party?stream=2'
  // Give each simulated device a distinct address at the trusted loopback
  // boundary. Keep all normal account, proof and connection limits active.
  function dial(i) {
    const ws = new WebSocket(url, {
      origin: 'http://' + addr, headers: { 'x-real-ip': '192.0.2.' + (i + 1) },
      perMessageDeflate: false,
    })
    ws.on('error', () => ws.terminate())
    return ws
  }
  async function join(data, i = 0) {
    const ws = dial(i)
    await once(ws, 'open')
    return { ws, reply: await exchange(ws, data, () => true) }
  }
  return {
    async observe() {
      const reply = once(child, 'message', { signal: AbortSignal.timeout(4000) })
      child.send('sessions')
      return (await reply)[0]
    },
    async enter(data, i) {
      const { ws, reply } = await join(data, i)
      return character(ws, reply)
    },
    async account(data, expected) {
      const { ws, reply } = await join(data)
      assert.equal(reply.type, expected)
      ws.close()
      return reply
    },
    async reject(data) {
      const { reply } = await join(data)
      assert.equal(reply.type, 'error')
      assert.match(reply.message, /Sign in again/)
      assert.equal(reply.reason, undefined, 'an old ticket must be invalid, even while the new socket is busy')
    },
    async returnOnce(ticket, i) {
      const { ws, event } = await new Promise((resolve, reject) => {
        reconnect(url, { type: 'resume', ticket }, (ws, event) => resolve({ ws, event }),
          () => reject(Error('Return failed for client ' + i)), () => dial(i))
      })
      return character(ws, JSON.parse(event.data))
    },
    async stop() {
      const ended = once(child, 'exit')
      child.disconnect()
      assert.deepEqual(await ended, [0, null])
    },
    async crash() {
      const ended = once(child, 'exit')
      child.kill('SIGKILL')
      assert.deepEqual(await ended, [null, 'SIGKILL'])
    },
  }
}

function character(ws, m) {
  assert.equal(m.type, 'welcome', m.message)
  const { name, gold, potions } = m.world.players[m.id]
  return { ws, name, gold, potions, id: m.id, slot: m.characterSlot, ticket: m.ticket, code: m.code, token: m.token }
}
const identity = p => [p.id, p.name, p.slot, p.gold, p.potions]

async function exchange(ws, data, match) {
  // Listen before sending and consume unrelated notifications. Do not retain
  // full gameplay frames while slower clients are still authenticating.
  const done = Promise.withResolvers()
  const closed = () => done.reject(Error('Lost socket before its reply'))
  function read(raw) {
    const packet = JSON.parse(raw)
    if (match(packet)) done.resolve(packet)
    else if (packet.type === 'error') done.reject(Error(packet.message))
  }
  ws.on('message', read).on('close', closed)
  try {
    if (data) ws.send(JSON.stringify(data))
    return await done.promise
  } finally {
    ws.off('message', read).off('close', closed)
  }
}

async function market(player, action, data = {}) {
  const send = request => exchange(player.ws, { type: 'market', ...request }, m => m.type === 'market')
  const board = await send({ action: 'open' })
  return action === 'open' ? board : send({ action, nonce: board.nonce, ...data })
}

test('Recover a pre-sale backup, rehearse rollback and restore the settled market on independent hosts',
  { timeout: 30000 }, async t => {
    const { root, launch } = fixture(t)
    const previous = drill ? previousRelease(root) : game
    const backups = join(root, 'backups')
    mkdirSync(backups, { mode: 0o700 })
    const before = join(root, 'before')
    const original = await launch(previous, before)
    const sellKey = randomUUID(), buyKey = randomUUID()
    const seller = await original.enter(account('Imani', 'register', sellKey))
    const buyer = await original.enter(account('Nori', 'register', buyKey))
    const party = await original.enter({ type: 'join', name: 'Fenn' })
    assert.ok(buyer.ticket && party.token)
    const lot = { slot: 'potion', tier: 0, rank: 0, count: 1, price: 7 }
    const offer = await market(seller, 'list', lot)
    assert.equal(offer.complete, 'list')
    await original.stop()

    const old = generation(previous, before, backups)
    const after = old.copy('upgrade')
    const candidate = await launch(game, after)
    await candidate.reject({ type: 'resume', ticket: buyer.ticket })
    const visit = await candidate.enter(account('Nori', 'login', buyKey))
    assert.equal(visit.id, buyer.id)
    const returnParty = { type: 'join', code: party.code, token: party.token }
    assert.equal((await candidate.enter(returnParty)).id, party.id)
    const purchase = await market(visit, 'buy', { id: offer.listings[0].id, price: lot.price })
    assert.equal(purchase.complete, 'buy')
    await candidate.stop()
    const current = generation(game, after, backups)

    // Never open a backup or the original save with a writable host. Both
    // candidate and old release must retain their own independent recovery point.
    for (const [source, sold] of [[old, false], [current, true]]) {
      const restored = await launch(source.release, source.copy(sold ? 'restore' : 'rollback'))
      const a = await restored.enter(account('Imani', 'login', sellKey))
      const b = await restored.enter(account('Nori', 'login', buyKey))
      assert.deepEqual([a.id, a.gold, a.potions], [seller.id, sold ? 32 : 25, 2])
      assert.deepEqual([b.id, b.gold, b.potions], [buyer.id, sold ? 18 : 25, sold ? 4 : 3])
      assert.equal((await restored.enter(returnParty)).id, party.id)
      const board = await market(a, 'open')
      assert.deepEqual(board.listings.map(row => row.id), sold ? [] : [offer.listings[0].id])
      assert.deepEqual(board.sales.map(row => row.price), sold ? [lot.price] : [])
      await restored.stop()
    }
    old.verify()
    current.verify()
    t.diagnostic('Verified both generations and both recovery paths, ' + old.version + ' → ' + current.version)
  })

test('Simultaneous public socket loss rotates every ticket and preserves each character',
  { timeout: drill || retention ? 120000 : 30000 }, async t => {
    const { root, launch } = fixture(t)
    const dir = join(root, 'realm')
    const count = drill || retention ? 200 : 4
    const server = await launch(game, dir)
    const active = []
    // The host accepts at most three simultaneous password derivations.
    for (let i = 0; i < count; i += 3) {
      const group = Array.from({ length: Math.min(3, count - i) }, (_, n) =>
        server.enter(account('Rider' + (i + n), 'register', randomUUID()), i + n))
      active.push(...await Promise.all(group))
    }
    assert.equal(new Set(active.map(p => p.id)).size, count)
    const tickets = new Set(active.map(p => p.ticket))
    assert.equal(tickets.size, count)
    const start = performance.now()
    for (const p of active) p.ws.terminate()
    const resumed = await Promise.all(active.map(async (prior, i) => {
      const peer = await server.returnOnce(prior.ticket, i)
      assert.deepEqual(identity(peer), identity(prior))
      assert.ok(peer.ticket && !tickets.has(peer.ticket))
      const seq = 500 + i
      await exchange(peer.ws, { type: 'input', seq, x: 1, z: 0 }, m => m.type === 'state' && m.ack === seq)
      return peer
    }))
    const duration = Math.round(performance.now() - start)
    assert.equal(new Set(resumed.map(p => p.ticket)).size, count)
    await server.reject({ type: 'resume', ticket: active[0].ticket })
    assert.ok(resumed.every(({ ws }) => ws.readyState === WebSocket.OPEN))
    if (retention) {
      // The control observes the same connected objects twice. Subsequent
      // snapshots compare each generation with its immediate predecessor.
      const baseline = await server.observe()
      const control = await server.observe()
      assert.equal(control.peers, count)
      assert.equal(control.retained, count * 4)
      let current = resumed
      for (let wave = 1; wave <= 10; wave++) {
        for (const p of current) p.ws.terminate()
        current = await Promise.all(current.map(async (prior, i) => {
          const peer = await server.returnOnce(prior.ticket, i)
          assert.deepEqual(identity(peer), identity(prior))
          const seq = wave * 1000 + i
          await exchange(peer.ws, { type: 'input', seq, x: 0, z: 0 }, m => m.type === 'state' && m.ack === seq)
          return peer
        }))
        const sample = await server.observe()
        t.diagnostic(JSON.stringify({ wave, ...sample }))
        assert.equal(sample.peers, count)
        assert.equal(sample.tracked, count * 4)
        assert.equal(sample.retained, 0)
        assert.equal(sample.listeners, baseline.listeners)
      }
    }
    await server.stop()
    const saved = partyStore(dir).realm()
    assert.equal(saved.accounts.size, count)
    const records = new Map([...saved.accounts.values()].map(({ hero }) => [hero.id, hero]))
    for (const peer of resumed) {
      const hero = records.get(peer.id)
      assert.deepEqual([hero.name, hero.gold, hero.potions], [peer.name, peer.gold, peer.potions])
    }
    t.diagnostic(count + ' sockets returned and acknowledged fresh input within ' + duration + ' ms of the cut')
  })

async function directTrade(seller, buyer) {
  let session
  async function send(peer, action, values) {
    // Both peers get each revision. Drain both before issuing the next
    // command so a delayed invitation cannot masquerade as an acceptance.
    const watch = ws => exchange(ws, null, m => m.type === 'trade')
    const pair = Promise.all([watch(seller.ws), watch(buyer.ws)])
    peer.ws.send(JSON.stringify({ type: 'trade', action, rev: session?.rev, id: session?.id, ...values }))
    const [left, right] = await pair
    assert.equal(left.trade?.id, right.trade?.id)
    assert.equal(left.trade?.rev, right.trade?.rev)
    assert.deepEqual(left.trade?.ready, right.trade?.ready)
    assert.equal(left.complete, right.complete)
    session = left.trade
    assert.ok(session || left.complete, left.message)
    return left.complete
  }
  await send(seller, 'invite', { target: buyer.id })
  await send(buyer, 'accept')
  await send(seller, 'offer', { offer: { ...emptyOffer(), potions: 1 } })
  await send(buyer, 'offer', { offer: { ...emptyOffer(), gold: 3 } })
  await send(seller, 'confirm')
  assert.equal(await send(buyer, 'confirm'), true)
}

// Full history is optional on CI. Exercise each retained baseline with its own
// worlds and backup directory so a later run cannot reuse an earlier snapshot.
const baselines = process.env.VELTHRAIN_UPGRADE_DRILL === '1' ? [
  ['0.35.0', '041e053a645074335da0b73bd1c0ab33cbe2eb2e'],
  ['0.36.0', 'a80fed5676027bac47e1fad9b0c5dedbc466f7cc'],
  ['0.37.1', '7c7dfe1de8e41fbba83aa76da6908726d2fada69'],
] : [['candidate', null]]

for (const [label, revision] of baselines)
  test('A failed upgrade from ' + label + ' rolls back before admission and a later crash keeps deletion, rotation and trades',
  { timeout: 30000 }, async t => {
    const { root, launch } = fixture(t)
    const previous = revision ? previousRelease(root, revision) : game
    const backups = join(root, 'backups')
    mkdirSync(backups, { mode: 0o700 })
    const before = join(root, 'before')
    const original = await launch(previous, before)
    const sellerKey = randomUUID(), buyerKey = randomUUID(), retireKey = randomUUID(), newKey = randomUUID()
    const seller = await original.enter(account('Imani', 'register', sellerKey))
    const buyer = await original.enter(account('Nori', 'register', buyerKey))
    const retire = await original.enter(account('Fenn', 'register', retireKey))
    const party = await original.enter({ type: 'join', name: 'Sage' })
    const token = { type: 'join', code: party.code, token: party.token }
    const lot = { slot: 'potion', tier: 0, rank: 0, count: 1, price: 7 }
    const listed = await market(seller, 'list', lot)
    assert.equal(listed.complete, 'list')
    await original.stop()
    const old = generation(previous, before, backups)
    if (revision) assert.equal(old.version, label)

    // Start the candidate on a disposable copy. Lose the process during
    // preflight with admission still closed to everyone except the test.
    const interrupted = await launch(game, old.stage('interrupted'))
    assert.equal((await interrupted.enter(token)).id, party.id)
    const start = performance.now()
    await interrupted.crash()
    const rollback = await launch(previous, old.stage('rollback'))
    const restored = await rollback.enter(account('Imani', 'login', sellerKey))
    assert.deepEqual([restored.id, restored.gold, restored.potions], [seller.id, 25, 2])
    assert.equal((await market(restored, 'open')).listings[0].id, listed.listings[0].id)
    assert.equal((await rollback.enter(token)).id, party.id)
    const rollbackMs = Math.round(performance.now() - start)
    await rollback.stop()

    // A real deletion, new credentials and two transfers invalidate the
    // older recovery point, even when its manifest remains valid.
    const working = old.stage('candidate')
    const candidate = await launch(game, working)
    await candidate.account(account('Fenn', 'delete', retireKey), 'accountDeleted')
    const issued = await candidate.account(account('Imani', 'issueRecovery', sellerKey), 'recovery')
    const reset = { ...account('Imani', 'resetPassword', newKey), recoveryCode: issued.code }
    assert.equal((await candidate.account(reset, 'recovery')).reset, true)
    const b = await candidate.enter(account('Nori', 'login', buyerKey))
    assert.equal((await market(b, 'buy', { id: listed.listings[0].id, price: lot.price })).complete, 'buy')
    const a = await candidate.enter(account('Imani', 'login', newKey))
    await directTrade(a, b)
    const cut = performance.now()
    await candidate.crash()
    const current = generation(game, working, backups)
    assert.equal(current.version, JSON.parse(readFileSync(join(game, 'package.json'))).version)
    const backupMs = Math.round(performance.now() - cut)
    const rejected = join(root, 'rejected')
    mkdirSync(rejected, { mode: 0o700 })
    assert.throws(() => backup('stage', {
      snapshot: old.snapshot, backupDir: backups, stageDir: rejected,
    }), /newest/)
    const ready = current.stage('recovered')
    const stagedMs = Math.round(performance.now() - cut)
    const records = partyStore(ready).realm().accounts
    assert.equal(records.size, 2)
    assert.ok(![...records.values()].some(entry => entry.hero.id === retire.id))
    const recovered = await launch(game, ready)
    const restartMs = Math.round(performance.now() - cut)
    await recovered.reject({ type: 'resume', ticket: b.ticket })
    await recovered.account(account('Fenn', 'login', retireKey), 'error')
    await recovered.account(account('Imani', 'login', sellerKey), 'error')
    await recovered.account(reset, 'error')
    const finalSeller = await recovered.enter(account('Imani', 'login', newKey))
    const firstLoginMs = Math.round(performance.now() - cut)
    const finalBuyer = await recovered.enter(account('Nori', 'login', buyerKey))
    assert.deepEqual([finalSeller.id, finalSeller.gold, finalSeller.potions], [seller.id, 35, 1])
    assert.deepEqual([finalBuyer.id, finalBuyer.gold, finalBuyer.potions], [buyer.id, 15, 5])
    const board = await market(finalSeller, 'open')
    assert.deepEqual(board.listings, [])
    assert.deepEqual(board.sales.map(s => s.price), [7])
    assert.equal((await recovered.enter(token)).id, party.id)
    const reconciledMs = Math.round(performance.now() - cut)
    await recovered.stop()
    old.verify()
    current.verify()
    t.diagnostic(JSON.stringify({ previous: old.version, current: current.version,
      rollbackMs, backupMs, stagedMs, restartMs, firstLoginMs, reconciledMs }))
  })
