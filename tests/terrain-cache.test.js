import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { worldJobs } from '../src/client/world-jobs.js'
import { prepareWorldJob } from '../src/client/world-preparation.js'
import { terrainData } from '../src/render/terrain-data.js'
import { terrainCache } from '../src/render/terrain-cache.js'
import { finishNow, runSlices } from '../src/render/slices.js'
import { VILLAGES, WAYPOINTS } from '../src/world/places.js'
import { FALLS } from '../src/world/caverns.js'

function terrain(prepare, waystones = []) {
  const started = [], live = new Map(), closed = []
  function* build(i, j, data) {
    const key = i + ',' + j
    started.push({ key, data })
    try {
      if (!data) {
        yield
        yield
      }
      const tile = { i, j, data }
      assert.ok(!live.has(key))
      live.set(key, tile)
      assert.ok(live.size <= 42)
      return tile
    } finally {
      closed.push(key)
    }
  }
  const patch = terrainCache(build, ({ i, j }) => assert.ok(live.delete(i + ',' + j)), waystones, prepare)
  return { patch, live, started, closed }
}

function pending(jobs) {
  return (job, current) => new Promise(resolve => jobs.push({ job, current, resolve }))
}

test('A next-turn worker supplies all nine startup tiles and nine preview tiles at full detail', async t => {
  // Fix the clock so a busy CI runner cannot turn this into a deadline test.
  // The actual job queue dispatches one tile at a time to a simulated worker.
  t.mock.method(performance, 'now', () => 1)
  let dispatched = 0
  const worker = {
    terminate() {},
    postMessage({ id, job }) {
      dispatched++
      queueMicrotask(() => worker.onmessage({ data: { id, result: prepareWorldJob(job) } }))
    },
  }
  const offer = worldJobs(() => worker)
  const jobs = [], live = []
  let local = 0
  const patch = terrainCache(
    function* (i, j, prepared) {
      if (!prepared) local++
      const tile = { i, j, data: prepared ?? (yield* terrainData(i, j)) }
      live.push(tile)
      return tile
    },
    () => assert.fail('Unexpected eviction'),
    [],
    (job, current) => {
      jobs.push(current)
      assert.ok(jobs.filter(owns => owns()).length <= 4)
      return offer(job, current)
    },
  )
  await runSlices(patch.prepare(12, 12))
  assert.equal(live.length, 9)
  await runSlices(patch.prime(252, 252))
  assert.equal(live.length, 18)
  t.diagnostic(`${local} local builds, ${dispatched} worker jobs including lookahead for ${live.length} published tiles`)
  assert.equal(local, 0)
  assert.equal(new Set(live.map(t => t.i + ',' + t.j)).size, 18)
  for (const { i, j, data, visible } of live) {
    const center = visible ? 0 : 10
    assert.ok(Math.abs(i - center) <= 1 && Math.abs(j - center) <= 1)
    assert.deepEqual(data, finishNow(terrainData(i, j)))
  }
})

test('An abandoned preview loses its worker slots even when the new destination is already cached', async () => {
  const jobs = []
  const { patch, live } = terrain(pending(jobs))
  finishNow(patch.prime(0, 0))
  const preview = patch.prime(240, 240)
  preview.next()
  const old = jobs.filter(j => j.current())
  assert.ok(old.length)
  finishNow(patch.prime(0, 0))
  assert.ok(old.every(j => !j.current()))
  assert.ok(preview.next().done)
  const again = patch.prime(240, 240)
  again.next()
  for (const j of old) j.resolve({ stale: true })
  for (const j of jobs) if (j.current()) j.resolve(j.job)
  await Promise.resolve()
  finishNow(again)
  assert.deepEqual(live.get('10,10').data, { kind: 'tile', i: 10, j: 10 })
  assert.equal(live.size, 8)
})

test('Closing a preview releases unfinished tiles and a waiting destination has no authority afterwards', () => {
  const jobs = []
  const { patch, live } = terrain(pending(jobs))
  const preview = patch.prime(240, 240)
  preview.next()
  preview.return()
  assert.ok(jobs.every(j => !j.current()))
  assert.equal(live.size, 0)
  const local = terrain()
  const aborted = local.patch.prime(240, 240)
  aborted.next()
  aborted.return()
  assert.deepEqual(local.closed, ['9,9'])
  assert.equal(local.live.size, 0)
})

test('An arriving mage passes a different partial tile without restarting its generator', () => {
  const { patch, started, live } = terrain()
  const preview = patch.prime(0, 0)
  preview.next()
  // The northwest tile is in range, but the first urgent tile is southeast.
  patch(12, 12)
  assert.ok(live.get('0,0').visible && live.get('-1,-1').visible)
  finishNow(preview)
  assert.equal(started.filter(t => t.key === '-1,-1').length, 1)
})

