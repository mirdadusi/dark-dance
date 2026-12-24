import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readdirSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { partyStore } from '../src/server/party-store.js'
import { advancePending, commitProgress, retryProgress } from '../src/server/progress-commit.js'

async function delayed(t) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-held-'))
  const store = partyStore(dir)
  const room = store.realm()
  room.members = new Set([{}, {}])
  store.save(room)
  const file = join(dir, room.code + '.dd-world.json')
  const probe = await open(file)
  const proto = Object.getPrototypeOf(probe)
  await probe.close()
  const original = proto.sync
  const gates = [Promise.withResolvers(), Promise.withResolvers()]
  const entered = gates.map(() => Promise.withResolvers())
  let count = 0
  t.mock.method(proto, 'sync', async function () {
    const index = count++
    if (gates[index]) {
      entered[index].resolve()
      await gates[index].promise
    }
    return original.call(this)
  })
  t.after(async () => {
    for (const gate of gates) gate.resolve()
    for (let i = 0; i < 50 && readdirSync(dir).some(f => f.endsWith('.pending')); i++) await wait(10)
    rmSync(dir, { recursive: true, force: true })
  })
  const before = room.world.time
  room.world.time += 30
  const trace = {}
  const first = store.commitProgress(room, trace)
  await entered[0].promise
  room.world.time += 60
  const limit = AbortSignal.timeout(1500)
  await Promise.race([entered[1].promise, new Promise((_, reject) =>
    limit.addEventListener('abort', () => reject(Error('No second file while public flush is held'))))])
  return { dir, room, store, trace, first, gates, before, count: () => count }
}

for (const winner of [0, 1]) test('Only public file ' + (winner + 1) + ' publishes and the loser cannot rewind a later save',
  { timeout: 5000 }, async t => {
    const { dir, store, room, first, gates, count, trace, before } = await delayed(t)
    assert.ok(store.realm().world.time < before + 10)
    gates[winner].resolve()
    assert.equal(await first, true)
    assert.ok(Math.abs(store.realm().world.time - before - 30) < 5)
    assert.ok(trace.flushed >= trace.written && trace.written >= trace.captured)
    assert.equal(trace.extraWrite, true)
    assert.equal(count(), 2)
    assert.equal(await store.commitProgress(room), true)
    assert.equal(count(), 3)
    gates[1 - winner].resolve()
    for (let i = 0; i < 50 && readdirSync(dir).length > 1; i++) await wait(10)
    assert.equal(readdirSync(dir).length, 1)
    assert.ok(Math.abs(store.realm().world.time - before - 90) < 5)
  })

test('Two failed public writes keep the last published world', { timeout: 5000 }, async t => {
  const { store, room, first, gates, before } = await delayed(t)
  for (const gate of gates) gate.reject(Object.assign(Error('no space'), { code: 'ENOSPC' }))
  await assert.rejects(first, { code: 'ENOSPC' })
  assert.ok(store.realm().world.time < before + 10)
  assert.equal(await store.commitProgress(room), true)
})

test('Unpublished public steps retry together after the second commit fails', async () => {
  const room = { members: new Set(), world: { publicRealm: true } }
  const writes = [], seen = []
  const pending = Promise.withResolvers()
  commitProgress(room, [{ type: 'gold' }], () => {
    writes.push(room.progressId)
    return writes.length === 1 ? pending.promise : Promise.reject(Error('no space'))
  }, e => seen.push(e))
  assert.equal(advancePending(room, 4, () => [{ type: 'loot' }]), 1)
  pending.resolve(true)
  await room.savingProgress.done
  assert.deepEqual(seen, [null])
  retryProgress(room, async () => {
    writes.push(room.progressId)
    return true
  }, e => seen.push(e))
  assert.equal(advancePending(room, 1, () => assert.fail('retry must be frozen')), 0)
  await room.savingProgress.done
  assert.notEqual(writes[0], writes[1])
  assert.equal(writes[1], writes[2])
  assert.deepEqual(seen, [null, [{ type: 'gold' }, { type: 'loot' }]])
})
