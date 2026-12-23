import assert from 'node:assert/strict'
import { realmMetrics, readiness } from '../src/server/realm-ops.js'

const status = { available: true, online: 1, capacity: 200 }
const sample = (metrics, at, online = 1) => metrics.sample({ ...status, online }, at)

export const opsSteps = {
  'a monitored realm with one active mage'(c) {
    c.metrics = realmMetrics('public')
    sample(c.metrics, 1000)
  },
  'a realm checkpoint fails and a party checkpoint succeeds'(c) {
    c.metrics.save('public', 'barrier', 15, false)
    c.metrics.save('party', 'background', 20, true)
    c.failed = sample(c.metrics, 6000)
  },
  'the dashboard reports the failed realm until its own checkpoint succeeds'(c) {
    assert.equal(readiness(c.failed, 6000).ready, false)
    c.metrics.save('public', 'background', 3, true)
    assert.equal(readiness(sample(c.metrics, 11000), 11000).ready, true)
  },
  'a fresh snapshot of an empty realm'(c) {
    c.empty = sample(realmMetrics('public'), 1000, 0)
  },
  'the operator checks it immediately and again after sixteen seconds'(c) {
    c.fresh = readiness(c.empty, 1000)
    c.stale = readiness(c.empty, 17000)
  },
  'the empty map starts ready and the stale report demands investigation'(c) {
    assert.equal(c.fresh.ready, true)
    assert.equal(c.stale.ready, false)
    assert.ok(c.stale.critical.includes('stale'))
  },
  'a short realm update that finished late after a long gap'(c) {
    c.metrics = realmMetrics('public', () => 6000)
    c.metrics.beginTick(50)
    c.metrics.tick(1, 5, 0)
    c.metrics.save('public', 'barrier', 70, true)
    c.metrics.beginTick(315)
    c.metrics.save('public', 'barrier', 4, true)
    c.metrics.tick(4, 8, 23)
    sample(c.metrics, 6000)
  },
  'the next five seconds of play run on time'(c) {
    for (let i = 0; i < 100; ++i) {
      c.metrics.beginTick(350 + i * 50)
      c.metrics.tick(1, 5, 0)
    }
    c.recovered = sample(c.metrics, 11000)
  },
  'the dashboard stays ready and separates the earlier wait from update work and synchronous saves'(c) {
    assert.deepEqual(readiness(c.recovered, 11000), { ready: true, critical: [], warnings: [] })
    assert.deepEqual(c.recovered.worstStall, {
      at: 6000, gapMs: 268, outsideMs: 260, updateMs: 8,
      outsideBarrierMs: 70, updateBarrierMs: 4, steps: 4, lateMs: 23,
    })
  },
}
