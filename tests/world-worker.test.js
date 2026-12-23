import test from 'node:test'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { once } from 'node:events'
import { PlaneGeometry, MathUtils } from 'three'
import { terrainDetail, terrainIndices } from '../src/render/terrain-data.js'
import { terrainCache } from '../src/render/terrain-cache.js'
import { worldJobs } from '../src/client/world-jobs.js'
import { prepareWorldJob } from '../src/client/world-preparation.js'
import { planWalk, routeJob } from '../src/client/walk-planner.js'
import { pathTo, followGuide } from '../src/world/paths.js'
import { terrainHeight, trail, clear, river } from '../src/world/terrain.js'
import { caveTrail } from '../src/world/fallbanks.js'
import { CASTLES, entrance, WAYPOINTS } from '../src/world/places.js'
import { BUILDINGS } from '../src/world/houses.js'
import { cage } from '../src/expeditions/dhoram/dhoram-plan.js'
import { skiff } from '../src/expeditions/lethra/lethra-plan.js'

test('Terrain buffers retain the previous plane topology, shading, UVs and road weights exactly', () => {
  for (const [i, j] of [[0, 0], [-4, 3], [8, -9]]) {
    const data = prepareWorldJob({ kind: 'tile', i, j })
    const g = new PlaneGeometry(24, 24, 42, 42).rotateX(-Math.PI / 2).translate(24 * i + 12, 0, 24 * j + 12)
    const p = g.attributes.position
    const weights = new Float32Array(p.count * 4)
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), d = trail(x, z), clearance = clear(x, z)
      const y = terrainHeight(x, z, d, clearance)
      p.setY(k, y)
      g.attributes.uv.setXY(k, x / 5, -z / 5)
      weights.set([
        Math.min(d - 1.6, clearance + 2.35, caveTrail(x, z) - 0.63),
        MathUtils.smoothstep(clearance, -0.5, 2.4), Math.abs(x - river(z)), y,
      ], 4 * k)
    }
    g.computeVertexNormals()
    assert.deepEqual(terrainIndices(), g.index.array)
    assert.deepEqual(data.low, new Uint16Array(terrainDetail(data.position, 2)))
    assert.deepEqual(data.light, new Uint16Array(terrainDetail(data.position, 3)))
    assert.deepEqual(data.terrain, weights)
    for (const key of ['position', 'normal', 'uv']) assert.deepEqual(data[key], g.attributes[key].array)
  }
})

test('A real worker transfers tile buffers and returns only the requested guide waypoints', async t => {
  const entry = new URL('../src/client/world-worker.js', import.meta.url)
  // Adapt the browser message interface to a Node thread for this test.
  const source = `
    import { parentPort } from 'node:worker_threads'
    globalThis.self = {
      postMessage(data, transfer) {
        if (data.result.low && transfer.length !== 6) throw Error('Missing terrain detail transfers')
        parentPort.postMessage(data, transfer)
        if (transfer.some(b => b.byteLength)) throw Error('Vertex arrays were copied')
      }
    }
    await import(${JSON.stringify(entry.href)})
    parentPort.on('message', data => self.onmessage({ data }))
  `
  const worker = new Worker(new URL('data:text/javascript,' + encodeURIComponent(source)))
  t.after(() => worker.terminate())
  const tile = { kind: 'tile', i: 1, j: -1 }
  worker.postMessage({ id: 1, job: tile })
  assert.deepEqual((await once(worker, 'message'))[0], { id: 1, result: prepareWorldJob(tile) })
  const start = { x: CASTLES[0].cx + 27, z: -70, name: 'Private' }
  const goal = { ...entrance(0), metadata: () => {} }
  const job = routeJob(start, goal, 0.6)
  assert.deepEqual(job.start, { x: start.x, z: start.z })
  assert.equal('metadata' in job.goal, false)
  worker.postMessage({ id: 2, job })
  assert.deepEqual((await once(worker, 'message'))[0], { id: 2, result: pathTo(start, goal, 0.6) })
  for (const goal of [cage, skiff]) {
    const from = { x: goal.x + 2, z: goal.z + 2 }
    assert.deepEqual(prepareWorldJob(structuredClone(routeJob(from, goal, 1))), pathTo(from, goal, 1))
  }
})

