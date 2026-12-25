import test from 'node:test'
import assert from 'node:assert/strict'
import { localProfile } from '../src/client/local-profile.js'
import { gpuProfile } from '../src/render/gpu-profile.js'

function context() {
  const calls = []
  const query = {}
  const gl = {
    QUERY_RESULT_AVAILABLE: 0, QUERY_RESULT: 1,
    isContextLost: () => false,
    getExtension: () => ({ TIME_ELAPSED_EXT: 2, GPU_DISJOINT_EXT: 3 }),
    createQuery() { calls.push('create'); return query },
    deleteQuery(item) { assert.equal(item, query); calls.push('delete') },
    beginQuery(type, item) { assert.equal(type, 2); assert.equal(item, query); calls.push('begin') },
    endQuery(type) { assert.equal(type, 2); calls.push('end') },
    getParameter(type) { assert.equal(type, 3); calls.push('disjoint'); return gl.disjoint },
    getQueryParameter(item, type) {
      assert.equal(item, query)
      calls.push(type ? 'result' : 'available')
      return type ? 23500000 : gl.ready
    },
  }
  return { gl, calls }
}

test('GPU timer reuses one query, polls sparingly and never reads unavailable or disjoint results', () => {
  const { gl, calls } = context()
  const results = []
  const gpu = gpuProfile(gl, n => results.push(n))
  const tick = t => { gpu.begin(t); gpu.end() }
  tick(0)
  tick(16)
  tick(48)
  assert.deepEqual(calls, ['create', 'begin', 'end', 'available'])
  gl.ready = gl.disjoint = true
  tick(150)
  assert.equal(calls.at(-1), 'disjoint')
  assert.ok(!calls.includes('result'))
  gl.disjoint = false
  tick(530)
  tick(550)
  gpu.dispose()
  assert.deepEqual(results, [23.5])
  assert.equal(calls.filter(s => s === 'create').length, 1)
  assert.equal(calls.at(-1), 'delete')
})

test('the profiler snapshots live renderer counters, preserves overflow peaks and resets without tracking resources', () => {
  let t = 0
  const p = localProfile(() => t)
  const info = { render: { calls: 10, triangles: 900 }, memory: { geometries: 300, textures: 10 } }
  function draw() {
    const sample = p.frame(t, t)
    sample.scene()
    sample.actors()
    sample.effects()
    sample.transforms()
    sample.beginDraw(null)
    sample.endDraw(info)
    sample.finish(t)
  }
  p.start()
  draw()
  t = 2400
  info.render.calls = 12
  info.render.triangles = 700
  info.memory.geometries = 275
  info.memory.textures = 15
  draw()
  info.memory.textures = 400
  assert.equal(p.read().frame.max, 2400)
  assert.equal(p.read().frame.p99, '≥1023')
  assert.deepEqual(p.read().resources, { calls: 11, triangles: 800, geometries: 300, textures: 15 })
  p.start()
  assert.equal(p.read().resources, null)
  assert.equal(p.read().actors, null)
  p.reset()
})

test('A restricted timer or lost context leaves the local CPU breakdown usable', () => {
  for (const gl of [null, { getExtension() { throw new Error('restricted') } },
    { ...context().gl, isContextLost: () => true }]) {
    const profile = localProfile(() => 5)
    profile.start()
    const sample = profile.frame(0, 0)
    sample.scene()
    sample.beginDraw(gl)
    sample.endDraw()
    sample.finish(6)
    profile.stop()
    assert.equal(profile.read().client.mean, 6)
    assert.equal(profile.read().gpu, null)
  }
})

test('The test is idle by default, stops after a minute of play and forgets the sample on reset', () => {
  const { gl, calls } = context()
  let time = 0
  const profile = localProfile(() => time)
  assert.equal(profile.read(), null)
  assert.equal(profile.frame(0, 0), undefined)
  profile.start()
  for (time = 0; time <= 60000; time += 50) {
    const sample = profile.frame(time, time)
    if (!sample) break
    sample.scene()
    sample.beginDraw(gl)
    sample.endDraw()
    sample.finish(time)
  }
  assert.equal(time, 60000)
  assert.equal(profile.running, false)
  assert.equal(calls.at(-1), 'delete')
  const sample = profile.read()
  assert.equal(sample.hitches50, 1200)
  assert.equal(sample.hitches250, 0)
  assert.equal(sample.frame.p95, 50)
  profile.received(61000)
  profile.frame(61000, 61000)
  assert.deepEqual(profile.read(), sample)
  profile.start()
  assert.equal(profile.read().frame, null)
  profile.reset()
  assert.equal(profile.read(), null)
})
