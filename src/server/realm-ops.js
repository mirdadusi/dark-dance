// Aggregate server measurements only. No account, room, message or socket
// identifiers enter the snapshot. One current window and bounded recent peaks.
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { rename, rm, statfs, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { STEP_MS } from './realm-clock.js'

export const opsFile = 'realm-ops.json'
export const intervalMs = 5000
const round = value => Math.round(value * 10) / 10
export const stallShape = Object.freeze({
  at: 0, gapMs: 0, outsideMs: 0, updateMs: 0,
  outsideBarrierMs: 0, updateBarrierMs: 0, steps: 0, lateMs: 0,
})
export const saveShape = Object.freeze({
  at: 0, totalMs: 0, ok: false, gameplay: false, bytes: 0,
  captureMs: 0, writeMs: 0, flushMs: 0, publishMs: 0,
})

const bucket = at => Math.floor(at / intervalMs)
const historySize = 60
function recent(peaks, at, field) {
  let best
  const cutoff = bucket(at) - peaks.length
  for (const peak of peaks) {
    if (!peak || peak.at > at || bucket(peak.at) <= cutoff) continue
    if (!best || peak[field] > best[field] || (peak[field] === best[field] && peak.at > best.at)) best = peak
  }
  return best
}

// An update can include several saves or none. Preserve a single measured
// attempt separately, including failures that never reached the next phase.
function saveHistory(now) {
  const peaks = new Array(historySize)
  return {
    reset() { peaks.fill(undefined) },
    add(ms, ok, trace) {
      const at = now(), index = bucket(at), slot = index % historySize
      const prior = peaks[slot]
      if (prior && bucket(prior.at) === index && ms < prior.totalMs) return
      const { start, gameplay, bytes = 0, captured = start + ms, written = start + ms, flushed = start + ms } = trace
      peaks[slot] = {
        at, totalMs: ms, ok, gameplay, bytes,
        captureMs: round(captured - start), writeMs: round(written - captured),
        flushMs: round(flushed - written), publishMs: round(start + ms - flushed),
      }
    },
    worst(at) {
      const best = recent(peaks, at, 'totalMs')
      return best && { ...best, totalMs: round(best.totalMs) }
    },
  }
}

// Keep one candidate per five-second bucket. Measure gaps on the host's
// monotonic clock, even when the simulation discards excessive backlog.
// Wall time only dates the peak and expires old buckets. No per-tick objects.
function stallHistory(now, trace) {
  const peaks = Array.from({ length: historySize }, () => ({ ...stallShape, simulationMs: 0, broadcastMs: 0, measured: false }))
  let start, previousEnd, outsideBarrierMs = 0, updateBarrierMs = 0
  let simulationMs = 0, broadcastMs = 0, measured = false
  return {
    // The isolated load harness starts a measurement after admission.
    reset() {
      for (const peak of peaks) Object.assign(peak, stallShape)
      trace?.reset()
      start = previousEnd = undefined
      outsideBarrierMs = updateBarrierMs = 0
    },
    begin(startMs) {
      start = startMs
      trace?.beginTick()
      simulationMs = broadcastMs = 0
      measured = false
    },
    simulation(ms) {
      simulationMs += ms
      measured = true
    },
    broadcast(ms) {
      broadcastMs += ms
      measured = true
    },
    barrier(ms) {
      if (start != null) updateBarrierMs += ms
      else if (previousEnd != null) outsideBarrierMs += ms
    },
    finish(steps, ms, late) {
      if (start == null) return
      const outside = previousEnd == null ? 0 : Math.max(0, start - previousEnd)
      const gap = outside + ms
      trace?.record(simulationMs, now)
      if (gap >= 2 * STEP_MS || ms >= STEP_MS || late >= STEP_MS) {
        const at = now(), index = bucket(at)
        const peak = peaks[index % peaks.length]
        if (bucket(peak.at) !== index || gap >= peak.gapMs) {
          peak.at = at
          peak.gapMs = gap
          peak.outsideMs = round(outside)
          peak.updateMs = round(ms)
          peak.outsideBarrierMs = round(outsideBarrierMs)
          peak.updateBarrierMs = round(updateBarrierMs)
          peak.measured = measured
          peak.simulationMs = round(simulationMs)
          peak.broadcastMs = round(broadcastMs)
          // A local rehearsal can attach the timings of this exact callback.
          // Never substitute a slower simulation from a different interval.
          if (trace) peak.phases = trace.snapshot(simulationMs)
          peak.steps = steps
          peak.lateMs = round(late)
        }
      }
      previousEnd = start + ms
      start = undefined
      outsideBarrierMs = updateBarrierMs = 0
    },
    worst(at) {
      const best = recent(peaks, at, 'gapMs')
      if (!best?.steps) return
      // Older hosts and idle updates have no measured room phases.
      const { measured, simulationMs, broadcastMs, ...result } = best
      result.gapMs = round(best.gapMs)
      if (measured) {
        result.simulationMs = simulationMs
        result.broadcastMs = broadcastMs
      }
      return result
    },
  }
}

// One window normally has 100 simulation calls. Even a burst of expensive
// transactions retains at most 256 latencies plus its exact count and peak.
function timings() {
  const values = new Float64Array(256)
  let count = 0, max = 0
  return {
    add(ms) {
      values[count++ % values.length] = ms
      max = Math.max(max, ms)
    },
    drain() {
      const sorted = values.slice(0, Math.min(values.length, count)).sort()
      const percentile = f => round(sorted[Math.ceil(sorted.length * f) - 1] ?? 0)
      const result = { count, p95: percentile(.95), p99: percentile(.99), max: round(max) }
      count = max = 0
      return result
    },
  }
}

export function realmMetrics(publicCode, now = Date.now, trace) {
  const tick = timings(), barrier = timings(), background = timings(), progress = timings()
  const stalls = stallHistory(now, trace), saves = saveHistory(now), rewards = saveHistory(now)
  let steps = 0, lateMs = 0, attempts = 0, skipped = 0, peakBytes = 0
  let disconnects = 0, abnormal = 0, reconnects = 0, failures = 0, extraWrites = 0
  let previous, activeSince, lastSaved, failed = false
  return {
    resetStalls() {
      stalls.reset()
      saves.reset()
      rewards.reset()
    },
    beginTick: stalls.begin,
    trace,
    simulation: stalls.simulation,
    broadcast: stalls.broadcast,
    tick(n, ms, late) {
      stalls.finish(n, ms, late)
      steps += n
      tick.add(ms)
      lateMs = Math.max(lateMs, late)
    },
    save(code, kind, ms, ok, trace) {
      if (kind === 'barrier') {
        barrier.add(ms)
        stalls.barrier(ms)
        if (trace) saves.add(ms, ok, trace)
      } else if (kind === 'progress') {
        // A single asynchronous save can overlap many unrelated ticks.
        progress.add(ms)
        if (trace?.extraWrite) extraWrites++
        if (trace) rewards.add(ms, ok, trace)
      } else background.add(ms)
      if (!ok) failures++
      if (code !== publicCode) return
      failed = !ok
      if (ok) lastSaved = now()
    },
    delivery(bytes, deferred) {
      attempts++
      if (deferred) skipped++
      peakBytes = Math.max(peakBytes, bytes)
    },
    disconnect(code) {
      disconnects++
      if (code === 1006 || code === 1011 || code === 1013) abnormal++
    },
    reconnect() {
      reconnects++
    },
    sample({ available, online, capacity }, at = now()) {
      if (online) activeSince ??= at
      else activeSince = undefined
      const elapsedMs = Math.max(0, at - (previous ?? at))
      const report = {
        schema: 1, at, elapsedMs, stopped: false, available, online, capacity,
        steps, tick: tick.drain(), lateMs: round(lateMs),
        speedPct: elapsedMs ? round(100 * steps * STEP_MS / elapsedMs) : 0,
        barrier: barrier.drain(), background: background.drain(), progress: progress.drain(), failed, failures,
        saveAgeMs: lastSaved == null ? null : Math.max(0, at - lastSaved),
        unsavedMs: online ? Math.max(0, at - Math.max(activeSince, lastSaved ?? 0)) : 0,
        attempts, skipped, peakBytes, disconnects, abnormal, reconnects,
      }
      const worst = stalls.worst(at)
      if (extraWrites) report.extraWrites = extraWrites
      extraWrites = 0
      if (worst) report.worstStall = worst
      const slowest = saves.worst(at)
      if (slowest) report.slowestSave = slowest
      const progressPeak = rewards.worst(at)
      if (progressPeak) report.slowestProgress = progressPeak
      previous = at
      steps = lateMs = attempts = skipped = peakBytes = 0
      disconnects = abnormal = reconnects = failures = 0
      return report
    },
  }
}

// Recompute freshness when the operator reads the file. A dead process
// cannot be trusted to change a green dashboard to red itself.
export function readiness(s, now = Date.now()) {
  const critical = [], warnings = []
  if (s.stopped) critical.push('stopped')
  if (now - s.at > 3 * intervalMs || s.at - now > intervalMs) critical.push('stale')
  if (!s.available) critical.push('disabled')
  if (s.failed) critical.push('save-failed')
  if (s.unsavedMs > 3 * intervalMs) critical.push('save-overdue')
  if (s.freeMiB === null) critical.push('disk-unknown')
  else if (s.freeMiB < 128) critical.push('disk-critical')
  else if (s.freeMiB < 1024) warnings.push('disk-low')
  if (s.failures) warnings.push('save-errors')
  if (s.barrier.p95 >= STEP_MS) warnings.push('save-latency')
  if (s.barrier.max >= 1000) warnings.push('save-stall')
  if (s.progress?.max >= 1000) warnings.push('progress-delay')
  if (s.tick.p95 >= .8 * STEP_MS || s.lateMs >= STEP_MS) warnings.push('tick-budget')
  if (s.elapsedMs >= 4000 && (s.speedPct < 99 || s.speedPct > 101)) warnings.push('clock')
  if (s.loopP99Ms >= 70) warnings.push('loop-delay')
  if (s.cpuPct >= 85) warnings.push('cpu')
  if (s.skipped) warnings.push('delivery')
  if (s.abnormal >= 3) warnings.push('disconnects')
  return { ready: critical.length === 0, critical, warnings }
}

// The data directory has a single server writer. A failed publication
// leaves the last complete report in place until the next successful turn.
async function publish(path, snapshot) {
  const staging = path + '.pending'
  await rm(staging, { force: true })
  try {
    await writeFile(staging, JSON.stringify(snapshot) + '\n', { mode: 0o600, flag: 'wx' })
    await rename(staging, path)
  } finally {
    await rm(staging, { force: true })
  }
}

export function realmOps(dataDir, publicCode, status, log = console.error) {
  const metrics = realmMetrics(publicCode)
  const loop = monitorEventLoopDelay({ resolution: 20 })
  let cpu, sampled, timer, pending, lastAlert = ''
  function alert(message) {
    if (message !== lastAlert) log('Velthrain realm monitor ' + (message || 'recovered'))
    lastAlert = message
  }
  async function report(stopped) {
    try {
      const snapshot = metrics.sample(status())
      const now = performance.now()
      const usage = process.cpuUsage(cpu)
      snapshot.cpuPct = sampled == null ? 0 : round((usage.user + usage.system) / (10 * Math.max(1, now - sampled)))
      cpu = process.cpuUsage()
      sampled = now
      snapshot.rssMiB = round(process.memoryUsage.rss() / 1048576)
      snapshot.loopP99Ms = round(loop.percentile(99) / 1e6)
      loop.reset()
      snapshot.stopped = stopped
      const disk = await statfs(dataDir).catch(() => null)
      snapshot.freeMiB = disk ? Math.floor(disk.bavail * disk.bsize / 1048576) : null
      await publish(join(dataDir, opsFile), snapshot)
      const { critical, warnings } = readiness(snapshot)
      if (!stopped) alert([...critical, ...warnings].join(' '))
    } catch {
      alert('snapshot-write-failed')
    }
  }
  function refresh() {
    pending ??= report(false).finally(() => { pending = undefined })
    return pending
  }
  return {
    ...metrics,
    start() {
      if (!timer) {
        loop.enable()
        timer = setInterval(refresh, intervalMs)
        timer.unref()
      }
      return refresh()
    },
    async close() {
      if (!timer) return
      clearInterval(timer)
      timer = undefined
      loop.disable()
      await pending
      await report(true)
    },
  }
}
