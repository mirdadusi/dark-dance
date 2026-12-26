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

export function recordPosition(window, hero, places, target) {
  const status = positionStatus(hero, places, target)
  window[status]++
  if (status === 'combat') {
    const stone = nearest(hero, places).name
    const counts = window.combatAt ??= Object.create(null)
    counts[stone] = (counts[stone] ?? 0) + 1
  }
}

export function approach(input, client, places, target, preparing, retry, now = 0) {
  const away = distance2(client, places[target]) > 25
  const place = away ? nearest(client, places) : places[target]
  // Damage resets the five-second combat timer. When already fighting,
  // disengage before departure and allow in-flight projectiles to land.
  if (preparing && client.combat > 0) client.disengaging = true
  if (!preparing) client.disengaging = false
  if (away || client.disengaging) input.cast = -1
  // An eligible journey can begin between a mage's staggered retry slots.
  // Never send a request while locked, or repeat it on the next sample.
  if (!away || distance2(client, place) > 25) {
    client.waitingFor = undefined
    client.retryAfter = 0
  } else if (client.combat > 0) client.waitingFor = target
  else if ((retry || client.waitingFor === target) && now >= (client.retryAfter ?? 0)) {
    input.action = 'travel:' + target
    client.waitingFor = undefined
    client.retryAfter = now + 1000
  }
  // Give departing mages room to evade a second hit within the stone's
  // five-metre range. Stranded mages still approach the nearest stone.
  const evading = client.combat > 0 && client.time < client.evadeUntil
  const radius = evading && (client.disengaging || client.waitingFor != null) ? 4.25 : 1.8
  input.x = place.x + radius * input.x - client.x
  input.z = place.z + radius * input.z - client.z
  const scale = Math.max(.25, Math.hypot(input.x, input.z))
  input.x /= scale
  input.z /= scale
}

export const memoryFields = ['rss', 'heapUsed', 'heapTotal', 'external', 'arrayBuffers']
const maxSamples = 122 // five-second samples plus timer drift and the final partial observation

// Keep only one ten-minute interval of observations. The client generator
// and the registration phase are outside the measured process and interval.
function serverMemory(intervals) {
  const series = [], current = []
  function summarize() {
    const samples = current.length
    const row = { samples }
    for (const field of memoryFields) {
      const sorted = current.map(point => point[field]).sort((a, b) => a - b)
      row[field] = [Math.floor(.1 * samples), Math.floor(.5 * samples), samples - 1]
        .map(index => rounded(sorted[index] / 1048576))
    }
    return row
  }
  return {
    add(elapsedMs, memory) {
      // Include a sample exactly on the ten-minute boundary in the preceding
      // interval. The last observation can arrive just after the two-hour mark.
      if (current.length && series.length < intervals - 1 && elapsedMs > (series.length + 1) * 600000) {
        series.push(summarize())
        current.length = 0
      }
      if (current.length < maxSamples) current.push(memory)
    },
    report: () => current.length ? [...series, summarize()] : [],
  }
}

// Median pairwise slopes for the six ten-minute intervals of hour two.
// Evaluate the lower decile and median separately. A rising slope needs
// investigation, and on its own cannot identify the cause of growth.
export function memoryTrend(health) {
  const series = health?.memoryMiB
  if (!Array.isArray(series) || series.length !== 12) return
  let samples = 0
  for (const row of series) {
    if (!Number.isInteger(row?.samples) || row.samples < 100 || row.samples > maxSamples) return
    samples += row.samples
    for (const field of memoryFields) {
      const values = row[field]
      if (!Array.isArray(values) || values.length !== 3 ||
        !values.every((n, i) => Number.isFinite(n) && n >= 0 && (!i || n >= values[i - 1]))) return
    }
  }
  if (samples !== health.windows) return
  return memoryFields.map(field => [0, 1].map(index => {
    const slopes = []
    for (let a = 6; a < 11; a++)
      for (let b = a + 1; b < 12; b++)
        slopes.push(6 * (series[b][field][index] - series[a][field][index]) / (b - a))
    slopes.sort((a, b) => a - b)
    return rounded(slopes[7])
  }))
}

