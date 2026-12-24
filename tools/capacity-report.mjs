// The development benchmark allows 10% drift for historical comparison.
// Raising the public ceiling has a stricter, explicit service objective.
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import {
  activityReport, delivered, enduranceShape, memoryFields, memoryTrend, restoredRun, siegeReport, soakReport, workloadIssues,
} from './realm-endurance.mjs'

function issuesAt(row, final, target, total) {
  const active = n => Number.isSafeInteger(n) && n >= Math.ceil(target * 0.95) && n <= target
  const checks = {
    transport: row.transport === 'loopback WSS + Caddy',
    online: row.count === target && row.online === target && row.unexpected === 0,
    elapsed: Number.isFinite(row.elapsed) && row.elapsed >= 60,
    clock: Number.isFinite(row.clockPercent) && row.clockPercent >= 99 && row.clockPercent <= 101,
    delivery: delivered(row.delivery, target, row.elapsed, row),
    controls: Number.isFinite(row.samplesHz) && row.samplesHz >= 27 && Number.isFinite(row.perPlayerInputHz) &&
      (row.input === 'client' ? row.perPlayerInputHz >= 4 : row.input === 'raw' && row.perPlayerInputHz >= 27),
    gameplay: active(row.moved) && active(row.cast) && row.chat === target,
    activity:
      Array.isArray(row.activity) &&
      row.activity.length === Math.floor(row.elapsed / 10) &&
      row.activity.every(window => active(window?.moved) && active(window?.cast)),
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
  const issues = workloadIssues(row, true)
  if (!restoredRun(row, final)) issues.push('restore')
  if (final?.capacity !== n || final?.online !== n) issues.push('admission')
  if (!issues.length && row.pass !== true) issues.push('benchmark')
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

function printDelivery(row) {
  for (const phase of ['delivery', 'distributed', 'crowd']) {
    const result = row[phase]
    if (!result) continue
    console.log(phase, 'worst receiver p95 / p99 / max in ms',
      result.worstClientP95Ms, result.worstClientP99Ms, result.worstGapMs,
      'peak ended at ms', result.worstGapAtMs, 'misses', result.missed)
  }
}

function printActivity(row) {
  console.log('Clock %', row.clockPercent, 'frames per player', row.minFrames, 'to', row.maxFrames,
    'unexpected disconnects', row.unexpected, 'payload Mbit/s', row.outgoingMbps)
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
}

function memoryLines(row) {
  if (row.seconds !== 7200) return []
  const trend = memoryTrend(row.serverHealth)
  if (!trend) return ['Incomplete server memory evidence.']
  const lines = [
    'Server memory in MiB, p10 / median / maximum. External memory includes array buffers.',
    '', '| Minutes | Samples | RSS | Used heap | Allocated heap | External | Array buffers |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ]
  for (const [i, point] of row.serverHealth.memoryMiB.entries()) {
    const values = memoryFields.map(field => point[field].join(' / '))
    lines.push('| ' + [i * 10 + '–' + (i + 1) * 10, point.samples, ...values].join(' | ') + ' |')
  }
  lines.push('| Hour two | MiB/h | ' + trend.map(pair => pair.join(' / ')).join(' | ') + ' |',
    '', 'Hour two shows growth of p10 / median. Review separately for signs of continuing growth.')
  return lines
}

// Only fixed labels, checker-defined failure names and numeric totals belong
// on the public workflow page. Never interpolate a raw record or warning.
function writeJobSummary(row, restored, issues) {
  const number = value => Number.isFinite(value) ? value : '—'
  const activity = activityReport(row)
  const good = activity.seen - activity.invalid.length - activity.missed.length
  const lines = [
    '## Velthrain local endurance · ' + (issues.length ? 'Failed' : 'Passed'), '',
    'The game server and simulated players share one GitHub-hosted Ubuntu runner.',
    '', number(row.count) + ' players · ' + number(row.seconds) + ' seconds · ' +
      number(row.clockPercent) + '% world speed · ' + number(row.unexpected) + ' unexpected disconnects',
    '', good + ' of ' + number(activity.expected) + ' activity windows passed · ' +
      siegeReport(row).seen.length + ' attacks observed · ' + number(restored?.matchingHeroes) + ' matching heroes after reload',
    '', number(restored?.matchingProgress) + ' characters with matching progress',
    '', '| Update gaps (ms) | Worst player p95 | Worst player p99 | Longest gap |', '| --- | ---: | ---: | ---: |',
  ]
  for (const [label, phase] of [['Overall', row.delivery], ['Travel', row.distributed], ['Crowd', row.crowd]])
    lines.push('| ' + [label, number(phase?.worstClientP95Ms), number(phase?.worstClientP99Ms),
      number(phase?.worstGapMs)].join(' | ') + ' |')
  const save = row.serverHealth?.slowestSave
  if (save)
    lines.push('', 'Longest synchronous save took ' + number(save.totalMs) +
      ' ms, including ' + number(save.flushMs) + ' ms in the disk flush.')
  const progress = row.serverHealth?.slowestProgress
  if (progress)
    lines.push('', number(row.serverHealth.progressSaves) + ' asynchronous gameplay saves. Longest attempt took ' +
      number(progress.totalMs) + ' ms, including capture ' + number(progress.captureMs) + ' ms, write ' +
      number(progress.writeMs) + ' ms, flush ' + number(progress.flushMs) + ' ms and publish ' +
      number(progress.publishMs) + ' ms.')
  lines.push('', ...memoryLines(row))
  if (issues.length) lines.push('', 'Failed checks — ' + issues.join(', '))
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const independent = process.argv[2] === '--independent'
  const soak = process.argv[2] === '--soak'
  const strict = process.argv.includes('--require-endurance')
  const summary = process.argv.includes('--job-summary')
  if (summary && (!strict || !process.env.GITHUB_STEP_SUMMARY))
    throw Error('A job summary needs --require-endurance and GITHUB_STEP_SUMMARY')
  const paths = process.argv.slice(independent || soak ? 3 : 2)
    .filter(arg => arg !== '--require-endurance' && arg !== '--job-summary')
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
    printDelivery(row)
    printActivity(row)
    if (row.seconds === 7200) {
      const { memoryMiB, ...health } = row.serverHealth ?? {}
      console.log('Server health', health)
      console.log(memoryLines(row).join('\n'))
    } else console.log('Server health', row.serverHealth)
    if (row.serverHealth?.worstStall && row.startedAt)
      console.log('Worst server stall ended at ms', row.serverHealth.worstStall.at - Date.parse(row.startedAt))
    console.log('Final checkpoint saved', restored?.finalSave === true)
    console.log('Matching restored heroes', restored?.matchingHeroes)
    console.log('Matching character progress', restored?.matchingProgress)
    if (summary) writeJobSummary(row, restored, issues)
    if (issues.length) {
      console.log('Missed', issues.join(', '))
      process.exitCode = 1
    } else console.log(endurance ? 'Passed two-hour local endurance' : 'Passed the shorter or alternate local workload')
  } else if (independent) {
    if (!data.length || data.length % 2 !== 0) throw Error('Expected pairs of stage and restore reports')
    for (let i=0; i<data.length; i+=2) {
      const {count,issues} = independentTrial(data[i], data[i+1])
      if (!data[i].delivery) console.log('Pooled evidence only. Individual receiver timings unavailable.')
      const row = data[i]
      printDelivery(row)
      if (row.seconds) printActivity(row)
      const health = row.serverHealth
      if (health)
        console.log('Host', health.steps, 'steps,', health.saves, 'saves,', health.failures, 'failed,',
          health.skipped, 'skipped, warnings', health.warnings ?? [], 'critical', health.critical)
      console.log('Final checkpoint saved', data[i+1]?.finalSave === true,
        'matching restored heroes', data[i+1]?.matchingHeroes, 'matching progress', data[i+1]?.matchingProgress)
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
