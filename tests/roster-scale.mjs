// Synthetic storage test. No sign-in, networking, data directory or live server.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { join as pathJoin } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { join, step, resumeHero } from '../src/core/sim.js'
import { scrolls, SCROLL_CAP } from '../src/core/rewards.js'
import { MAX_ACCOUNTS, PUBLIC_CODE } from '../src/server/citizens.js'
import { CHARACTER_LIMIT } from '../src/server/characters.js'
import { STEP_MS } from '../src/server/realm-clock.js'
import { partyStore, REALM_BYTES } from '../src/server/party-store.js'

const online = 200
const samples = 24
// The opt-in performance check belongs on an isolated runner. Report
// both entry cost and total durability latency for the asynchronous case.
const enforce = process.argv.includes('--assert-budget')
const gameplay = process.argv.includes('--gameplay')
const reference = process.argv.includes('--full')
const background = (!gameplay && enforce) || process.argv.includes('--background')
assert.ok(!gameplay || !background, 'Gameplay commits are synchronous')
const hex = (i, n) => i.toString(16).padStart(n, '0')
const idOf = i => 'p' + hex(i, 16)
const round = ms => Math.round(ms * 10) / 10

function populate(room) {
  const { world, accounts } = room
  const master = join(world, idOf(0), 'Traveler', { scrolls: scrolls.map(() => SCROLL_CAP) })
  delete world.players[master.id]
  assert.deepEqual(master.scrolls, [9, 9, 9])
  const base = JSON.stringify(master)
  for (let i = 0; i < MAX_ACCOUNTS; i++) {
    const id = idOf(i)
    const profile = {
      version: 1, salt: hex(i, 32), verifier: hex(i, 64),
      friends: [idOf((i + 1) % MAX_ACCOUNTS)], requests: [], blocked: [],
    }
    const records = Array.from({ length: CHARACTER_LIMIT }, (_, slot) => {
      const hero = JSON.parse(base)
      Object.assign(hero, { id, name: 'Traveler' + i + '_' + slot, gold: 10000 + i * CHARACTER_LIMIT + slot })
      const drops = scrolls.flatMap(({ name }, tier) =>
        Array.from({ length: SCROLL_CAP }, () => ({
          id: 'drop' + ++world.serial, x: 20, z: 20, owner: id, name, slot: 'scroll', tier,
        })),
      )
      return { hero, drops, slot, cycle: world.cycle }
    })
    const [active, ...bench] = records
    accounts.set(hex(i, 64), { ...active, bench, profile })
    if (i < online) {
      world.players[id] = active.hero
      world.drops.push(...active.drops)
    }
  }
  room.market = {
    sales: [{ seller: idOf(0), sellerSlot: 2, soldAt: Date.now(), slot: 'potion', tier: 0, count: 1, rank: 0, price: 18 }],
    lots: [{ id: 'a'.repeat(36), seller: idOf(1), sellerSlot: 3, expires: Date.now() + 86400000,
      slot: 'scroll', tier: 1, count: 1, rank: 0, price: 91 }],
  }
}

function percentiles(values) {
  values.sort((a, b) => a - b)
  const at = p => round(values[Math.ceil(values.length * p) - 1])
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99) }
}

const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-roster-scale-'))
try {
  const store = partyStore(dir)
  let room = store.realm()
  populate(room)
  const start = performance.now()
  store.save(room)
  const coldSaveMs = round(performance.now() - start)
  room = store.realm()
  for (let i = 0; i < online; i++) {
    const { hero, drops } = room.accounts.get(hex(i, 64))
    assert.ok(resumeHero(room.world, hero.id, hero))
    room.world.drops.push(...drops)
  }
  // Separate first publication after login from steady-state play. Capture
  // both costs, including the first time dormant drops are compressed.
  const cold = performance.now()
  if (gameplay) store.save(room)
  const afterLoginMs = gameplay ? round(performance.now() - cold) : undefined
  const saves = [], lateness = [], publication = []
  for (let i = 0; i < samples; i++) {
    // One 50 ms deadline per save. Simulate a movement clock and balance
    // changes for a live hero. The full transaction workload also credits
    // an inactive seller and a benched character on every pass.
    const tick = performance.now()
    const due = wait(STEP_MS)
    step(room.world, {}, STEP_MS / 1000)
    room.world.players[idOf(i % online)].gold++
    if (!gameplay) {
      room.accounts.get(hex(online + i, 64)).hero.gold++
      room.accounts.get(hex(i, 64)).bench[1].hero.gold++
    }
    const save = performance.now()
    const pending = background ? store.schedule(room) :
      gameplay && !reference ? store.saveProgress(room) : store.save(room)
    saves.push(performance.now() - save)
    // Wait independently. A large snapshot can finish after the next tick.
    const committed = Promise.resolve(pending).then(published => {
      if (background) assert.equal(published, true)
      publication.push(performance.now() - save)
    })
    await due
    lateness.push(Math.max(0, performance.now() - tick - STEP_MS))
    await committed
  }
  const bytes = statSync(pathJoin(dir, PUBLIC_CODE + '.dd-world.json')).size
  const read = performance.now()
  const restored = partyStore(dir).realm()
  const reloadMs = round(performance.now() - read)
  assert.deepEqual(restored.market, room.market)
  assert.equal(restored.accounts.size, MAX_ACCOUNTS)
  let characters = 0, drops = 0
  for (const [hash, entry] of room.accounts) {
    const result = restored.accounts.get(hash)
    assert.deepEqual(result.profile, entry.profile)
    for (const [slot, saved] of [result, ...result.bench].entries()) {
      const expected = slot ? entry.bench[slot - 1] : entry
      assert.equal(saved.slot, slot)
      assert.equal(saved.hero.name, expected.hero.name)
      const live = slot === 0 && room.world.players[entry.hero.id]
      assert.equal(saved.hero.gold, (live || expected.hero).gold)
      assert.deepEqual(saved.drops, expected.drops)
      characters++
      drops += saved.drops.length
    }
  }
  assert.equal(characters, MAX_ACCOUNTS * CHARACTER_LIMIT)
  assert.equal(drops, characters * SCROLL_CAP * scrolls.length)
  assert.ok(bytes < REALM_BYTES)
  const saveMs = percentiles(saves), publicationMs = percentiles(publication)
  console.log({ accounts: MAX_ACCOUNTS, characters, online, drops, bytes, remaining: REALM_BYTES - bytes,
    samples, coldSaveMs, afterLoginMs, background, gameplay, reference, saveMs, publicationMs, tickOverrunMs: percentiles(lateness), reloadMs })
  if (enforce) assert.ok(saveMs.p95 < STEP_MS, 'p95 synchronous checkpoint capture exceeded one server tick')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