test('The worker takes a current route before tile preloads and discards obsolete work', async () => {
  const sent = []
  const worker = { postMessage: m => sent.push(m), terminate() {} }
  const prepare = worldJobs(() => worker)
  const always = () => true
  let current = true
  const first = prepare({ kind: 'tile' }, () => current)
  const stale = prepare({ kind: 'tile' }, () => current)
  const tile = prepare({ kind: 'tile' }, always)
  current = false
  const guide = prepare({ kind: 'route' }, always)
  assert.deepEqual(sent.map(q => q.id), [1])
  worker.onmessage({ data: { id: 1, result: 9 } })
  assert.equal(await first, undefined)
  assert.equal(await stale, undefined)
  assert.deepEqual(sent.map(q => q.id), [1, 4])
  worker.onmessage({ data: { id: 1, result: 8 } })
  worker.onmessage({ data: { id: 4, result: 7 } })
  assert.equal(await guide, 7)
  assert.deepEqual(sent.map(q => q.id), [1, 4, 3])
  worker.onmessage({ data: { id: 3, result: 6 } })
  assert.equal(await tile, 6)
})

test('Worker startup failure, lost responses and postMessage errors all release waiting callers', async () => {
  for (const open of [
    () => { throw Error('Worker disabled') },
    () => ({ terminate() {}, postMessage() { throw Error('Failed to send') } }),
    () => ({ terminate() {}, postMessage() {} }),
    () => ({ terminate() {}, postMessage() { queueMicrotask(() => this.onerror()) } }),
  ]) {
    const prepare = worldJobs(open, 15)
    const tile = prepare({ kind: 'tile' }, () => true)
    const route = prepare({ kind: 'route' }, () => true)
    assert.equal(await tile, undefined)
    assert.equal(await route, undefined)
    assert.equal(prepare({}, () => true), undefined)
  }
})

test('Late, cancelled and superseded routes cannot restore movement. A stall retries once', async () => {
  const p = { ...WAYPOINTS[1], hp: 100, combat: 0 }
  const state = { me: 'p', world: { players: { p } } }
  const goal = { ...BUILDINGS[0], range: 1.2 }
  const tasks = []
  const prepare = (job, current) => new Promise(resolve => tasks.push({ job, current, resolve }))
  const start = () => planWalk(state, goal, () => assert.fail('Unexpected failure'), prepare)
  start()
  const first = state.guide
  first.transfer = 'town'
  assert.deepEqual(followGuide(p, first, 0), { x: 0, z: 0 })
  start()
  assert.equal(tasks[0].current(), false)
  tasks[0].resolve(null)
  await Promise.resolve()
  assert.notEqual(state.guide, first)
  assert.ok(state.guide.pending)
  tasks[1].resolve(undefined) // Simulate unavailable workers and exercise fallback.
  await Promise.resolve()
  const g = state.guide
  assert.deepEqual(g.steps, pathTo(p, goal, goal.range))
  assert.ok(followGuide(p, g, 5))
  assert.deepEqual(followGuide(p, g, 1510), { x: 0, z: 0 })
  tasks[2].resolve(prepareWorldJob(tasks[2].job))
  await Promise.resolve()
  assert.ok(followGuide(p, g, 1550))
  assert.equal(followGuide(p, g, 3100), null)
  assert.equal(tasks.length, 3)
  start()
  p.combat = 1
  tasks[3].resolve([{ x: 0, z: 0 }])
  await Promise.resolve()
  assert.equal(state.guide, null)
})

test('Four prefetched tiles feed the foreground. An unready teleport uses the local builder immediately', async () => {
  const tasks = [], live = []
  const patch = terrainCache(
    function* (i, j, prepared) {
      const tile = { i, j, prepared }
      live.push(tile)
      return tile
    },
    () => {}, [],
    (job, current) => new Promise(resolve => tasks.push({ job, current, resolve })),
  )
  patch.prefetch(0, 0)
  assert.equal(tasks.length, 4)
  for (const t of tasks) t.resolve(t.job)
  await Promise.resolve()
  patch(0, 0)
  // Four underfoot tiles plus at most one adjacent tile.
  assert.ok(live.length >= 4 && live.length <= 5)
  for (const tile of live.slice(0, 4)) assert.deepEqual(tile.prepared, { kind: 'tile', i: tile.i, j: tile.j })
  const stale = tasks.slice(4)
  patch(240, 240)
  assert.ok(stale.every(job => !job.current()))
  assert.ok(live.find(t => t.i === 10 && t.j === 10 && t.visible && !t.prepared))
})
