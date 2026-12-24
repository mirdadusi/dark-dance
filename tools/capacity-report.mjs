// The development benchmark allows 10% drift for historical comparison.
// Raising the public ceiling has a stricter, explicit service objective.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { activityReport, enduranceShape, siegeReport, soakReport } from './realm-endurance.mjs'

function issuesAt(row, final, target, total, transport = 'loopback WSS + Caddy') {
  const active = Math.ceil(target * 0.95)
  const checks = {
    transport: row.transport === transport,
    online: row.count === target && row.online === target && row.unexpected === 0,
    elapsed: row.elapsed >= 60,
    clock: row.clockPercent >= 99 && row.clockPercent <= 101,
    delivery:
      row.minFrames >= 8 * row.elapsed && Number.isFinite(row.p95FrameGapMs) && row.p95FrameGapMs < 200,
    controls: row.samplesHz >= 27 && row.perPlayerInputHz >= (row.input === 'client' ? 4 : 27),
    gameplay: row.moved >= active && row.cast >= active && row.chat === target,
    activity:
      Array.isArray(row.activity) &&
      row.activity.length >= Math.floor(row.elapsed / 10) &&
      row.activity.every((window) => window.moved >= active && window.cast >= active),
    restore: final?.restored === total,
    benchmark: row.pass === true,
  }
  return Object.keys(checks).filter((key) => !checks[key])
}
export const capacityIssues = (row, final) => issuesAt(row, final, 1000, 1000)

// Each independent run gets a fresh roster and its own restart check.
// Never combine one run's delivery with another run's restored count.
export function independentTrial(row, final) {
  const n = row.count
  if (!Number.isInteger(n) || n < 2 || n > 1000) throw Error('Invalid population')
  const issues = issuesAt(row, final, n, n, 'independent WSS + Caddy over SSH')
  if (final?.capacity !== n || final?.online !== n) issues.push('admission')
  return { count:n, issues }
}

// Keep every connected account through the entire ramp. The final roster
// must match the largest stage, including when a larger stage was slow.
export function stageSurvey(rows, final) {
  const total = Math.max(...rows.map((r) => r.count))
  let ceiling = 0,
    firstMiss = null
  const stages = rows.map((row) => {
    if (!Number.isInteger(row.count) || row.count < 2 || row.count > 1000) throw Error('Invalid population')
    const issues = issuesAt(row, final, row.count, total)
    if (issues.length) firstMiss ??= row.count
    else if (firstMiss === null) ceiling = Math.max(ceiling, row.count)
    return { count: row.count, issues }
  })
  return { ceiling, firstMiss, stages }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const independent = process.argv[2] === '--independent'
  const soak = process.argv[2] === '--soak'
  const strict = process.argv.includes('--require-endurance')
  const paths = process.argv.slice(independent || soak ? 3 : 2).filter(arg => arg !== '--require-endurance')
  if ((strict && !soak) || paths.length > 1) throw Error('Use --soak [FILE] [--require-endurance] for one capture')
  const data = readFileSync(paths[0] ?? 0, 'utf8')
    .trim()
    .split(/\r?\n/)
    .filter((s) => soak || s.startsWith('{'))
    .map((s) => JSON.parse(s))
  if (soak) {
    if (data.length !== 2) throw Error('Expected one soak measurement and one restore report')
    const [row, restored] = data
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Expected a soak measurement')
    const { issues, endurance } = soakReport(row, restored)
    if (strict && !enduranceShape(row, restored)) issues.push('two-hour mixed run with 200 seats and players required')
    console.log(row.count, 'local players,', row.seconds, 'seconds,', row.mode, 'with', restored?.capacity, 'seats')
    for (const phase of ['delivery', 'distributed', 'crowd']) {
      const result = row[phase]
      if (!result) continue
      console.log(phase, 'worst receiver p95 / p99 / max in ms',
        result.worstClientP95Ms, result.worstClientP99Ms, result.worstGapMs,
        'peak ended at ms', result.worstGapAtMs, 'misses', result.missed)
    }
    const activity = activityReport(row)
    if (row.route === 'vigil') {
      const { seen, missing } = siegeReport(row)
      console.log('Realm seconds', row.worldStart, 'to', row.worldEnd)
      console.log('Observed attacks during rallies', seen.length, seen.join(', '))
      if (missing.length) console.log('Missing attack evidence for game days', missing.join(', '))
    }
    if (activity.complete) console.log('Observed activity', activity.totals)
    if (activity.expected !== activity.seen)
      console.log('Expected', activity.expected, 'activity windows, received', activity.seen)
    for (const i of activity.invalid) console.log('Invalid activity at seconds', i * 10, 'to', (i + 1) * 10)
    console.log('Missed windows', activity.missed.length, 'of', activity.seen - activity.invalid.length,
      'valid samples', activity.failed)
    if (activity.failed.positioned)
      console.log('Missing positions in windows below the arrival target', activity.missing)
    for (const i of activity.missed)
      console.log('Missed activity at seconds', i * 10, 'to', (i + 1) * 10, row.activity[i])
    console.log('Server health', row.serverHealth)
    if (row.serverHealth?.worstStall && row.startedAt)
      console.log('Worst server stall ended at ms', row.serverHealth.worstStall.at - Date.parse(row.startedAt))
    console.log('Final checkpoint saved', restored?.finalSave === true)
    console.log('Matching restored heroes', restored?.matchingHeroes)
    if (issues.length) {
      console.log('Missed', issues.join(', '))
      process.exitCode = 1
    } else console.log(endurance ? 'Passed two-hour local endurance' : 'Passed the shorter or alternate local workload')
  } else if (independent) {
    if (!data.length || data.length % 2 !== 0) throw Error('Expected pairs of stage and restore reports')
    for (let i=0; i<data.length; i+=2) {
      const {count,issues} = independentTrial(data[i], data[i+1])
      console.log(count, issues.length ? 'Missed ' + issues.join(', ') : 'Passed the independent stage')
      if (issues.length) process.exitCode = 1
    }
  } else {
    const rows = data.filter((row) => row.count === 1000)
    const final = data.at(-1)
    const survey = stageSurvey(
      data.filter((r) => r.count && r.input === 'client'),
      final,
    )
    if (survey.stages.length) {
      for (const s of survey.stages)
        console.log(s.count, s.issues.length ? 'Missed ' + s.issues.join(', ') : 'Passed')
      console.log('Highest passing stage before first miss', survey.ceiling)
      if (survey.firstMiss != null) process.exitCode = 1
    }
    if (!rows.length) throw Error('Missing 1,000-player measurement.')
    for (const row of rows) {
      const issues = capacityIssues(row, final)
      console.log(
        row.input,
        issues.length
          ? 'Failed ' + issues.join(', ')
          : 'Passed the loopback target. Verify on a separate generator before raising capacity.',
      )
      if (issues.length) process.exitCode = 1
    }
  }
}