test('A cold live cut sends only work the worker can still complete', () => {
  const jobs = []
  const { patch, live } = terrain(pending(jobs))
  patch(0, 0)
  assert.ok(live.get('0,0').visible)
  assert.equal(jobs.length, 4)
  assert.ok(jobs.every(j => j.current() && !live.has(j.job.i + ',' + j.job.j)))
  patch(240, 240)
  assert.ok(live.get('10,10').visible)
  assert.equal(jobs.length, 8)
  assert.ok(jobs.slice(0, 4).every(j => !j.current()))
})

test('A stalled worker cannot strand the outer ring or block a synchronous or sliced arrival', async () => {
  const { patch, live } = terrain(() => new Promise(() => {}))
  finishNow(patch.prepare(0, 0))
  assert.equal(live.size, 4)
  for (let frame = 0; frame < 250; frame++) patch(0, 0)
  assert.equal(live.size, 32)
  await runSlices(patch.prime(240, 240))
  assert.ok(live.has('10,10') && !live.get('10,10').visible)
})

test('A missed landing deadline applies to every remaining tile and rejected jobs use the local builder', async t => {
  let now = 100
  t.mock.method(performance, 'now', () => now)
  const { patch, live } = terrain(() => new Promise(() => {}))
  const preview = patch.prime(12, 12)
  const { deadline } = preview.next().value
  assert.equal(deadline, 132)
  now = deadline
  for (const step of preview) assert.equal(step, undefined)
  assert.equal(live.size, 9)
  const failed = terrain(() => Promise.reject(Error('Worker disabled')))
  await runSlices(failed.patch.prepare(0, 0))
  assert.equal(failed.live.size, 4)
  assert.ok([...failed.live.values()].every(t => t.visible && !t.data))
})

test('Sliced startup rechecks cancellation after a worker wait and releases the nested generator', async () => {
  let current = true
  const events = []
  function* task() {
    try {
      events.push('wait')
      const wait = Promise.resolve().then(() => { current = false })
      yield { wait, deadline: performance.now() + 32 }
      events.push('mount')
    } finally {
      events.push('close')
    }
  }
  await runSlices(task(), 4, () => current)
  assert.deepEqual(events, ['wait', 'close'])
})

test('Leaving the realm cancels a pending preview even at a popular waystone', async t => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.matchMedia = () => ({ matches: false })
  let sent = 0, release
  const first = new Promise(resolve => { release = resolve })
  globalThis.Worker = class {
    terminate() {}
    postMessage({ id, job }) {
      const reply = () => this.onmessage({ data: { id, result: prepareWorldJob(job) } })
      if (++sent === 1) release(reply)
      else queueMicrotask(reply)
    }
  }
  t.after(() => {
    delete globalThis.Worker
    delete globalThis.document
    delete globalThis.matchMedia
  })
  t.mock.method(T.ImageLoader.prototype, 'load', () => undefined)
  const { createRealm } = await import('../src/render/realm.js')
  const scene = new T.Scene()
  const realm = createRealm(scene, new T.PerspectiveCamera(), {})
  const preview = realm.prime(0, 0)
  const reply = await first
  realm.cancelPreview()
  realm.cancelPreview()
  reply()
  await preview
  assert.equal(sent, 1)
  scene.traverse(mesh => assert.ok(!mesh.geometry?.attributes.terrain))
  const fresh = realm.prime(0, 0)
  assert.notEqual(fresh, preview)
  await fresh
  let tiles = 0
  scene.traverse(mesh => {
    if (mesh.geometry?.attributes.terrain) {
      assert.equal(mesh.visible, false)
      tiles++
    }
  })
  assert.equal(tiles, 4)
})

test('After arrival a previous exit no longer crowds out popular waystones on a distant road', () => {
  const tiles = new Set()
  const patch = terrainCache(function* (i, j) {
    const key = i + ',' + j
    tiles.add(key)
    return { key }
  }, mesh => tiles.delete(mesh.key), [{ x: 492, z: 492 }])
  const visit = x => { for (let frame = 0; frame < 60; frame++) patch(x, x) }
  visit(0)
  finishNow(patch.prime(252, 252))
  visit(252)
  // Hovering over the exit from the room can ask for this ground again.
  finishNow(patch.prime(252, 252))
  visit(0)
  for (let i = 19; i <= 21; i++) {
    for (let j = 19; j <= 21; j++) assert.ok(tiles.has(i + ',' + j))
  }
  assert.ok(tiles.size <= 42)
})