// Feed the same five-second samples as the operator dashboard. Keep a
// bounded aggregate so a green final window cannot hide a prior outage.
export function healthRollup(intervals = 12) {
  const critical = new Set(), warnings = new Set()
  const memory = serverMemory(intervals)
  const summary = {
    elapsedMs: 0, longestWindowMs: 0,
    windows: 0, steps: 0, saves: 0, progressSaves: 0, extraWrites: 0, failures: 0, deliveries: 0, skipped: 0, peakBytes: 0,
    worstLoopP99Ms: 0, loopPeakMs: 0, worstTickP95Ms: 0, worstLateMs: 0, longestBarrierMs: 0, longestBackgroundMs: 0,
    longestProgressMs: 0, longestUnsavedMs: 0, firstRssMiB: null, lastRssMiB: null,
  }
  return {
    add(sample, errors, alerts, usage) {
      for (const reason of errors) critical.add(reason)
      for (const warning of alerts) warnings.add(warning)
      summary.windows++
      summary.elapsedMs += sample.elapsedMs
      summary.longestWindowMs = Math.max(summary.longestWindowMs, sample.elapsedMs)
      if (sample.worstStall && sample.worstStall.gapMs > (summary.worstStall?.gapMs ?? 0))
        summary.worstStall = sample.worstStall
      if (sample.slowestSave && (!summary.slowestSave || sample.slowestSave.totalMs > summary.slowestSave.totalMs))
        summary.slowestSave = sample.slowestSave
      if (sample.slowestProgress && (!summary.slowestProgress || sample.slowestProgress.totalMs > summary.slowestProgress.totalMs))
        summary.slowestProgress = sample.slowestProgress
      summary.steps += sample.steps
      const progress = sample.progress?.count ?? 0
      summary.progressSaves += progress
      summary.extraWrites += sample.extraWrites ?? 0
      summary.saves += sample.background.count + sample.barrier.count + progress
      summary.failures += sample.failures
      summary.deliveries += sample.attempts
      summary.skipped += sample.skipped
      summary.peakBytes = Math.max(summary.peakBytes, sample.peakBytes)
      summary.worstLoopP99Ms = Math.max(summary.worstLoopP99Ms, sample.loopP99Ms)
      summary.loopPeakMs = Math.max(summary.loopPeakMs, sample.loopPeakMs)
      summary.worstTickP95Ms = Math.max(summary.worstTickP95Ms, sample.tick.p95)
      summary.worstLateMs = Math.max(summary.worstLateMs, sample.lateMs)
      summary.longestBarrierMs = Math.max(summary.longestBarrierMs, sample.barrier.max)
      summary.longestProgressMs = Math.max(summary.longestProgressMs, sample.progress?.max ?? 0)
      summary.longestBackgroundMs = Math.max(summary.longestBackgroundMs, sample.background.max)
      summary.longestUnsavedMs = Math.max(summary.longestUnsavedMs, sample.unsavedMs)
      memory.add(summary.elapsedMs, usage)
      const rssMiB = Math.round(usage.rss / 1048576)
      summary.firstRssMiB ??= rssMiB
      summary.lastRssMiB = rssMiB
    },
    report: () => ({ ...summary, memoryMiB: memory.report(), critical: [...critical], warnings: [...warnings] }),
  }
}

const tally = n => Number.isSafeInteger(n) && n >= 0
const positions = ['positioned', 'dead', 'combat', 'outOfRange', 'awaitingTravel']
const players = ['moved', 'cast', 'disengaged', ...positions]
const events = ['deaths', 'revivals', 'castRequests', 'travelRequests']

