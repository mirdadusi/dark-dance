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
import { intervalMs, opsFile, readiness, realmMetrics, realmOps } from '../src/server/realm-ops.js'
import { readDashboard } from '../src/server/realm-dashboard.js'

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
  const stop = attachRooms(http, { dataDir: dir, ops: metrics })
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
