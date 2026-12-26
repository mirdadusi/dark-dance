import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { attachRooms } from '../src/rooms.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { realmMetrics, readiness } from '../src/server/realm-ops.js'
import { simulationTrace } from './simulation-trace.js'

const status = { available: true, online: 1, capacity: 200 }
const sample = (metrics, at, online = 1) => metrics.sample({ ...status, online }, at)

export const opsSteps = {
  'a local trace of two simulation steps during a late fight'(c) {
    c.at = 6000
    c.trace = simulationTrace(() => c.ms)
    c.metrics = realmMetrics('vale', () => c.at, c.trace)
    c.metrics.beginTick(50)
    c.trace.beginRoom(50)
    for (const ms of [50, 130]) {
      c.ms = ms + 5
      c.trace.phase('inputsMs')
      c.ms = ms + 79
      c.trace.phase('enemiesMs')
      c.ms++
      c.trace.phase('eventsMs')
    }
    c.metrics.simulation(160)
    c.metrics.tick(2, 160, 60)
    c.first = sample(c.metrics, c.at).worstStall
  },
  'another callback waits longer but simulates faster'(c) {
    c.at += 5000
    c.metrics.beginTick(500)
    c.trace.beginRoom(500)
    c.ms = 503
    c.trace.phase('inputsMs')
    c.trace.phase('eventsMs')
    c.metrics.simulation(3)
    c.metrics.broadcast(1)
    c.metrics.tick(1, 4, 240)
    c.latest = sample(c.metrics, c.at)
  },
  'the longest gap keeps its own timings and the expensive fight stays identifiable'(c) {
    const gap = c.latest.worstStall
    assert.equal(gap.gapMs, 294)
    assert.equal(gap.simulationMs, 3)
    assert.equal(gap.phases.steps, 1)
    assert.equal(gap.phases.inputsMs, 3)
    assert.equal(gap.phases.enemiesMs, 0)
    assert.equal(c.first.phases.steps, 2)
    assert.equal(c.first.phases.enemiesMs, 148)
    assert.equal(c.first.phases.inputsMs, 10)
    assert.equal(c.first.phases.eventsMs, 2)
    assert.deepEqual(c.trace.slowest, { at: 6000, simulationMs: 160, phases: c.first.phases })
  },
  'an operator watching a party update while the Vale saves a reward'(c) {
    c.clock = 6000
    c.metrics = realmMetrics('vale', () => c.clock)
    c.metrics.beginTick(4000)
    c.metrics.tick(1, 5, 0)
  },
  'the asynchronous reward flush completes after four seconds'(c) {
    c.metrics.save('vale', 'progress', 4010, true, {
      gameplay: true, bytes: 420000, start: 0, captured: 4, written: 6, flushed: 4006,
    })
    c.metrics.beginTick(4050)
    c.metrics.tick(1, 55, 5)
    c.latest = sample(c.metrics, c.clock)
  },
  'the dashboard reports a delayed reward without charging that wait to the host update'(c) {
    const report = readiness(c.latest, c.clock)
    assert.ok(report.ready && report.warnings.includes('progress-delay'))
    assert.ok(!report.warnings.includes('save-stall'))
    assert.deepEqual(c.latest.progress, { count: 1, p95: 4010, p99: 4010, max: 4010 })
    assert.equal(c.latest.slowestProgress.flushMs, 4000)
    assert.equal(c.latest.slowestSave, undefined)
    assert.equal(c.latest.worstStall.gapMs, 100)
    assert.equal(c.latest.worstStall.outsideBarrierMs, 0)
    assert.equal(c.latest.worstStall.updateBarrierMs, 0)
  },
  'a successful four-second reward save followed by a hundred fast commits'(c) {
    c.clock = 6000
    c.metrics = realmMetrics('vale', () => c.clock)
    c.metrics.save('vale', 'barrier', 4376.4, true, {
      gameplay: true, bytes: 521134, start: 0, captured: 2.4, written: 2.6, flushed: 4376.1,
    })
    for (let i = 0; i < 100; i++) c.metrics.save('vale', 'barrier', 2, true)
  },
  'the operator checks that window and a later window with only a slow background write'(c) {
    const first = sample(c.metrics, c.clock)
    assert.equal(first.barrier.p95, 2)
    c.first = readiness(first, c.clock)
    c.clock += 5000
    c.metrics.save('vale', 'background', 4622, true)
    c.later = sample(c.metrics, c.clock)
  },
  'only the first window warns of a blocking save and the latest world stays available'(c) {
    assert.equal(c.first.ready, true)
    assert.ok(c.first.warnings.includes('save-stall'))
    assert.ok(!c.first.warnings.includes('save-latency'))
    assert.ok(!readiness(c.later, c.clock).warnings.includes('save-stall'))
    assert.equal(c.later.slowestSave.flushMs, 4373.5)
  },
  'a gameplay checkpoint that spends most of its time flushing the file'(c) {
    c.clock = 6000
    c.metrics = realmMetrics('vale', () => c.clock)
    c.metrics.beginTick(100)
    c.metrics.save('vale', 'barrier', 310, true, {
      gameplay: true, bytes: 420000, start: 100, captured: 106, written: 110, flushed: 409,
    })
    c.metrics.tick(1, 320, 270)
    sample(c.metrics, c.clock)
  },
  'a longer simulation and a slower background save follow'(c) {
    c.clock += 5000
    c.metrics.beginTick(470)
    c.metrics.simulation(500)
    c.metrics.tick(1, 500, 450)
    c.metrics.save('vale', 'background', 800, true)
    c.latest = sample(c.metrics, c.clock)
  },
  'the operator can still see the gameplay save phases until the private history expires'(c) {
    assert.equal(c.latest.worstStall.simulationMs, 500)
    assert.deepEqual(c.latest.slowestSave, {
      at: 6000, totalMs: 310, ok: true, gameplay: true, bytes: 420000,
      captureMs: 6, writeMs: 4, flushMs: 299, publishMs: 1,
    })
    assert.equal(sample(c.metrics, 306000).slowestSave, undefined)
  },
  async 'an unreadable public world in a private game directory'(c) {
    c.dir = await mkdtemp(join(tmpdir(), 'velthrain-unreadable-'))
    c.actor = { dispose: () => rm(c.dir, { recursive: true, force: true }) }
    c.file = join(c.dir, PUBLIC_CODE + '.dd-world.json')
    await writeFile(c.file, 'incomplete')
  },
  async 'the host binds its port and reports readiness before any login'(c) {
    const http = createServer()
    const stop = attachRooms(http, { dataDir: c.dir })
    try {
      http.listen(0, '127.0.0.1')
      await once(http, 'listening')
      c.status = http.realmStatus()
    } finally {
      stop()
      http.close()
    }
  },
  async 'public admission is closed and the original file survives shutdown'(c) {
    assert.equal(c.status.available, false)
    assert.equal(c.status.online, 0)
    assert.equal(await readFile(c.file, 'utf8'), 'incomplete')
  },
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
