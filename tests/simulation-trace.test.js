import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { realmMetrics } from '../src/server/realm-ops.js'
import { simulationTrace } from './simulation-trace.js'

const status = { available: true, online: 2, capacity: 200 }
const total = phases => Object.entries(phases).reduce((sum, [key, ms]) => sum + (key.endsWith('Ms') ? ms : 0), 0)

test('a traced 50 ms tick covers two physics slices and preserves exact events, state and time', () => {
  const normal = createWorld()
  normal.publicRealm = true
  for (const id of ['one', 'two']) join(normal, id, 'Private Mage')
  const inputs = { one: { cast: 0, ax: 0, az: 12 }, two: { x: 1, jump: true } }
  const traced = structuredClone(normal)
  let ms = 100
  const trace = simulationTrace(() => ++ms)
  const ops = realmMetrics('vale', () => 6000, trace)
  ops.beginTick(ms)
  trace.beginRoom(ms)
  trace.phase('inputsMs')
  const changes = step(traced, inputs, 0.05, trace.phase)
  trace.phase('eventsMs')
  ops.simulation(ms - 100)
  ops.tick(1, ms - 100, 0)
  assert.deepEqual(changes, step(normal, inputs, 0.05))
  assert.deepEqual(JSON.parse(JSON.stringify(traced)), JSON.parse(JSON.stringify(normal)))
  assert.equal(ops.sample(status).worstStall, undefined)
  assert.deepEqual(trace.slowest.phases, {
    steps: 1, inputsMs: 1, worldMs: 2, playersMs: 2, dropsMs: 2, enemiesMs: 2,
    projectilesMs: 2, encountersMs: 2, eventsMs: 1, otherMs: 0,
  })
  assert.equal(total(trace.slowest.phases), trace.slowest.simulationMs)
  assert.ok(!JSON.stringify(trace.slowest).includes('Private Mage'))
})

test('admission, saves, broadcasts and idle callbacks never contribute to gameplay phases', () => {
  let ms = 0
  const trace = simulationTrace(() => ms)
  const ops = realmMetrics('vale', () => 6200, trace)
  ops.beginTick(0)
  trace.beginRoom(0)
  ms = 400
  trace.phase('eventsMs')
  ops.simulation(400)
  ops.tick(1, 400, 350)
  assert.equal(trace.slowest.simulationMs, 400)
  ops.resetStalls()
  assert.equal(trace.slowest, undefined)
  ops.beginTick(500)
  for (const start of [500, 530]) {
    trace.beginRoom(start)
    ms = start + 5.2
    trace.phase('inputsMs')
    ms += 2
    trace.phase('eventsMs')
    ops.simulation(7.5)
    ops.broadcast(6)
    ops.save('vale', 'barrier', 12, true)
  }
  ops.tick(1, 60, 10)
  const peak = ops.sample(status).worstStall
  assert.equal(peak.simulationMs, 15)
  assert.equal(peak.broadcastMs, 12)
  assert.equal(peak.updateBarrierMs, 24)
  assert.equal(peak.phases.steps, 2)
  assert.equal(peak.phases.inputsMs, 10.4)
  assert.equal(peak.phases.otherMs, 0.6)
  assert.equal(total(peak.phases), 15)
  ops.beginTick(890)
  ops.tick(2, 1, 200)
  assert.equal(ops.sample(status).worstStall.phases, undefined)
  assert.deepEqual(trace.slowest.phases, peak.phases)
})

test('the default server keeps its established snapshot with no local phase fields', () => {
  const ops = realmMetrics('vale', () => 6000)
  ops.beginTick(0)
  ops.simulation(123)
  ops.tick(1, 130, 80)
  const sample = ops.sample(status)
  assert.equal(sample.worstStall.simulationMs, 123)
  assert.ok(!Object.hasOwn(sample.worstStall, 'phases'))
  assert.ok(!Object.hasOwn(sample, 'slowestSimulation'))
})