test('Veilfall uses spare slots for the next four urgent tiles while Sanctuary stays intact', async () => {
  const jobs = []
  const { patch, live, started } = terrain(pending(jobs))
  for (let frame = 0; frame < 250; frame++) patch(0, 0)
  const local = [...live].map(([key, tile]) => ({ key, tile, visible: tile.visible }))
  assert.equal(local.length, 32)
  finishNow(patch.prime(26, -139))
  const extra = jobs.filter(j => j.current())
  assert.deepEqual(extra.map(({ job }) => [job.i, job.j]), [[-1, -6], [-1, -7], [1, -8], [0, -8]])
  for (const { key, tile, visible } of local) {
    assert.equal(live.get(key), tile)
    assert.equal(tile.visible, visible)
  }
  assert.equal(live.size, 40)
  const before = started.length
  for (const { resolve, job } of extra) resolve(job)
  await Promise.resolve()
  assert.equal(started.length, before, 'a reply alone cannot build a mesh')
  for (const { current, job } of extra) {
    const next = started.length
    patch(26, -139)
    assert.equal(started.length, next + 1)
    assert.equal(started[next].data, job)
    assert.ok(live.get(job.i + ',' + job.j).visible)
    assert.equal(current(), false)
  }
})

test('Unfinished local ground takes priority over optional travel work', () => {
  const jobs = []
  const { patch } = terrain(pending(jobs))
  patch(0, 0)
  finishNow(patch.prime(26, -139))
  const live = jobs.filter(j => j.current())
  assert.equal(live.length, 4)
  assert.ok(live.every(({ job }) => job.j >= -3), 'all slots still serve the local patch')
})

test('Retargeting and cancellation reject late outer-ring replies even at a popular tile', async () => {
  const jobs = []
  // The next Veilfall tile is also on the list of ordinary speculative destinations.
  const { patch, live } = terrain(pending(jobs), [{ x: -12, z: -132 }])
  const next = () => jobs.find(j => j.current() && j.job.i === -1 && j.job.j === -6)
  finishNow(patch.prime(26, -139))
  const first = next()
  assert.ok(first)
  finishNow(patch.prime(27, 123))
  assert.equal(first.current(), false)
  finishNow(patch.prime(26, -139))
  const second = next()
  assert.ok(second)
  patch.cancelPreview()
  assert.equal(second.current(), false)
  finishNow(patch.prime(26, -139))
  const fresh = next()
  assert.ok(fresh)
  fresh.resolve(fresh.job)
  first.resolve({ stale: true })
  second.resolve({ stale: true })
  await Promise.resolve()
  patch(26, -139)
  assert.equal(live.get('-1,-6').data, fresh.job)
})

test('An absent or silent worker never delays the first extra tile or increases the preview mesh count', () => {
  for (const prepare of [undefined, pending([])]) {
    const { patch, live, started } = terrain(prepare)
    finishNow(patch.prime(26, -139))
    assert.equal(live.size, 8)
    assert.equal(started.length, 8)
    patch(26, -139)
    assert.equal(started.length, 9)
    assert.deepEqual(started[8], { key: '-1,-6', data: undefined })
    assert.ok(live.get('-1,-6').visible)
  }
})

test('Both waterfall previews keep the first four terrain frames identical to the local path', async t => {
  t.mock.method(performance, 'now', () => 1)
  const popular = WAYPOINTS.slice(0, 1 + VILLAGES.length)
  const site = WAYPOINTS[0]
  async function route(prepare) {
    const { patch, live, started } = terrain(prepare, popular)
    const snapshots = [], local = []
    const capture = () => snapshots.push([...live].map(([key, tile]) => [key, tile.visible]))
    async function settle({ x, z }) {
      for (let frame = 0; frame < 80; frame++) {
        patch(x, z)
        await Promise.resolve()
      }
    }
    await settle(site)
    for (const target of [FALLS[0], site, FALLS[1], site]) {
      await runSlices(patch.prime(target.x, target.z))
      capture()
      const before = started.length
      for (let frame = 0; frame < 4; frame++) {
        patch(target.x, target.z)
        capture()
        await Promise.resolve()
      }
      local.push(started.slice(before).filter(s => !s.data).length)
      await settle(target)
    }
    return { snapshots, local }
  }
  const offline = await route()
  const ready = await route(job => Promise.resolve(job))
  assert.deepEqual(ready.snapshots, offline.snapshots)
  assert.deepEqual(offline.local, [4, 4, 4, 4])
  assert.deepEqual(ready.local, [0, 0, 0, 0])
})