// Each mage has one sampled position. Movement, casts and disengagement count
// distinct mages, but a player can die, revive or send input more than once.
export function activityReport({ count, seconds, mode, activity }) {
  const windows = Array.isArray(activity) ? activity : []
  const expected = seconds / 10
  const target = Math.ceil(count * .95)
  const missed = [], invalid = []
  const failed = { moved: 0, cast: 0, positioned: 0 }
  const missing = { dead: 0, combat: 0, outOfRange: 0, awaitingTravel: 0 }
  const totals = { deaths: 0, revivals: 0, disengaged: 0, castRequests: 0, travelRequests: 0 }
  for (const [i, w] of windows.entries()) {
    if (!w || w.mode !== workload(mode, i * 10000) ||
      !players.every(k => tally(w[k]) && w[k] <= count) || !events.every(k => tally(w[k])) ||
      positions.reduce((sum, k) => sum + w[k], 0) !== count ||
      (w.siege !== undefined && typeof w.siege !== 'string')) {
      invalid.push(i)
      continue
    }
    for (const key of Object.keys(totals)) totals[key] += w[key]
    if (w.moved >= target && w.cast >= target && w.positioned >= target) continue
    missed.push(i)
    for (const key of Object.keys(failed)) if (w[key] < target) failed[key]++
    if (w.positioned < target) for (const key of Object.keys(missing)) missing[key] += w[key]
  }
  const complete = windows.length === expected && !invalid.length
  return { expected, seen: windows.length, complete, invalid, missed, failed, missing, totals }
}

export function delivered(row, count, duration, stage) {
  if (!tally(count) || count < 1 || count > 1000 || !Number.isFinite(duration) || duration <= 0 ||
    row?.missed !== 0 || !Number.isFinite(row.p95FrameGapMs) || row.p95FrameGapMs < 0 ||
    row.p95FrameGapMs >= 200 || !Array.isArray(row.receivers) || row.receivers.length !== count) return false
  let min = Infinity, max = 0, p95 = 0, p99 = 0, worst = 0
  for (const [i, r] of row.receivers.entries()) {
    if (r?.index !== i || r.pass !== true || !tally(r.frames) || r.frames < duration * 8 ||
      !Number.isFinite(r.p95) || r.p95 < 0 || r.p95 >= 200 || !Number.isFinite(r.p99) || r.p99 < r.p95 ||
      !Number.isFinite(r.worstMs) || r.worstMs < r.p99 || r.worstMs >= 1000) return false
    min = Math.min(min, r.frames)
    max = Math.max(max, r.frames)
    p95 = Math.max(p95, r.p95)
    p99 = Math.max(p99, r.p99)
    worst = Math.max(worst, r.worstMs)
  }
  if (stage && (min !== stage.minFrames || max !== stage.maxFrames || stage.p95FrameGapMs !== row.p95FrameGapMs))
    return false
  return p95 === row.worstClientP95Ms && p99 === row.worstClientP99Ms && worst === row.worstGapMs
}

// Compare the server's wall-clock samples with the client's monotonic
// duration. The final partial sample includes IPC and snapshot overhead.
// One tick and one delivery can straddle the measurement boundary.
function observed(health, seconds, count) {
  return tally(health?.windows) && health.windows >= Math.floor(seconds / 6) &&
    tally(health.elapsedMs) && tally(health.longestWindowMs) &&
    Math.abs(health.elapsedMs - seconds * 1000) < 1000 &&
    health.longestWindowMs > 0 && health.longestWindowMs < 6000 &&
    health.windows * health.longestWindowMs >= health.elapsedMs &&
    tally(health.steps) && health.steps >= Math.floor(seconds * 19.8) && health.steps <= Math.ceil(seconds * 20.2) &&
    tally(health.deliveries) && health.deliveries >= (seconds * 8 - 1) * count &&
    tally(health.saves) && health.saves > 0 && Array.isArray(health.critical) &&
    health.critical.length === 0 && health.failures === 0 && health.skipped === 0
}

