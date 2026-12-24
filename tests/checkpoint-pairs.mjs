// Run with node tests/checkpoint-pairs.mjs on an idle machine with Git and tar.
// Compare the two synchronous save paths on identical frames. Neither timing
// nor a particular speedup is a correctness assertion.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resumeHero } from '../src/core/sim.js'
import { partyStore } from '../src/server/party-store.js'

const baselineCommit = '0515f6f1ffa8ab6e3b106f1dace17672bd578dd5'
const count = 200
const warm = 12
const samples = 160
const dt = 0.05
const hex = (i, n) => i.toString(16).padStart(n, '0')
const round = ms => Math.round(ms * 1000) / 1000
const percentile = (values, p) => round(values.slice().sort((a, b) => a - b)[Math.ceil(p * values.length) - 1])

// Use the original world and admission model even when the working tree has
// changed. Its simulation and storage imports use only Node and local modules.
async function baselineSource(temp) {
  const dir = pathJoin(temp, 'source')
  mkdirSync(dir)
  const files = execFileSync('git', ['archive', '--format=tar', baselineCommit, 'src', 'package.json'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    maxBuffer: 16 * 1024 * 1024,
  })
  execFileSync('tar', ['-xf', '-', '-C', dir], { input: files })
  const load = file => import(pathToFileURL(pathJoin(dir, 'src', file)))
  const sim = await load('core/sim.js')
  const { PUBLIC_CODE, indexCitizens } = await load('server/citizens.js')
  const { WAYPOINTS } = await load('world/places.js')
  const { partyStore } = await load('server/party-store.js')
  return { sim, PUBLIC_CODE, indexCitizens, WAYPOINTS, partyStore }
}

function writer(dir, open, resume, traced) {
  return {
    dir, open, resume, store: open(dir),
    elapsed: [], cpu: [], user: 0, system: 0, first: [], second: [],
    phases: traced ? { capture: [], write: [], flush: [], closeRename: [] } : null,
  }
}

function populate(room, source) {
  const { world, accounts } = room
  assert.equal(world.publicRealm, true)
  world.lootSeed = 123456789
  room.members = new Set()
  const ids = [], inputs = {}
  for (let i = 0; i < count; i++) {
    const id = 'p' + hex(i, 16)
    const hash = hex(i, 64)
    const hero = source.sim.join(world, id, 'Guest' + i)
    const profile = {
      version: 1, salt: hex(i, 32), verifier: hex(i, 64),
      friends: [], requests: [], blocked: [],
    }
    accounts.set(hash, { hero, cycle: world.cycle, drops: [], profile })
    room.members.add({ id, hash })
    ids.push(id)
    inputs[id] = { action: 'travel:1' }
  }
  source.indexCitizens(room)
  source.sim.step(world, inputs, dt)
  const target = source.WAYPOINTS[1]
  assert.equal(Object.keys(world.players).length, count)
  assert.ok(Object.values(world.players).every(p => Math.hypot(p.x - target.x, p.z - target.z) <= 5))
  return { ids, inputs, target }
}

function checkpoint(arm, room, frame, first) {
  const prior = process.cpuUsage()
  const start = performance.now()
  const trace = arm.phases ? { start, gameplay: true } : undefined
  arm.store.saveProgress(room, trace)
  const end = performance.now()
  const cpu = process.cpuUsage(prior)
  const elapsed = end - start
  if (!frame) arm.coldMs = round(elapsed)
  if (frame < warm) return
  if (trace) {
    const { captured, written, flushed } = trace
    assert.ok(start <= captured && captured <= written && written <= flushed && flushed <= end)
    arm.phases.capture.push(captured - start)
    arm.phases.write.push(written - captured)
    arm.phases.flush.push(flushed - written)
    arm.phases.closeRename.push(end - flushed)
  }
  arm.elapsed.push(elapsed)
  arm.cpu.push((cpu.user + cpu.system) / 1000)
  arm.user += cpu.user
  arm.system += cpu.system
  const order = first ? arm.first : arm.second
  order.push(elapsed)
}

