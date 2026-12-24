import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { enterParty, partyStore } from '../src/server/party-store.js'

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-gameplay-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const { id, hash } = enterParty(room, { name: 'Fenn' })
  const hero = room.world.players[id]
  const file = join(dir, room.code + '.dd-world.json')
  hero.gold = 10
  store.save(room)
  const balance = () => partyStore(dir).read(room.code).accounts.get(hash).hero.gold
  return { dir, store, room, hero, hash, file, balance }
}

// Intercept one real async file flush in this isolated test process. No handoff
// occurs until the test releases it. Leave all other files and flushes alone.
async function holdFlush(t, file) {
  const probe = await open(file)
  const prototype = Object.getPrototypeOf(probe)
  await probe.close()
  const { sync } = prototype
  const started = Promise.withResolvers()
  const release = Promise.withResolvers()
  const mock = t.mock.method(prototype, 'sync', async function () {
    mock.mock.restore()
    started.resolve(this)
    await release.promise
    return sync.call(this)
  })
  return { entered: started.promise, resume: release.resolve, fail: release.reject }
}

test('a held flush keeps the previous file visible while a separate room publishes', { timeout: 5000 }, async t => {
  const { store, room, hero, file, balance } = setup(t)
  const other = store.create()
  const { hash } = enterParty(other, { name: 'Yara' })
  const slow = await holdFlush(t, file)
  room.progressId = randomUUID()
  const id = room.progressId
  const trace = { start: performance.now(), gameplay: true }
  hero.gold = 51
  const pending = store.commitProgress(room, trace)
  hero.gold = 73
  room.progressId = randomUUID()
  const fd = await slow.entered
  try {
    assert.equal(balance(), 10)
    assert.equal(trace.flushed, undefined)
    if (process.platform !== 'win32') assert.equal((await fd.stat()).mode & 0o777, 0o600)
    await assert.rejects(store.commitProgress({ ...room }), { code: 'CHECKPOINT_IN_FLIGHT' })
    assert.equal(await store.schedule(room), false)
    assert.equal(await store.commitProgress(other), true)
    assert.equal(store.read(other.code).accounts.get(hash).hero.name, 'Yara')
    assert.equal(balance(), 10)
  } finally {
    slow.resume()
  }
  assert.equal(await pending, true)
  assert.equal(fd.fd, -1)
  assert.equal(trace.bytes, statSync(file).size)
  assert.ok(trace.start <= trace.captured && trace.captured <= trace.written && trace.written <= trace.flushed)
  assert.equal(balance(), 51)
  assert.equal(store.read(room.code).progressId, id)
  assert.equal(await store.commitProgress(room), true)
  assert.equal(balance(), 73)
})

test('a failed reward flush closes and removes the stage, keeping the prior save available for retry',
  { timeout: 5000 }, async t => {
    const { dir, store, room, hero, file, balance } = setup(t)
    const slow = await holdFlush(t, file)
    hero.gold = 101
    const trace = {}
    const pending = store.commitProgress(room, trace)
    const fd = await slow.entered
    slow.fail(Error('flush failed'))
    await assert.rejects(pending, /flush failed/)
    assert.equal(fd.fd, -1)
    assert.ok(trace.written >= trace.captured)
    assert.equal(trace.flushed, undefined)
    assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
    assert.equal(balance(), 10)
    assert.equal(await store.commitProgress(room), true)
    assert.equal(balance(), 101)
  })

test('a staged transaction and a restarted writer supersede an older gameplay flush by code',
  { timeout: 5000 }, async t => {
    const { dir, store, room, hero, hash, file, balance } = setup(t)
    const slow = await holdFlush(t, file)
    hero.gold = 111
    const pending = store.commitProgress(room)
    await slow.entered
    try {
      hero.gold = 222
      store.save({ ...room })
      assert.equal(balance(), 222)
      const restarted = partyStore(dir)
      const next = restarted.read(room.code)
      next.accounts.get(hash).hero.gold = 333
      assert.equal(await restarted.commitProgress(next), true)
      assert.equal(balance(), 333)
    } finally {
      slow.resume()
    }
    assert.equal(await pending, false)
    assert.equal(balance(), 333)
    assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
  })

test('a gameplay commit cancels pending movement and rejects a blocked publication until retry', async t => {
  const { dir, store, room, hero, file, balance } = setup(t)
  hero.gold = 101
  const moving = store.schedule(room)
  const waiting = store.schedule(room)
  mkdirSync(file + '.tmp')
  hero.gold = 202
  await assert.rejects(store.commitProgress(room))
  assert.deepEqual(await Promise.all([moving, waiting]), [false, false])
  assert.equal(balance(), 10)
  rmdirSync(file + '.tmp')
  writeFileSync(file + '.tmp', 'Interrupted prior write')
  assert.equal(await store.commitProgress(room), true)
  assert.equal(balance(), 202)
  assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
})

test('an oversized reward rejects before opening a file and permits a later retry', async t => {
  const { dir, store, room, hero, file, balance } = setup(t)
  hero.gold = 201
  hero.oversized = 'á'.repeat(600000)
  await assert.rejects(store.commitProgress(room), { code: 'CHECKPOINT_TOO_LARGE' })
  assert.equal(balance(), 10)
  assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
  delete hero.oversized
  assert.equal(await store.commitProgress(room), true)
  assert.equal(balance(), 201)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
})

test('a late flush error cannot invalidate a replacement commit for the same room',
  { timeout: 5000 }, async t => {
    const { dir, store, room, hero, file, balance } = setup(t)
    const first = await holdFlush(t, file)
    hero.gold = 12
    const old = store.commitProgress(room)
    await first.entered
    hero.gold = 13
    store.save({ ...room })
    const second = await holdFlush(t, file)
    hero.gold = 14
    const fresh = store.commitProgress(room)
    await second.entered
    try {
      first.fail(Error('failure in superseded stage'))
      assert.equal(await old, false)
      assert.equal(balance(), 13)
      assert.equal(await store.schedule(room), false)
      await assert.rejects(store.commitProgress(room), { code: 'CHECKPOINT_IN_FLIGHT' })
    } finally {
      second.resume()
    }
    assert.equal(await fresh, true)
    assert.equal(balance(), 14)
    assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
  })

test('close failure after flush still prevents publication and permits retry', { timeout: 5000 }, async t => {
  const { dir, store, room, hero, file, balance } = setup(t)
  const slow = await holdFlush(t, file)
  hero.gold++
  const trace = {}
  const pending = store.commitProgress(room, trace)
  const fd = await slow.entered
  const close = fd.close.bind(fd)
  t.mock.method(fd, 'close', async () => {
    await close()
    throw Error('close failed')
  })
  slow.resume()
  await assert.rejects(pending, /close failed/)
  assert.equal(fd.fd, -1)
  assert.ok(trace.flushed >= trace.written)
  assert.equal(balance(), 10)
  assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
  assert.equal(await store.commitProgress(room), true)
  assert.equal(balance(), 11)
})
