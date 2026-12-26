// Private, local load-test evidence. Neither the host's public dashboard nor
// gameplay packets include the probe or its output.
import { closeSync, openSync, statfsSync, writeSync } from 'node:fs'
import { dirname } from 'node:path'
import { delivered, deliveryMeter, restoredRun, workloadIssues } from './realm-endurance.mjs'

const MiB = 1048576
export const journalLimit = 32 * MiB
const required = (ok, message) => { if (!ok) throw Error(message) }
const nonnegative = n => Number.isFinite(n) && n >= 0
const resource = a => Array.isArray(a) && a.length === 3 && a.every(nonnegative)

export function freeSpace(path) {
  const fs = statfsSync(path)
  return Math.floor(fs.bsize * fs.bavail / MiB)
}

export function createJournal(file, limit = journalLimit) {
  const fd = openSync(file, 'wx', 0o600)
  let written = 0
  return {
    write(row) {
      const data = Buffer.from(JSON.stringify(row) + '\n')
      required(written + data.length <= limit, 'Observation journal byte limit exceeded')
      required(writeSync(fd, data) === data.length, 'Incomplete journal write')
      written += data.length
    },
    close() { closeSync(fd) },
  }
}

export function checkPulse(p, previous, host) {
  required(Number.isSafeInteger(p.ms) && p.ms > previous && p.ms - previous < 6000, 'Missing server heartbeat')
  required(p.host === host && Number.isSafeInteger(host) && host > 0, 'Server changed during observation')
  required(p.online === 200 && ![p.disconnects, p.reconnects, p.failures, p.skipped].some(n => n !== 0),
    'Connection, delivery or save failure')
  required(resource(p.server) && resource(p.client) && [p.queue, p.saveMs, p.steps, p.writes].every(nonnegative),
    'Missing resource measurement')
  required(nonnegative(p.freeMiB) && p.freeMiB >= 2144, 'Insufficient disk reserve')
  required(Array.isArray(p.warnings) && Array.isArray(p.critical) && !p.critical.length, 'Missing or critical health')
}

export function requireDuration(seconds, intervals, requested) {
  required(seconds === requested && Number.isInteger(seconds) && seconds >= 60 && seconds % 60 === 0 &&
    (seconds <= 7200 || seconds === 86400) && intervals === Math.ceil(seconds / 600), 'Incomplete observation duration')
}

function checkInterval(row, start, duration) {
  const length = Math.min(duration - start, 600)
  required(length > 0 && row.start === start && row.seconds === length, 'Non-contiguous interval')
  required(nonnegative(row.worldSeconds) && Math.abs(row.worldSeconds - length) <= .01 * length, 'Clock outside 99–101%')
  required(delivered(row.delivery, 200, length), 'Missed per-receiver delivery')
  return start + length
}

export function processSample(cpu, memory = process.memoryUsage()) {
  return [memory.rss / MiB, memory.heapUsed / MiB, cpu].map(v => Math.round(v * 10) / 10)
}

// Preserve the previous arrival when changing meters. This catches a stall
// that starts just before a boundary and finishes just after it.
export function observe(file, runId, seconds, host, initialWorld) {
  const journal = createJournal(file)
  let meter = deliveryMeter(200), start = 0, world = initialWorld, previous = 0, lastCpu = process.cpuUsage()
  let checked = 0
  const emit = row => journal.write({ runId, ...row })
  try { emit({ type: 'start', host, seconds }) }
  catch (error) { journal.close(); throw error }
  function advance(ms, now, activity) {
    const end = Math.min(seconds, start + 600)
    while ((checked + 1) * 10000 <= Math.min(seconds * 1000, ms)) {
      const w = activity[checked++]
      if (!w || !(Math.min(w.moved, w.cast, w.positioned) >= 190)) {
        emit({ type: 'failure', reason: 'activity', second: checked * 10, counts: w })
        throw Error('Missed activity at second ' + checked * 10)
      }
    }
    if (start >= seconds || ms < end * 1000) return
    const row = { type: 'interval', start, seconds: end - start, worldSeconds: now - world,
      delivery: meter.finish((end - start) * 1000) }
    emit(row)
    start = checkInterval(row, start, seconds)
    world = now
    meter = start < seconds ? deliveryMeter(200) : null
  }
  return {
    advance,
    receive(index, ms, last) {
      if (ms < seconds * 1000) meter.receive(index, ms - start * 1000, last - start * 1000)
    },
    pulse(p) {
      const spent = process.cpuUsage(lastCpu)
      lastCpu = process.cpuUsage()
      p.client = processSample((spent.user + spent.system) / (10 * Math.max(1, p.ms - previous)))
      p.freeMiB = Math.min(p.freeMiB ?? 0, freeSpace(dirname(file)))
      emit({ type: 'pulse', ...p })
      checkPulse(p, previous, host)
      previous = p.ms
    },
    close: journal.close,
  }
}

export function readObservation(records, row, restart, requested) {
  const [header] = records
  required(header?.type === 'start' && header.seconds === requested && row?.seconds === requested &&
    header.runId === row.runId && row.mode === 'mixed' && row.route === 'vigil' &&
    row.transport === 'direct WS' && row.count === 200 && restart?.capacity === 200, 'Wrong observation or fixture')
  const issues = workloadIssues(row, false, true)
  required(!issues.length && row.pass === true, 'Failed workload ' + issues.join(', '))
  required(restoredRun(row, restart), 'Final progress did not match')
  let previous = 0, intervals = 0, start = 0, samples = 0, saves = 0, freeMiB = Infinity, steps = 0, worldBytes = 0
  const hours = [], warnings = new Set(), frames = new Float64Array(200)
  for (const entry of records.slice(1)) {
    required(entry.runId === row.runId, 'Mixed runs')
    if (entry.type === 'pulse') {
      checkPulse(entry, previous, header.host)
      previous = entry.ms
      samples++
      saves += entry.writes
      steps = entry.steps
      freeMiB = Math.min(freeMiB, entry.freeMiB)
      if (entry.worldBytes !== undefined) {
        required(nonnegative(entry.worldBytes), 'Invalid world size')
        worldBytes = Math.max(worldBytes, entry.worldBytes)
      }
      for (const warning of entry.warnings) warnings.add(warning)
      const hour = Math.min(Math.ceil(requested / 3600), Math.ceil(previous / 3600000)) - 1
      const minima = hours[hour] ??= [Infinity, Infinity, Infinity, Infinity]
      const usage = [entry.server[0], entry.server[1], entry.client[0], entry.client[1]]
      for (let i = 0; i < minima.length; i++) minima[i] = Math.min(minima[i], usage[i])
    } else {
      required(entry.type === 'interval', 'Unknown journal record')
      start = checkInterval(entry, start, requested)
      for (const r of entry.delivery.receivers) frames[r.index] += r.frames
      intervals++
    }
  }
  requireDuration(row.seconds, intervals, requested)
  const health = row.serverHealth
  required(steps === health.steps && saves === health.saves && samples === health.windows &&
    previous === health.elapsedMs && start === requested, 'Incomplete server record')
  required(frames.every((n, i) => n === row.delivery.receivers[i].frames), 'Incomplete receiver record')
  return { seconds: requested, intervals, samples, freeMiB, worldBytes, warnings: [...warnings], hourlyMinima: hours }
}
