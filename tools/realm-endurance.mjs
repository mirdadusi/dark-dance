// Fixed memory per simulated receiver, independent of packet count.
// 0.1 ms bins below 250 ms preserve the legacy reporting precision near
// the 200 ms limit. Longer waits use 10 ms bins and retain an exact peak.
const fine = 2500
const overflow = fine + 75
const rounded = value => Math.round(value * 10) / 10

function histogram() {
  const bins = new Uint32Array(overflow + 1)
  let samples = 0, longest = 0
  function add(ms) {
    longest = Math.max(longest, ms)
    const bin = ms < 250 ? Math.floor(ms * 10) : Math.min(overflow, fine + Math.floor((ms - 250) / 10))
    bins[bin]++
    samples++
  }
  function quantile(p) {
    if (!samples) return null
    let index = Math.floor(samples * p)
    for (let i = 0; i < bins.length; i++) {
      index -= bins[i]
      if (index < 0) {
        if (i === overflow) return rounded(longest)
        return i < fine ? i / 10 : 250 + (i - fine) * 10
      }
    }
  }
  return { add, quantile, max: () => longest }
}

// A gap that straddles a workload change belongs to the arriving frame.
// The elapsed times and frame counts of each workload stay separate.
export function deliveryMeter(count) {
  const pooled = histogram()
  let peakAt = 0
  const clients = Array.from({ length: count }, () => ({ frames: 0, last: 0, gaps: histogram() }))
  return {
    receive(index, time, previous = clients[index].last) {
      const client = clients[index]
      const gap = time - previous
      if (!Number.isFinite(gap) || gap < 0) throw Error('Invalid delivery time')
      client.last = time
      client.frames++
      client.gaps.add(gap)
      if (gap > pooled.max()) peakAt = time
      pooled.add(gap)
    },
    finish(elapsedMs, ending = true) {
      let worstGapAtMs = peakAt
      const receivers = clients.map(({ frames, last, gaps }, index) => {
        // A stalled connection can end with no final message to time.
        const worst = Math.max(gaps.max(), ending ? elapsedMs - last : 0)
        if (worst > pooled.max()) worstGapAtMs = elapsedMs
        const p95 = gaps.quantile(.95)
        const p99 = gaps.quantile(.99)
        return {
          index, frames, p95, p99, worstMs: Math.floor(worst * 10) / 10,
          pass: frames >= elapsedMs * .008 && p95 != null && p95 < 200 && worst < 1000,
        }
      })
      return {
        p95FrameGapMs: pooled.quantile(.95),
        p99FrameGapMs: pooled.quantile(.99),
        worstClientP95Ms: Math.max(...receivers.map(r => r.p95 ?? 0)),
        worstClientP99Ms: Math.max(...receivers.map(r => r.p99 ?? 0)),
        worstGapMs: Math.max(...receivers.map(r => r.worstMs)),
        worstGapAtMs: rounded(worstGapAtMs),
        missed: receivers.filter(r => !r.pass).length,
        receivers,
      }
    },
  }
}

export function workload(mode, ms) {
  return mode === 'mixed' ? (Math.floor(ms / 30000) % 2 ? 'crowd' : 'distributed') : mode
}

// Keep this independent of the game so the report CLI can read archived
// evidence without a running server or game checkout.
const distance2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2
const nearest = (p, places) => places.reduce((a, b) => distance2(p, a) <= distance2(p, b) ? a : b)

export function positionStatus(hero, places, target) {
  if (hero.hp <= 0) return 'dead'
  if (distance2(hero, places[target]) <= 25) return 'positioned'
  if (distance2(hero, nearest(hero, places)) > 25) return 'outOfRange'
  return hero.combat > 0 ? 'combat' : 'awaitingTravel'
}

export function approach(input, client, places, target, preparing, retry) {
  const away = distance2(client, places[target]) > 25
  const place = away ? nearest(client, places) : places[target]
  // Damage resets the five-second combat timer. When already fighting,
  // disengage before departure and allow in-flight projectiles to land.
  if (preparing && client.combat > 0) client.disengaging = true
  if (!preparing) client.disengaging = false
  if (away || client.disengaging) input.cast = -1
  if (away && retry && !(client.combat > 0) && distance2(client, place) <= 25)
    input.action = 'travel:' + target
  // Approach the nearest stone when stranded, including after a revival.
  input.x = place.x + 1.8 * input.x - client.x
  input.z = place.z + 1.8 * input.z - client.z
  const scale = Math.max(.25, Math.hypot(input.x, input.z))
  input.x /= scale
  input.z /= scale
}