// Derive expected attacks separately from the received scene. One raid
// spans several windows, but only a live encounter during its scheduled
// crowd phase proves the group went to the correct city on that day.
export function siegeReport(row) {
  const { worldStart, worldEnd, seconds, mode, activity, rehearsal } = row
  const seen = [], missing = []
  const valid = row.route === 'vigil' && mode === 'mixed' && Array.isArray(activity) &&
    Number.isInteger(seconds) && seconds > 0 && (seconds <= 7200 || seconds === 86400) &&
    Number.isFinite(worldStart) && worldStart >= 0 && Math.abs(worldStart % 60 - 30) < 1 &&
    Number.isFinite(worldEnd) && Math.abs(worldEnd - worldStart - seconds) <= .01 * seconds + .2 &&
    (rehearsal === undefined || (seconds === 120 && ['rookhaven', 'alderwick'].includes(rehearsal)))
  if (!valid) return { ok: false, seen, missing }
  for (let day = 1; day <= (seconds === 86400 ? 120 : 10); day++) {
    const time = 427.5 + (day - 1) * 720 - worldStart
    if (time < 0 || time >= seconds) continue
    const city = day % 2 ? 'Rookhaven' : 'Alderwick'
    const index = Math.floor(time / 60) * 6 + 3
    const crowd = activity.slice(index, index + 3)
    if (crowd.some(w => w?.mode === 'crowd' && w.attacked === true && w.siegeDay === day &&
      w.siege === city && w.rally === city)) seen.push(city)
    else missing.push(day)
  }
  const ok = missing.length === 0 && (seconds !== 7200 || seen.length === 10) &&
    (seconds !== 86400 || seen.length === 120) &&
    (!rehearsal || seen[0]?.toLowerCase() === rehearsal)
  return { ok, seen, missing }
}

export const independentTransport = 'independent WSS + Caddy over SSH'

export function workloadIssues(row, independent = false, observation = false) {
  const { count, seconds, mode, serverHealth: health } = row
  const mixed = mode === 'mixed'
  const activity = activityReport(row)
  const checks = {
    population: Number.isInteger(count) && count >= 2 && count <= 1000,
    duration: Number.isInteger(seconds) && seconds >= (independent ? 60 : 10) &&
      (seconds <= (independent ? 600 : 7200) || (observation && !independent && seconds === 86400)) &&
      seconds % (mixed ? 60 : 10) === 0 && Number.isFinite(row.elapsed) &&
      row.elapsed >= seconds - .01 && row.elapsed < seconds + 1,
    workload: ['crowd', 'distributed', 'mixed'].includes(mode) && row.input === 'client',
    transport: independent ? row.transport === independentTransport :
      ['direct WS', 'loopback WSS + Caddy'].includes(row.transport),
    online: row.available === true && row.online === count && row.unexpected === 0,
    clock: Number.isFinite(row.clockPercent) && row.clockPercent >= 99 && row.clockPercent <= 101,
    controls: Number.isFinite(row.samplesHz) && row.samplesHz >= 27 &&
      Number.isFinite(row.perPlayerInputHz) && row.perPlayerInputHz >= 4,
    chat: row.chat === count,
    activity: activity.complete && !activity.missed.length,
    siege: row.route === undefined ? !(independent && mixed) && row.rehearsal === undefined : siegeReport(row).ok,
    delivery: delivered(row.delivery, count, row.elapsed, independent ? row : undefined) &&
      (!mixed || (delivered(row.distributed, count, seconds / 2) && delivered(row.crowd, count, seconds / 2))),
    health: observed(health, row.elapsed, count),
    memory: seconds !== 7200 || !!memoryTrend(health),
  }
  return Object.keys(checks).filter(key => !checks[key])
}

// An intact two-hour capture can miss a gameplay threshold. Keep the
// duration and population requirements separate from its measured outcome.
export function enduranceShape(row, restored) {
  return row?.seconds === 7200 && row.mode === 'mixed' && row.count === 200 && restored?.capacity === 200
}

export function restoredRun(row, restored) {
  return typeof row.runId === 'string' && !!row.runId.trim() && row.runId === restored?.runId &&
    restored.finalSave === true && restored.matchingHeroes === row.count && restored.online === row.count &&
    restored.matchingProgress === row.count &&
    restored.restored === row.count && tally(restored.capacity) && restored.capacity >= row.count && restored.capacity <= 1000
}

export function soakReport(row, restored) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return { issues: ['measurement'], endurance: false }
  const issues = workloadIssues(row)
  if (!issues.length && enduranceShape(row, restored) && row.route !== 'vigil') issues.push('missing siege evidence')
  if (row.pass !== true && !issues.length) issues.push('benchmark')
  if (!restoredRun(row, restored)) issues.push('restore')
  return { issues, endurance: !issues.length && enduranceShape(row, restored) }
}
