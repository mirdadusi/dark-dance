// Operator terminal only. This entry point has no HTTP routes and never opens
// the account database, chat, logs, or save files.
import {
  closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readdirSync, statSync, unlinkSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { validReport } from '../net/diagnostics.js'
import { recordBytes, reportFile, reportLimit, retentionMs } from './diagnostic-store.js'

const help = `Run on the game host with the server's VELTHRAIN_DATA_DIR.
  node src/server/diagnostic-review.js              Summarize reports by configuration
  node src/server/diagnostic-review.js show ID      Inspect one report and its recent frames
  node src/server/diagnostic-review.js json ID      Print the validated report in JSON
  node src/server/diagnostic-review.js delete ID    Permanently remove one report
ID is the 16-character lowercase hexadecimal receipt. Keep the output private.`

const same = (a, b) => a.dev === b.dev && a.ino === b.ino
const privateMode = stat => !(stat.mode & 0o077)

function enterInbox() {
  // The trusted data root can be a systemd-managed path. Reject symlinks
  // inside it. Pin the working directory before reading any relative names.
  process.chdir(process.env.VELTHRAIN_DATA_DIR || process.env.DARK_DANCE_DATA_DIR ||
    join(homedir(), '.dark-dance', 'worlds'))
  const dir = lstatSync('diagnostics', { throwIfNoEntry: false })
  if (!dir) return false
  if (!dir.isDirectory() || !privateMode(dir)) throw Error()
  process.chdir('diagnostics')
  if (!same(dir, statSync('.'))) throw Error()
  return true
}

function readRecord(file, now) {
  let fd
  try {
    fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    const stat = fstatSync(fd)
    if (!stat.isFile() || !privateMode(stat) || stat.nlink !== 1 || stat.size > recordBytes) return
    const row = JSON.parse(readFileSync(fd, 'utf8'))
    if (Object.keys(row).length !== 3 || row.id !== file.slice(0, -5) ||
        !Number.isSafeInteger(row.receivedAt) || row.receivedAt > now ||
        now - row.receivedAt >= retentionMs || !validReport(row.report)) return
    return { row, stat }
  } catch {
    // The server can expire a record during review. Never echo a parser
    // exception, which may contain parts of a malformed private record.
    return undefined
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}

function configuration({ issue, game, revision, shell, mode, graphics: g }) {
  return [
    issue, game + '/' + revision, shell, mode, g.width + '×' + g.height,
    'preset ' + g.preset + ' → ' + g.quality, g.resolution + '%',
    g.adaptive ? 'adaptive ' + g.priority : 'fixed',
    'shadows ' + (g.shadow === -1 ? 'auto' : g.shadow),
    'weather ' + g.weather + ' → ' + g.effects, 'scenery ' + g.scenery, 'characters ' + g.characters,
  ].join(' · ')
}

function overview({ id, receivedAt, report: { session, timeline } }) {
  const parts = [id, new Date(receivedAt).toISOString()]
  if (timeline.length) {
    // The last bucket can be partial. Weight by time, not by bucket count.
    const ms = timeline.reduce((n, item) => n + item.ms, 0)
    const frames = timeline.reduce((n, item) => n + item.frames, 0)
    parts.push((frames * 1000 / ms).toFixed(1) + ' fps over ' + ms + ' ms')
  } else parts.push('No frame samples')
  const tail = n => (n === 1023 ? '≥' : '') + n + ' ms'
  if (session) parts.push(
    'session ' + session.seconds + ' s', 'p95 ' + tail(session.p95), 'p99 ' + tail(session.p99),
    'longest ' + session.longest + ' ms', session.stalls + ' frames ≥250 ms',
  )
  const menu = session?.menu
  if (menu?.longestFrameMs) parts.push(
    'longest menu frame ' + menu.longestFrameMs + ' ms', menu.stalls + ' menu frames ≥250 ms',
  )
  if (menu?.responses) parts.push(
    'longest estimated menu response ' + menu.longestResponseMs + ' ms',
    menu.slowResponses + '/' + menu.responses + ' menu responses ≥250 ms',
  )
  return parts.join(' · ')
}

function summarize(files, now) {
  if (files.length > reportLimit) throw Error()
  const groups = new Map()
  const rows = files.map(file => readRecord(file, now)?.row).filter(Boolean)
  for (const row of rows.sort((a, b) => b.receivedAt - a.receivedAt)) {
    const label = configuration(row.report)
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label).push(overview(row))
  }
  if (!groups.size) console.log('No reports available.')
  for (const [label, entries] of groups) {
    console.log(entries.length + (entries.length === 1 ? ' report · ' : ' reports · ') + label)
    for (const entry of entries) console.log('  ' + entry)
  }
  if (files.length > rows.length) console.error('Skipped expired, unavailable or invalid records.')
}

function show(row) {
  console.log(configuration(row.report))
  console.log(overview(row))
  const { startupMs, rendererMs, longestGapMs, gaps } = row.report.timing
  console.log([
    'menu ready ' + startupMs + ' ms', 'renderer preparation ' + rendererMs + ' ms',
    'longest world update gap ' + longestGapMs + ' ms', gaps + ' update gaps ≥250 ms',
  ].join(' · '))
  let time = 0
  for (const sample of row.report.timeline) {
    const start = time
    time += sample.ms
    console.log([
      start + '–' + time + ' ms', (sample.frames * 1000 / sample.ms).toFixed(1) + ' fps',
      'worst ' + sample.worst + ' ms', 'stalls ' + sample.stalls, 'loop ' + sample.loop + ' ms',
      sample.draws + ' draws', sample.triangles + ' triangles', sample.width + '×' + sample.height, sample.effects,
    ].join(' · '))
  }
}

function run(args) {
  const [action, id] = args
  if (args.length === 1 && action === '--help') return console.log(help)
  if (!args.length) {
    const files = enterInbox() ? readdirSync('.').filter(name => reportFile.test(name)) : []
    return summarize(files, Date.now())
  }
  const file = id + '.json'
  if (args.length !== 2 || !['show', 'json', 'delete'].includes(action) || !reportFile.test(file)) {
    console.error(help)
    process.exitCode = 1
    return
  }
  const record = enterInbox() && readRecord(file, Date.now())
  if (!record) throw Error()
  if (action === 'show') return show(record.row)
  if (action === 'json') return console.log(JSON.stringify(record.row, null, 2))
  if (!same(record.stat, lstatSync(file))) throw Error()
  unlinkSync(file)
  console.log('Deleted report ' + id)
}

try {
  run(process.argv.slice(2))
} catch {
  console.error('Report or inbox unavailable. Check the ID, retention period, permissions and VELTHRAIN_DATA_DIR.')
  process.exitCode = 1
}