// Feed the same five-second samples as the operator dashboard. Keep a
// bounded aggregate so a green final window cannot hide a prior outage.
export function healthRollup() {
  const critical = new Set(), warnings = new Set()
  const summary = {
    elapsedMs: 0, longestWindowMs: 0,
    windows: 0, steps: 0, saves: 0, failures: 0, deliveries: 0, skipped: 0, peakBytes: 0,
    worstLoopP99Ms: 0, loopPeakMs: 0, worstTickP95Ms: 0, worstLateMs: 0, longestBarrierMs: 0, longestBackgroundMs: 0,
    longestUnsavedMs: 0, firstRssMiB: null, lastRssMiB: null,
  }
  return {
    add(sample, errors, alerts, rssMiB) {
      for (const reason of errors) critical.add(reason)
      for (const warning of alerts) warnings.add(warning)
      summary.windows++
      summary.elapsedMs += sample.elapsedMs
      summary.longestWindowMs = Math.max(summary.longestWindowMs, sample.elapsedMs)
      if (sample.worstStall && sample.worstStall.gapMs > (summary.worstStall?.gapMs ?? 0))
        summary.worstStall = sample.worstStall
      summary.steps += sample.steps
      summary.saves += sample.background.count + sample.barrier.count
      summary.failures += sample.failures
      summary.deliveries += sample.attempts
      summary.skipped += sample.skipped
      summary.peakBytes = Math.max(summary.peakBytes, sample.peakBytes)
      summary.worstLoopP99Ms = Math.max(summary.worstLoopP99Ms, sample.loopP99Ms)
      summary.loopPeakMs = Math.max(summary.loopPeakMs, sample.loopPeakMs)
      summary.worstTickP95Ms = Math.max(summary.worstTickP95Ms, sample.tick.p95)
      summary.worstLateMs = Math.max(summary.worstLateMs, sample.lateMs)
      summary.longestBarrierMs = Math.max(summary.longestBarrierMs, sample.barrier.max)
      summary.longestBackgroundMs = Math.max(summary.longestBackgroundMs, sample.background.max)
      summary.longestUnsavedMs = Math.max(summary.longestUnsavedMs, sample.unsavedMs)
      summary.firstRssMiB ??= rssMiB
      summary.lastRssMiB = rssMiB
    },
    report: () => ({ ...summary, critical: [...critical], warnings: [...warnings] }),
  }
}

function delivered(row, count, duration) {
  return row?.missed === 0 && Number.isFinite(row.p95FrameGapMs) && row.p95FrameGapMs < 200 &&
    row.receivers?.length === count &&
    row.receivers.every((r, i) => r.index === i && r.frames >= duration * 8 &&
      Number.isFinite(r.p95) && r.p95 < 200 && Number.isFinite(r.p99) &&
      Number.isFinite(r.worstMs) && r.worstMs < 1000 && r.pass === true)
}

// Compare the server's wall-clock samples with the client's monotonic
// duration. The final partial sample includes IPC and snapshot overhead.
// One tick and one delivery can straddle the measurement boundary.
function observed(health, seconds, count) {
  return health?.windows >= Math.floor(seconds / 6) &&
    Math.abs(health.elapsedMs - seconds * 1000) < 1000 &&
    health.longestWindowMs > 0 && health.longestWindowMs < 6000 &&
    health.steps >= Math.floor(seconds * 19.8) && health.steps <= Math.ceil(seconds * 20.2) &&
    health.deliveries >= (seconds * 8 - 1) * count &&
    health.saves > 0 && health.critical?.length === 0 && health.failures === 0 && health.skipped === 0
}

export function workloadIssues(row) {
  const { count, seconds, mode, serverHealth: health } = row
  const mixed = mode === 'mixed'
  const target = Math.ceil(count * .95)
  const checks = {
    population: Number.isInteger(count) && count >= 2 && count <= 1000,
    duration: Number.isInteger(seconds) && seconds >= 10 && seconds <= 7200 &&
      seconds % (mixed ? 60 : 10) === 0 && row.elapsed >= seconds - .01 && row.elapsed < seconds + 1,
    workload: ['crowd', 'distributed', 'mixed'].includes(mode) && row.input === 'client' &&
      ['direct WS', 'loopback WSS + Caddy'].includes(row.transport),
    online: row.available === true && row.online === count && row.unexpected === 0,
    clock: row.clockPercent >= 99 && row.clockPercent <= 101,
    controls: row.samplesHz >= 27 && row.perPlayerInputHz >= 4,
    chat: row.chat === count,
    activity: row.activity?.length === seconds / 10 &&
      row.activity.every((w, i) => w.mode === workload(mode, i * 10000) &&
        w.moved >= target && w.cast >= target && w.positioned >= target),
    delivery: delivered(row.delivery, count, row.elapsed) &&
      (!mixed || (delivered(row.distributed, count, seconds / 2) && delivered(row.crowd, count, seconds / 2))),
    health: observed(health, row.elapsed, count),
  }
  return Object.keys(checks).filter(key => !checks[key])
}

export function soakReport(row, restored) {
  const issues = workloadIssues(row)
  if (row.pass !== true) issues.push('benchmark')
  if (!row.runId || row.runId !== restored?.runId || restored.finalSave !== true ||
    restored.matchingHeroes !== row.count || restored.online !== row.count ||
    restored?.restored !== row.count || !Number.isInteger(restored?.capacity) || restored.capacity < row.count)
    issues.push('restore')
  const endurance = !issues.length && row.seconds === 7200 && row.mode === 'mixed' &&
    row.count === 200 && restored.capacity === row.count
  return { issues, endurance }
}
