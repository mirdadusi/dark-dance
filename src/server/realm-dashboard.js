// Operator terminal only. This command ships inside the allowlisted src
// tree. It never needs a listening port or permission to read game saves.
import { closeSync, constants, fstatSync, openSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { intervalMs, opsFile, readiness, realmMetrics, saveShape, stallShape } from './realm-ops.js'

const help = 'Usage: node src/server/realm-dashboard.js [--data-dir DIR] [--watch] [--json]'
const actions = {
  stopped: 'Start the game service after checking its shutdown log.',
  stale: 'Check the service, host clock and snapshot writer.',
  disabled: 'Check public realm configuration.',
  'save-failed': 'Check storage and retry before restarting the server.',
  'save-overdue': 'Inspect the checkpoint queue and save age.',
  'disk-unknown': 'Check access to the data volume.',
  'disk-critical': 'Restore free space before admitting more players.',
  'disk-low': 'Check volume growth and backup retention.',
  'save-errors': 'Check recent save errors for all rooms.',
  'save-latency': 'Inspect synchronous inventory and reward commits.',
  'save-stall': 'Compare the slowest synchronous save and flush with the peak update interval.',
  'progress-delay': 'Inspect the asynchronous reward checkpoint and affected room delivery times.',
  'tick-budget': 'Compare update work with the 50 ms budget.',
  clock: 'Inspect the simulation clock and host pressure.',
  'loop-delay': 'Check blocking work and host contention.',
  cpu: 'Review process CPU and active encounters.',
  delivery: 'Check slow clients, output queues and bandwidth.',
  disconnects: 'Check connection loss and recovery attempts.',
}

// Accept only the fixed aggregate shape. Do not echo arbitrary JSON or
// filesystem errors to an operator terminal, even for malformed reports.
const { progress: progressShape, ...shape } = {
  ...realmMetrics('').sample({ available: true, online: 0, capacity: 0 }),
  cpuPct: 0, rssMiB: 0, loopP99Ms: 0, freeMiB: null,
}
const timedStall = { ...stallShape, simulationMs: 0, broadcastMs: 0 }
function matches(value, expected) {
  if (expected === null && value === null) return true
  if (typeof expected === 'boolean') return typeof value === 'boolean'
  if (typeof expected === 'number' || expected === null) return Number.isFinite(value) && value >= 0
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === Object.keys(expected).length &&
    Object.keys(expected).every(key => matches(value[key], expected[key]))
}

export function readDashboard(directory) {
  const fd = openSync(join(directory, opsFile), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const file = fstatSync(fd)
    if (!file.isFile() || file.size > 8192 || file.mode & 0o077) throw Error()
    const { worstStall, slowestSave, progress, slowestProgress, extraWrites, ...sample } = JSON.parse(readFileSync(fd, 'utf8'))
    if (sample.schema !== 1 || !matches(sample, shape)) throw Error()
    // Earlier hosts did not report separate asynchronous gameplay writes.
    if (progress !== undefined) {
      if (!matches(progress, progressShape) || !Number.isSafeInteger(progress.count)) throw Error()
      sample.progress = progress
    }
    if (extraWrites !== undefined) {
      if (!progress || !Number.isSafeInteger(extraWrites) || extraWrites < 0 || extraWrites > progress.count)
        throw Error()
      sample.extraWrites = extraWrites
    }
    if (worstStall !== undefined) {
      if (!matches(worstStall, stallShape) && !matches(worstStall, timedStall)) throw Error()
      if (worstStall.at > sample.at) throw Error()
      sample.worstStall = worstStall
    }
    for (const [key, save] of Object.entries({ slowestSave, slowestProgress })) {
      if (save === undefined) continue
      if (!matches(save, saveShape) || !Number.isSafeInteger(save.bytes) ||
        !Number.isSafeInteger(save.at) || save.at > sample.at) throw Error()
      if (key === 'slowestProgress' && (!progress || !save.gameplay)) throw Error()
      sample[key] = save
    }
    return { ...sample, ...readiness(sample) }
  } finally {
    closeSync(fd)
  }
}

export function dashboard(s) {
  const level = s.ready ? (s.warnings.length ? 'WARNING' : 'READY') : 'NOT READY'
  const times = v => [v.count, v.p95, v.p99, v.max].map(n => String(n).padStart(9)).join('')
  const peak = s.worstStall
  const phases = (save, type) => save ? [
    'Slowest ' + type + ' checkpoint    ' + new Date(save.at).toISOString(),
    '  ' + (save.gameplay ? 'Gameplay' : 'General') + ' save    ' + save.totalMs + ' ms    ' +
      save.bytes + ' bytes    ' + (save.ok ? 'committed' : 'FAILED'),
    '  Capture ' + save.captureMs + ' ms    write ' + save.writeMs + ' ms    flush ' +
      save.flushMs + ' ms    publish ' + save.publishMs + ' ms',
  ] : []
  return [
    'Velthrain    ' + level + '    ' + new Date(s.at).toISOString(),
    'Public realm    ' + s.online + '/' + s.capacity + ' players    window ' + s.elapsedMs + ' ms',
    'Clock    ' + s.steps + ' steps    ' + s.speedPct + '% speed    max late ' + s.lateMs + ' ms',
    'Work (ms)           count      p95      p99      max',
    'Update          ' + times(s.tick),
    'Save barrier    ' + times(s.barrier),
    ...(s.progress ? ['Progress save   ' + times(s.progress)] : []),
    ...(s.extraWrites ? ['Extra public writes    ' + s.extraWrites] : []),
    'Background save ' + times(s.background),
    'Last realm save    ' + (s.saveAgeMs == null ? 'none this run' : s.saveAgeMs + ' ms ago') +
      '    failed attempts ' + s.failures,
    'Delivery    ' + s.skipped + '/' + s.attempts + ' skipped    peak queue ' + s.peakBytes + ' bytes',
    'Departures    ' + s.disconnects + '    abnormal ' + s.abnormal + '    resumed ' + s.reconnects,
    'Process    ' + s.cpuPct + '% CPU    ' + s.rssMiB + ' MiB RSS    loop p99 ' + s.loopP99Ms + ' ms',
    'Disk free    ' + (s.freeMiB == null ? 'unknown' : s.freeMiB + ' MiB'),
    ...[...s.critical, ...s.warnings].map(name => '  ' + name + '    ' + actions[name]),
    ...phases(s.slowestSave, 'synchronous'),
    ...phases(s.slowestProgress, 'asynchronous'),
    ...(peak ? [
      'Recent peak    ' + peak.gapMs + ' ms    ' + new Date(peak.at).toISOString() +
        '    steps ' + peak.steps + '    late ' + peak.lateMs + ' ms',
      '  Outside update (includes timer wait)    ' + peak.outsideMs +
        ' ms    including synchronous saves ' + peak.outsideBarrierMs + ' ms',
      '  Inside update    ' + peak.updateMs +
        ' ms    including synchronous saves ' + peak.updateBarrierMs + ' ms',
      ...(peak.simulationMs == null ? [] : [
        '  Input and simulation    ' + peak.simulationMs + ' ms    broadcast ' + peak.broadcastMs + ' ms',
      ]),
    ] : []),
  ].join('\n')
}

export function main(args = process.argv.slice(2)) {
  let options
  try {
    options = parseArgs({ args, options: {
      'data-dir': { type: 'string' }, json: { type: 'boolean' }, watch: { type: 'boolean' }, help: { type: 'boolean' },
    } }).values
  } catch {
    console.error(help)
    process.exitCode = 64
    return
  }
  if (options.help) return console.log(help)
  const dir = options['data-dir'] || process.env.VELTHRAIN_DATA_DIR || process.env.DARK_DANCE_DATA_DIR ||
    join(homedir(), '.dark-dance', 'worlds')
  function display() {
    if (options.watch && process.stdout.isTTY && !options.json) process.stdout.write('\x1b[2J\x1b[H')
    try {
      const report = readDashboard(dir)
      console.log(options.json ? JSON.stringify(report) : dashboard(report))
      process.exitCode = !report.ready ? 2 : report.warnings.length ? 1 : 0
    } catch {
      console.log(options.json ? '{"ready":false,"critical":["unavailable"],"warnings":[]}' :
        'Velthrain    NOT READY    Check the service, private data directory and snapshot permissions.')
      process.exitCode = 2
    }
  }
  display()
  if (options.watch) setInterval(display, intervalMs)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
