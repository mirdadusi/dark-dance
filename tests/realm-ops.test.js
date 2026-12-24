import test from 'node:test'
import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import { createServer } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { realmClock } from '../src/server/realm-clock.js'
import { intervalMs, opsFile, readiness, realmMetrics, realmOps } from '../src/server/realm-ops.js'
import { dashboard, readDashboard } from '../src/server/realm-dashboard.js'

const realm = { available: true, online: 2, capacity: 200 }
async function directory(t) {
  const dir = await mkdtemp(join(tmpdir(), 'velthrain-ops-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('Operator windows count every attempt, bound percentile storage and clear on rotation', () => {
  let at = 1000
  const metrics = realmMetrics('vale', () => at)
  metrics.sample(realm)
  for (let i = 0; i < 100; ++i) metrics.tick(1, i, i - 80)
  metrics.save('unknown-party', 'background', 371, false)
  metrics.save('vale', 'barrier', 712, true)
  for (let i = 1; i <= 256; ++i) metrics.save('vale', 'barrier', i, true)
  metrics.delivery(0, false)
  metrics.delivery(300000, true)
  metrics.disconnect(1000)
  metrics.disconnect(1006)
  metrics.reconnect()
  at += intervalMs
  const s = metrics.sample(realm)
  assert.deepEqual(s.tick, { count: 100, p95: 94, p99: 98, max: 99 })
  assert.equal(s.speedPct, 100)
  assert.equal(s.lateMs, 19)
  assert.deepEqual(s.barrier, { count: 257, p95: 244, p99: 254, max: 712 })
  assert.equal(s.background.count, 1)
  assert.equal(s.saveAgeMs, intervalMs)
  assert.deepEqual([s.attempts, s.skipped, s.peakBytes], [2, 1, 300000])
  assert.deepEqual([s.disconnects, s.abnormal, s.reconnects], [2, 1, 1])
  assert.ok(!JSON.stringify(s).includes('unknown-party'))
  assert.deepEqual(readiness(s, at), {
    ready: true, critical: [], warnings: ['save-errors', 'save-latency', 'tick-budget', 'delivery'],
  })
  const fresh = metrics.sample(realm)
  assert.deepEqual([fresh.attempts, fresh.failures, fresh.barrier.count, fresh.tick.max], [0, 0, 0, 0])
})

test('one synchronous second warns even if the operation falls out of the percentile ring', () => {
  for (const delay of [999.9, 1000]) {
    const ops = realmMetrics('vale', () => 5000)
    ops.save('party', 'barrier', delay, true)
    for (let i = 0; i < 256; i++) ops.save('vale', 'barrier', 1, true)
    const report = readiness(ops.sample(realm), 5000)
    assert.deepEqual(report.warnings, delay === 1000 ? ['save-stall'] : [])
    assert.equal(report.ready, true)
  }
})

test('Asynchronous saves keep their own failures, peaks, rotation and reset', () => {
  let at = 10000
  const ops = realmMetrics('vale', () => at)
  const trace = { start: 10, captured: 13, written: 16, bytes: 800, gameplay: true, extra: 'private' }
  ops.save('vale', 'progress', 1000, false, trace)
  ops.save('party', 'background', 1100, true)
  ops.save('party', 'barrier', 12, true, trace)
  const first = ops.sample(realm)
  assert.equal(first.failed, true)
  assert.equal(first.failures, 1)
  assert.equal(first.barrier.count, 1)
  assert.equal(first.background.count, 1)
  assert.equal(first.progress.count, 1)
  assert.equal(first.slowestSave.totalMs, 12)
  assert.deepEqual(first.slowestProgress, {
    at, ok: false, gameplay: true, bytes: 800, totalMs: 1000,
    captureMs: 3, writeMs: 3, flushMs: 994, publishMs: 0,
  })
  assert.deepEqual(readiness(first, at).warnings, ['save-errors', 'progress-delay'])
  at += 1000
  ops.save('vale', 'progress', 999.9, true, trace)
  const next = ops.sample(realm)
  assert.equal(next.saveAgeMs, 0)
  assert.equal(next.failed, false)
  assert.equal(next.progress.max, 999.9)
  assert.deepEqual(next.slowestProgress, first.slowestProgress)
  assert.deepEqual(readiness(next, at).warnings, [])
  at += 300000
  assert.equal(ops.sample(realm).slowestProgress, undefined)
  ops.save('vale', 'progress', 100, true, trace)
  ops.resetStalls()
  assert.equal(ops.sample(realm).slowestProgress, undefined)
})

test('Failed save phases include only the elapsed work and reset after admission', () => {
  let at = 10000
  const ops = realmMetrics('vale', () => at)
  ops.save('private', 'barrier', 92.07, false, {
    start: 50, bytes: 800, captured: 53.02, written: 54.07, gameplay: true, extra: 'private',
  })
  const peak = ops.sample(realm).slowestSave
  assert.deepEqual(peak, {
    at, ok: false, gameplay: true, bytes: 800, totalMs: 92.1,
    captureMs: 3, writeMs: 1, flushMs: 88, publishMs: 0,
  })
  at += 1000
  ops.save('vale', 'barrier', 3, true, { start: 500, gameplay: false })
  assert.deepEqual(ops.sample(realm).slowestSave, peak)
  ops.resetStalls()
  assert.equal(ops.sample(realm).slowestSave, undefined)
  ops.save('vale', 'barrier', 8, false, { start: 600, gameplay: false })
  assert.deepEqual(ops.sample(realm).slowestSave, {
    at, ok: false, gameplay: false, bytes: 0, totalMs: 8,
    captureMs: 8, writeMs: 0, flushMs: 0, publishMs: 0,
  })
})

test('Peak interval separates waits from update work across window boundaries and expires', () => {
  let at = 9000
  const ops = realmMetrics('vale', () => at)
  ops.beginTick(50)
  ops.tick(1, 5, 0)
  ops.save('private-party', 'barrier', 12, true)
  assert.equal(ops.sample(realm).worstStall, undefined)
  ops.save('vale', 'barrier', 8, true)
  ops.beginTick(100)
  ops.save('vale', 'background', 800, true)
  ops.save('private-party', 'barrier', 45, false)
  ops.tick(1, 120, 70)
  const first = ops.sample(realm)
  assert.deepEqual(first.worstStall, {
    at, gapMs: 165, outsideMs: 45, updateMs: 120,
    outsideBarrierMs: 20, updateBarrierMs: 45, steps: 1, lateMs: 70,
  })
  assert.ok(!JSON.stringify(first).includes('private-party'))
  at += intervalMs
  ops.beginTick(221)
  ops.tick(3, 70, 41)
  assert.deepEqual(ops.sample(realm).worstStall, first.worstStall)
  at += 59 * intervalMs
  const next = ops.sample(realm).worstStall
  assert.deepEqual(next, {
    at: 14000, gapMs: 71, outsideMs: 1, updateMs: 70,
    outsideBarrierMs: 0, updateBarrierMs: 0, steps: 3, lateMs: 41,
  })
  at += intervalMs
  assert.equal(ops.sample(realm).worstStall, undefined)
})

test('A host suspension survives deadline reset and a larger stall replaces the peak without changing prior reports', () => {
  const ops = realmMetrics('vale', () => 6000)
  const clock = realmClock(0)
  function run(start) {
    const { steps, deadline } = clock(start)
    ops.beginTick(start)
    ops.tick(steps, 5, Math.max(0, start + 5 - deadline))
    return ops.sample(realm)
  }
  assert.equal(run(50).worstStall, undefined)
  const late = run(355)
  const suspended = run(2500)
  assert.deepEqual(late.worstStall, {
    at: 6000, gapMs: 305, outsideMs: 300, updateMs: 5,
    outsideBarrierMs: 0, updateBarrierMs: 0, steps: 4, lateMs: 60,
  })
  assert.deepEqual(suspended.worstStall, {
    at: 6000, gapMs: 2145, outsideMs: 2140, updateMs: 5,
    outsideBarrierMs: 0, updateBarrierMs: 0, steps: 4, lateMs: 0,
  })
})

test('A measured run can discard warm-up peaks, previous completion and pending barrier time', () => {
  const ops = realmMetrics('vale', () => 6000)
  ops.beginTick(50)
  ops.tick(1, 200, 150)
  assert.equal(ops.sample(realm).worstStall.gapMs, 200)
  ops.save('vale', 'barrier', 120, true)
  ops.resetStalls()
  ops.beginTick(1200)
  ops.tick(1, 5, 0)
  assert.equal(ops.sample(realm).worstStall, undefined)
  ops.beginTick(1250)
  ops.tick(1, 75, 25)
  const peak = ops.sample(realm).worstStall
  assert.equal(peak.gapMs, 120)
  assert.equal(peak.outsideBarrierMs, 0)
})

test('Peak totals cover every active room, exclude saves and reset between updates and trials', () => {
  const ops = realmMetrics('vale', () => 6000)
  ops.beginTick(10)
  ops.simulation(31)
  ops.broadcast(13)
  ops.tick(1, 45, 0)
  ops.save('vale', 'barrier', 17, true)
  ops.beginTick(95)
  ops.simulation(11)
  ops.save('vale', 'barrier', 25, true)
  ops.broadcast(16)
  ops.simulation(12.04)
  ops.broadcast(21.33)
  ops.tick(2, 90, 30)
  const first = ops.sample(realm).worstStall
  assert.deepEqual(first, {
    at: 6000, gapMs: 130, outsideMs: 40, updateMs: 90, steps: 2, lateMs: 30,
    outsideBarrierMs: 17, updateBarrierMs: 25, simulationMs: 23, broadcastMs: 37.3,
  })
  ops.beginTick(200)
  ops.simulation(126)
  ops.tick(3, 140, 50)
  const second = ops.sample(realm).worstStall
  assert.equal(second.simulationMs, 126)
  assert.equal(second.broadcastMs, 0)
  assert.equal(first.broadcastMs, 37.3)
  ops.beginTick(350)
  ops.simulation(20)
  ops.resetStalls()
  ops.beginTick(500)
  ops.broadcast(54)
  ops.tick(1, 55, 5)
  const retry = ops.sample(realm).worstStall
  assert.equal(retry.simulationMs, 0)
  assert.equal(retry.broadcastMs, 54)
})

test('Dashboard accepts earlier snapshots and restricts a retained interval to known numeric fields', async t => {
  const dir = await directory(t)
  const ops = realmMetrics('vale')
  const write = data => writeFile(join(dir, opsFile), JSON.stringify(data), { mode: 0o600 })
  const host = { cpuPct: 0, rssMiB: 10, loopP99Ms: 20, freeMiB: 4096 }
  await write({ ...ops.sample(realm), ...host })
  assert.equal(readDashboard(dir).ready, true)
  ops.beginTick(10)
  ops.tick(1, 100, 50)
  ops.sample(realm)
  const raw = { ...ops.sample(realm), ...host }
  const { progress, ...older } = raw
  await write(older)
  assert.doesNotMatch(dashboard(readDashboard(dir)), /Progress save/)
  await write(raw)
  const report = readDashboard(dir)
  assert.deepEqual(report.warnings, [])
  assert.match(dashboard(report), /Recent peak.*100 ms/)
  assert.match(dashboard(report), /Outside update.*0 ms.*synchronous saves.*0 ms/)
  assert.match(dashboard(report), /Inside update.*100 ms.*synchronous saves.*0 ms/)
  assert.doesNotMatch(dashboard(report), /Input and simulation/)
  const split = { ...raw.worstStall, simulationMs: 42, broadcastMs: 36.2 }
  await write({ ...raw, worstStall: split })
  assert.match(dashboard(readDashboard(dir)), /Input and simulation.*42 ms.*broadcast.*36.2 ms/)
  const save = {
    at: raw.at, totalMs: 59, bytes: 17292, gameplay: true, ok: true,
    captureMs: 3, writeMs: 10, flushMs: 45, publishMs: 1,
  }
  await write({ ...raw, slowestSave: save })
  assert.match(dashboard(readDashboard(dir)), /Gameplay save.*59 ms.*17292 bytes[\s\S]*flush 45 ms/)
  await write({ ...raw, slowestProgress: save })
  assert.match(dashboard(readDashboard(dir)), /Progress save[\s\S]*Slowest asynchronous checkpoint[\s\S]*flush 45 ms/)
  for (const invalid of [
    { ...older, extraWrites: 1 }, { ...raw, extraWrites: -1 }, { ...raw, extraWrites: 1 },
    { ...older, slowestProgress: save }, { ...raw, progress: { ...progress, path: 'private' } },
    { ...raw, slowestProgress: { ...save, gameplay: false } },
    { ...raw, slowestProgress: { ...save, name: 'private' } },
    { ...raw, slowestProgress: { ...save, at: raw.at + 1 } },
  ]) {
    await write(invalid)
    assert.throws(() => readDashboard(dir))
  }
  for (const slowestSave of [
    null, { ...save, path: 'private' }, { ...save, flushMs: -1 }, { ...save, at: raw.at + 1 },
    { ...save, ok: 1 }, { ...save, bytes: 72.5 }, { ...save, gameplay: 'private' }, { ...save, writeMs: undefined },
  ]) {
    await write({ ...raw, slowestSave })
    assert.throws(() => readDashboard(dir))
  }
  for (const worstStall of [
    123, null, { ...raw.worstStall, secret: 'private' }, { ...raw.worstStall, steps: 'private' },
    { ...raw.worstStall, broadcastMs: 10 }, { ...raw.worstStall, simulationMs: 10 },
    { ...split, broadcastMs: -1 }, { ...split, secret: 'private' }, { ...split, simulationMs: 'private' },
  ]) {
    await write({ ...raw, worstStall })
    assert.throws(() => readDashboard(dir))
  }
})

test('Idle time cannot create an overdue save or hide an unresolved write failure', () => {
  const ops = realmMetrics('vale', () => 48000)
  const idle = { ...realm, online: 0 }
  ops.sample(idle, 1)
  assert.equal(ops.sample(realm, 30000).unsavedMs, 0)
  const due = ops.sample(realm, 47000)
  assert.deepEqual(readiness(due, 47000).critical, ['save-overdue'])
  ops.save('vale', 'barrier', 7, false)
  assert.deepEqual(readiness(ops.sample(idle, 48000), 48000).critical, ['save-failed'])
  ops.save('vale', 'background', 15, true)
  const s = ops.sample(realm, 49000)
  assert.equal(s.saveAgeMs, 1000)
  assert.equal(readiness(s, 49000).ready, true)
  assert.deepEqual(readiness({ ...s, freeMiB: 120 }, 49000).critical, ['disk-critical'])
  assert.deepEqual(readiness({ ...s, freeMiB: 900 }, 49000).warnings, ['disk-low'])
})

test('A private terminal reads only the aggregate file and reports stopped or malformed data', async t => {
  const dir = await directory(t)
  const target = join(dir, opsFile)
  const cli = (...args) => spawnSync(process.execPath, ['tools/realm-ops.mjs', ...args], {
    env: { ...process.env, VELTHRAIN_DATA_DIR: dir }, encoding: 'utf8', timeout: 5000,
  })
  const monitor = realmOps(dir, 'vale', () => ({ ...realm, name: 'private' }), () => {})
  t.after(() => monitor.close())
  assert.equal(cli().status, 2)
  await monitor.start()
  assert.equal((await stat(target)).mode & 0o777, 0o600)
  // Keep the command's successful response deterministic even if the
  // developer's disk is below the warning threshold.
  const raw = JSON.parse(await readFile(target, 'utf8'))
  assert.ok(raw.freeMiB >= 0)
  raw.freeMiB = 4096
  await writeFile(target, JSON.stringify(raw))
  const ok = cli('--json')
  assert.equal(ok.status, 0)
  assert.equal(JSON.parse(ok.stdout).ready, true)
  assert.ok(!ok.stdout.includes('private'))
  const sample = JSON.parse(ok.stdout)
  assert.equal(sample.capacity, 200)
  assert.ok(sample.rssMiB > 0 && sample.freeMiB > 0)
  await monitor.close()
  assert.deepEqual(await readdir(dir), [opsFile])
  assert.ok(readDashboard(dir).critical.includes('stopped'))
  const stopped = cli('--data-dir', dir)
  assert.equal(stopped.status, 2)
  assert.match(stopped.stdout, /NOT READY/)
  await writeFile(target, JSON.stringify({ ...raw, secret: 'private' }))
  const denied = cli('--json')
  assert.equal(denied.status, 2)
  assert.ok(!denied.stdout.includes('private'))
  assert.deepEqual(JSON.parse(denied.stdout).critical, ['unavailable'])
  await writeFile(target, JSON.stringify(raw))
  if (process.platform !== 'win32') {
    await chmod(target, 0o644)
    assert.throws(() => readDashboard(dir))
    await rm(target)
    await writeFile(join(dir, 'other'), JSON.stringify(raw), { mode: 0o600 })
    await symlink('other', target)
    assert.throws(() => readDashboard(dir))
  }
})

test('An unavailable snapshot writer never interrupts gameplay and can recover', async t => {
  const path = join(await directory(t), 'missing')
  const logs = []
  const monitor = realmOps(path, 'vale', () => realm, message => logs.push(message))
  t.after(() => monitor.close())
  await monitor.start()
  await monitor.start()
  assert.deepEqual(logs, ['Velthrain realm monitor snapshot-write-failed'])
  await mkdir(path)
  await monitor.start()
  assert.ok(readDashboard(path).available)
  assert.ok(!logs.at(-1).includes('snapshot-write-failed'))
})

test('A duplicate bind leaves the HTTP error with the launcher and starts no rooms', async t => {
  const dir = await directory(t)
  const owner = createServer().listen(0, '127.0.0.1')
  t.after(() => owner.close())
  await once(owner, 'listening')
  const other = createServer()
  const original = other.listeners('listening')
  const stop = attachRooms(other, { dataDir: dir })
  t.after(stop)
  assert.equal(other.realmStatus().available, false)
  const failed = once(other, 'error')
  other.listen(owner.address().port, '127.0.0.1')
  assert.equal((await failed)[0].code, 'EADDRINUSE')
  assert.equal(other.listenerCount('upgrade'), 0)
  stop()
  assert.deepEqual(other.listeners('listening'), original)
  assert.deepEqual(await readdir(dir), [])
})

test('An already listening host starts immediately and can detach without creating a world', async t => {
  const dir = await directory(t)
  const http = createServer().listen(0, '127.0.0.1')
  t.after(() => http.close())
  await once(http, 'listening')
  const stop = attachRooms(http, { dataDir: dir })
  t.after(stop)
  assert.equal(http.realmStatus().available, true)
  assert.ok(http.listenerCount('upgrade') > 0)
  assert.deepEqual(await readdir(dir), [])
  stop()
  assert.equal(http.listenerCount('upgrade'), 0)
  assert.equal(http.realmStatus().available, false)
})

test('Published host exposes no ops route and keeps health and player counts compatible', {
  timeout: 20000, skip: !existsSync('dist/index.html'),
}, async t => {
  for (const disabled of [true, false]) {
    const dir = await directory(t)
    const temp = createServer().listen(0, '127.0.0.1')
    await once(temp, 'listening')
    const port = temp.address().port
    await new Promise(resolve => temp.close(resolve))
    const env = {
      ...process.env, HOST: '127.0.0.1', PORT: String(port), VELTHRAIN_DATA_DIR: dir,
      VELTHRAIN_PUBLIC_URL: 'https://test.invalid/', VELTHRAIN_REALM_SIZE: '200', VELTHRAIN_HOST_KEY: '',
      VELTHRAIN_DIAGNOSTICS: '0',
    }
    delete env.VELTHRAIN_OPS
    delete env.DARK_DANCE_OPS
    if (disabled) env.VELTHRAIN_OPS = '0'
    const child = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
    const exit = once(child, 'exit')
    try {
      await Promise.race([once(child.stdout, 'data'), exit.then(() => assert.fail('Host stopped'))])
      const request = path => fetch('http://127.0.0.1:' + port + path)
      assert.equal((await request('/health')).status, 200)
      assert.deepEqual(await (await request('/realm-status')).json(), { ...realm, online: 0 })
      assert.equal((await request('/' + opsFile)).status, 404)
      assert.equal((await request('/' + opsFile + '.pending')).status, 404)
    } finally {
      child.kill()
      await exit
    }
    if (disabled) assert.equal(existsSync(join(dir, opsFile)), false)
    else assert.equal(readDashboard(dir).stopped, true)
  }
})

test('Real public room measures committed joins, delivery and disconnects without session identifiers', { timeout: 8000 }, async t => {
  const dir = await directory(t)
  const metrics = realmMetrics(PUBLIC_CODE)
  const http = createServer()
  let starts = 0, simulations = 0, broadcasts = 0
  const ops = {
    ...metrics,
    beginTick(start) {
      assert.ok(Number.isFinite(start))
      starts++
      metrics.beginTick(start)
    },
    simulation(ms) {
      assert.ok(Number.isFinite(ms) && ms >= 0)
      simulations++
      metrics.simulation(ms)
    },
    broadcast(ms) {
      assert.ok(Number.isFinite(ms) && ms >= 0)
      broadcasts++
      metrics.broadcast(ms)
    },
  }
  const stop = attachRooms(http, { dataDir: dir, ops })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const host = '127.0.0.1:' + http.address().port
  const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host })
  try {
    await once(ws, 'open')
    ws.send(JSON.stringify({
      type: 'account', action: 'register', name: 'Sanne', conduct: true,
      password: 'local-test-only', stream: 2, packed: 1, reconnect: 1,
    }))
    let welcome
    for await (const [packet] of on(ws, 'message', { signal: t.signal })) {
      const message = JSON.parse(packet)
      if (message.type === 'welcome') welcome = message
      if (message.type === 'state') break
      assert.notEqual(message.type, 'error')
    }
    assert.ok(welcome?.ticket)
    const sample = metrics.sample(http.realmStatus())
    assert.equal(sample.online, 1)
    assert.ok(sample.attempts && sample.steps && sample.tick.count && sample.barrier.count)
    const save = sample.slowestSave
    assert.ok(save.ok && !save.gameplay && save.bytes > 0)
    assert.equal(save.totalMs, sample.barrier.max)
    assert.ok(Math.abs(save.captureMs + save.writeMs + save.flushMs + save.publishMs - save.totalMs) < .3)
    assert.equal(starts, sample.tick.count)
    assert.ok(simulations > 0)
    assert.equal(broadcasts, simulations)
    assert.equal(sample.failed, false)
    assert.ok(Number.isInteger(sample.saveAgeMs))
    for (const secret of ['Sanne', welcome.id, welcome.ticket]) assert.ok(!JSON.stringify(sample).includes(secret))
    ws.close(1000)
    await once(ws, 'close')
    for (let i = 0; i < 50 && http.realmStatus().online; i++) await wait(10)
    const left = metrics.sample(http.realmStatus())
    assert.deepEqual([left.online, left.disconnects, left.abnormal], [0, 1, 0])
    assert.ok(left.barrier.count > 0)
  } finally {
    ws.terminate()
    stop()
    http.close()
  }
})

test('A delayed copy costs an extra write but saves progress once', async t => {
  const dir = await directory(t)
  const ops = realmMetrics('vale')
  ops.save('vale', 'progress', 86, true, { start: 0, gameplay: true, extraWrite: true })
  const window = ops.sample(realm)
  assert.equal(window.progress.count, 1)
  assert.equal(window.extraWrites, 1)
  await writeFile(join(dir, opsFile), JSON.stringify({
    ...window, cpuPct: 0, rssMiB: 10, loopP99Ms: 20, freeMiB: 4096,
  }), { mode: 0o600 })
  assert.match(dashboard(readDashboard(dir)), /Extra public writes +1/)
  assert.equal(ops.sample(realm).extraWrites ?? 0, 0)
})