async function measure(room, source, baseline, candidate, signal) {
  const { ids, inputs, target } = populate(room, source)
  const { world } = room
  let casts = 0, shots = 0
  for (let frame = 0; frame < warm + samples; frame++) {
    signal.throwIfAborted()
    const begin = performance.now()
    for (const [i, id] of ids.entries()) {
      const p = world.players[id]
      const angle = i * 2.39996323 + frame * dt * 0.95
      const x = target.x + 1.8 * Math.cos(angle) - p.x
      const z = target.z + 1.8 * Math.sin(angle) - p.z
      const length = Math.max(0.25, Math.hypot(x, z))
      inputs[id] = { x: x / length, z: z / length, auto: true, cast: (frame + i) % 10 === 0 ? 0 : -1 }
    }
    const events = source.sim.step(world, inputs, dt)
    casts += events.filter(e => e.type === 'cast').length
    shots = Math.max(shots, world.bolts.length)
    world.players[ids[frame % count]].gold++
    room.progressId = '00000000-0000-4000-8000-' + hex(frame, 12)

    // Balance the cost of going first. Both writes finish before the next
    // simulation step. Measure only saveProgress, excluding movement and sleep.
    checkpoint(frame % 2 ? candidate : baseline, room, frame, true)
    checkpoint(frame % 2 ? baseline : candidate, room, frame, false)
    await wait(Math.max(1, dt * 1000 - (performance.now() - begin)), undefined, { signal })
  }
  assert.ok(casts > 0 && shots > 0)
  return { town: target.name, casts, shots, enemies: world.enemies.length, elapsedSimulation: round(world.time) }
}

function verify(arm, room, code) {
  const file = pathJoin(arm.dir, code + '.dd-world.json')
  const raw = JSON.parse(readFileSync(file, 'utf8'))
  delete raw.savedAt
  const restored = arm.open(arm.dir).realm()
  assert.equal(restored.accounts.size, count)
  assert.equal(restored.progressId, room.progressId)
  assert.equal(restored.world.enemies.length, room.world.enemies.length)
  for (const [hash, { hero, profile }] of room.accounts) {
    const record = restored.accounts.get(hash)
    assert.equal(record.bench, undefined)
    assert.deepEqual(record.profile, profile)
    const loaded = arm.resume(restored.world, hero.id, record.hero)
    assert.ok(loaded)
    for (const field of ['id', 'name', 'level', 'xp', 'gold', 'hp', 'mp', 'x', 'z'])
      assert.equal(loaded[field], hero[field])
  }
  assert.equal(Object.keys(restored.world.players).length, count)
  return { raw, bytes: statSync(file).size, restored: restored.accounts.size }
}

function summary(arm, { bytes, restored }) {
  const report = {
    restored, bytes, coldMs: arm.coldMs,
    medianMs: percentile(arm.elapsed, 0.5), p95Ms: percentile(arm.elapsed, 0.95), peakMs: round(Math.max(...arm.elapsed)),
    cpuMeanMs: round((arm.user + arm.system) / 1000 / samples),
    cpuMedianMs: percentile(arm.cpu, 0.5), cpuP95Ms: percentile(arm.cpu, 0.95),
    userMs: round(arm.user / 1000), systemMs: round(arm.system / 1000),
    firstMs: percentile(arm.first, 0.5), secondMs: percentile(arm.second, 0.5),
  }
  if (arm.phases) {
    report.phaseMs = {}
    for (const [name, ms] of Object.entries(arm.phases)) {
      report.phaseMs[name] = { median: percentile(ms, 0.5), p95: percentile(ms, 0.95), peak: round(Math.max(...ms)) }
    }
  }
  return report
}

const cancel = new AbortController()
for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(name, () => cancel.abort())
const temp = mkdtempSync(pathJoin(tmpdir(), 'velthrain-checkpoint-pairs-'))
try {
  const source = await baselineSource(temp)
  const baseline = writer(pathJoin(temp, 'baseline'), source.partyStore, source.sim.resumeHero, false)
  const candidate = writer(pathJoin(temp, 'candidate'), partyStore, resumeHero, true)
  const room = baseline.store.realm()
  const activity = await measure(room, source, baseline, candidate, cancel.signal)
  const before = verify(baseline, room, source.PUBLIC_CODE)
  const after = verify(candidate, room, source.PUBLIC_CODE)
  assert.deepEqual(after.raw, before.raw)
  const differences = baseline.elapsed.map((ms, i) => ms - candidate.elapsed[i])
  console.log(JSON.stringify({
    baselineCommit, node: process.version, count, warm, samples, ...activity,
    baseline: summary(baseline, before),
    candidate: summary(candidate, after),
    equalExceptSavedAt: true,
    medianDeltaMs: percentile(differences, 0.5),
    candidateFaster: differences.filter(v => v > 0).length,
  }, null, 2))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
