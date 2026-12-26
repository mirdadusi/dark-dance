import assert from 'node:assert/strict'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { admitCitizens, indexCitizens, validProfile } from '../src/server/citizens.js'
import { chooseCharacter } from '../src/server/characters.js'
import { market } from '../src/server/market.js'
import { depart, partyStore } from '../src/server/party-store.js'

async function account(t) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-recovery-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const open = () => {
    const room = store.realm()
    room.members = new Set()
    indexCitizens(room)
    return room
  }
  const room = open()
  const save = (next) => {
    store.save(next)
    return true
  }
  const connect = (realm) => {
    const authenticate = admitCitizens()
    return (data, checkpoint = save, ip = '::1') =>
      authenticate(realm, { ip, ws: { readyState: 1 } }, { name: 'Yara', ...data }, checkpoint)
  }
  const request = connect(room)
  const password = randomUUID()
  const { id, hash } = await request({ action: 'register', conduct: true, password })
  depart(room, id, hash)
  const issue = { action: 'issueRecovery', password }
  const reset = (recoveryCode) => ({ action: 'resetPassword', recoveryCode, password: randomUUID() })
  return { room, issue, request, reset, hash, save, open, id, connect }
}

test('A save that begins during password derivation cannot revive a revoked proof', async t => {
  const { room, issue, request, hash } = await account(t)
  for (const rotate of [false, true]) {
    const attempt = request({ action: 'login', password: issue.password, characters: true })
    // Model a write that is still in its first millisecond when the proof
    // returns. No assumption about password hashing speed on this host.
    const queued = Promise.withResolvers(), disk = Promise.withResolvers()
    room.savingProgress = {
      get started() { return performance.now() },
      get done() { queued.resolve('waiting'); return disk.promise },
    }
    assert.equal(await Promise.race([queued.promise, attempt]), 'waiting')
    if (rotate) room.accounts.get(hash).profile.verifier = '00'.repeat(32)
    room.savingProgress = null
    disk.resolve(true)
    const result = await attempt
    if (rotate) assert.match(result.error, /password/)
    else assert.equal(result.characters, true)
    assert.equal(Object.keys(room.world.players).length, 0)
  }
})

test('recovery requires the original name and either the password or an unused code, even across a race', async t => {
  const { room, issue, request, reset, hash } = await account(t)
  const first = room.accounts.get(hash)
  assert.equal(first.profile.recoveryHash, undefined)
  assert.ok((await request({ ...issue, password: randomUUID() })).error)
  const missing = await request(reset('no code'))
  assert.ok(missing.error)
  assert.deepEqual(await request({ ...reset('no code'), name: 'NoPlayer' }), missing)
  const issued = await request(issue)
  assert.match(issued.code, /^[A-F0-9]{5}(-[A-F0-9]{5}){7}$/)
  assert.ok(validProfile(first.profile, 'Yara'))
  assert.equal(validProfile({ ...first.profile, recoveryHash: [first.profile.recoveryHash] }, 'Yara'), false)
  const replacement = await request(issue)
  assert.ok(replacement.code !== issued.code)
  assert.ok((await request(reset(issued.code))).error)
  const data = reset(replacement.code.toLowerCase().replaceAll('-', ' '))
  const peers = await Promise.all([request(data), request(data)])
  assert.equal(peers.filter(p => p.recovery).length, 1)
  assert.equal(peers.filter(p => p.error).length, 1)
  assert.ok((await request(issue)).error)
})

test('failed issuance or reset rolls back both credentials and preserves all four slots', async t => {
  const { room, issue, request, reset, hash, id, save, open } = await account(t)
  for (const name of ['Mirka', 'Elen', 'Bara']) {
    assert.equal(chooseCharacter(room, hash, { action: 'create', name }, 1, save).id, id)
    room.world.players[id].gold += name.length
    depart(room, id, hash)
  }
  const record = room.accounts.get(hash)
  const before = structuredClone(record.profile)
  assert.ok((await request(issue, () => false)).error)
  assert.deepEqual(record.profile, before)
  const { code } = await request(issue)
  assert.ok(code)
  const stored = open().accounts.get(hash)
  const data = reset(code)
  assert.ok((await request({ ...data, name: record.hero.name })).error)
  assert.ok((await request(data, () => false)).error)
  assert.deepEqual(record.profile, stored.profile)
  assert.ok((await request(data)).recovery)
  const fresh = open().accounts.get(hash)
  assert.deepEqual(fresh.bench, stored.bench)
  assert.deepEqual(fresh.hero, stored.hero)
  assert.equal(fresh.slot, 3)
  assert.ok(fresh.profile.recoveryHash !== stored.profile.recoveryHash)
  assert.ok(fresh.profile.salt !== stored.profile.salt)
  assert.ok(fresh.profile.verifier !== stored.profile.verifier)
})

test('a sale to a dormant character survives recovery and appears only on the posting slot', async t => {
  const { room, issue, request, reset, hash, id, save, open, connect } = await account(t)
  function board(realm, player, action) {
    let reply
    const ws = { readyState: 1, bufferedAmount: 0, send: text => { reply = JSON.parse(text) } }
    const peer = { id: player, ws }
    realm.members.add(peer)
    market(realm, player, { action: 'open' }, save)
    if (action) {
      market(realm, player, { ...action, nonce: reply.nonce }, save)
      assert.equal(reply.complete, action.action)
    }
    realm.members.delete(peer)
    return reply
  }

  const names = ['Yara', 'Mirka', 'Elen', 'Bara']
  const potion = { slot: 'potion', tier: 0, rank: 0, count: 1, price: 8 }
  let listing
  for (const name of names.slice(1)) {
    assert.equal(chooseCharacter(room, hash, { action: 'create', name }, 1, save).id, id)
    if (name === 'Elen') listing = board(room, id, { action: 'list', ...potion }).listings[0]
    depart(room, id, hash)
  }
  const { code } = await request(issue)
  const buyer = await request({ action: 'register', name: 'Reed', password: randomUUID(), conduct: true })
  board(room, buyer.id, { action: 'buy', id: listing.id, price: potion.price })
  depart(room, buyer.id, buyer.hash)
  const before = open().market
  assert.equal(before.sales.length, 1)
  assert.equal(before.sales[0].sellerSlot, 2)
  const data = reset(code)
  assert.ok((await request(data)).recovery)
  const restored = open()
  assert.deepEqual(restored.market, before)
  const login = await connect(restored)({ action: 'login', password: data.password, characters: true })
  assert.equal(login.hash, hash)
  for (const [slot, name] of names.entries()) {
    assert.equal(chooseCharacter(restored, login.hash, { action: 'enter', slot }, 1, save).id, id)
    const hero = restored.world.players[id]
    assert.equal(hero.name, name)
    assert.equal(hero.gold, slot === 2 ? 33 : 25)
    assert.equal(hero.potions, slot === 2 ? 2 : 3)
    const receipt = { ...potion, soldAt: before.sales[0].soldAt }
    assert.deepEqual(board(restored, id).sales, slot === 2 ? [receipt] : [])
    depart(restored, id, hash)
  }
})

test('a lost reset confirmation can be recovered with the new password after restart', async t => {
  const { request, issue, reset, open, connect, id, hash } = await account(t)
  const { code } = await request(issue)
  const data = reset(code)
  // The host committed, but the response containing the next code never reached the player.
  await request(data)
  const restored = open()
  const retry = connect(restored)
  assert.ok((await retry(reset(code))).error)
  assert.ok((await retry(issue)).error)
  assert.equal((await retry({ action: 'login', password: data.password })).id, id)
  depart(restored, id, hash)
  const replacement = await retry({ ...issue, password: data.password })
  assert.ok(replacement.code)
  assert.ok((await connect(open())(reset(replacement.code))).recovery)
})

test('recovery failures are throttled across addresses without locking out normal sign-in', async t => {
  const { request, reset, issue } = await account(t)
  for (let i = 1; i <= 6; i++) {
    const result = await request(reset('not a code'), () => true, '192.0.2.' + i)
    assert.match(result.error, /recovery code/)
  }
  assert.match((await request(reset('not a code'))).error, /later/)
  assert.ok((await request({ ...issue, action: 'login', characters: true })).characters)
})
