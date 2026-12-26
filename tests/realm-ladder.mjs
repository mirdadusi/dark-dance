// Drive the normal loopback benchmark one process and disposable world at
// a time. Never feed an alternate destination or seat count to a live host.
import { closeSync, mkdirSync, openSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { soakReport } from '../tools/realm-endurance.mjs'
import { scenarioPassed } from './realm-scenarios.mjs'

const stages = [200, 350, 500, 1000]
const scenarios = { 350: 'trade', 500: 'boss' }

export function trialIssues(count, rows) {
  if (!Array.isArray(rows) || rows.length !== 2) return ['incomplete']
  const [row, restart] = rows
  const { issues } = soakReport(row, restart)
  if (issues.length) return issues
  if (row.count !== count || restart.capacity !== count || row.transport !== 'direct WS')
    return ['fixture']
  if (count === 200) {
    if (row.mode !== 'mixed' || row.seconds !== 120 || row.route !== 'vigil' || !row.rehearsal)
      return ['siege']
  } else {
    if (row.seconds !== 60 || row.mode !== 'distributed') return ['duration']
    const kind = scenarios[count]
    if (kind ? !scenarioPassed(kind, row.scenario, row.seconds) : row.scenario !== undefined)
      return ['scenario']
  }
  return []
}

export function runTrials(counts, measure) {
  const results = []
  for (const count of counts) {
    const rows = measure(count)
    const issues = trialIssues(count, rows)
    results.push({ count, issues })
    if (issues.length) break
  }
  return results
}

function run(baseline, target) {
  if (!baseline || !target) throw Error('Usage: node tests/realm-ladder.mjs MIXED_SIEGE.jsonl FRESH_DIRECTORY')
  mkdirSync(target, { mode: 0o700 })
  const results = runTrials(stages, count => {
    const file = count === 200 ? baseline : join(target, count + '.jsonl')
    if (count !== 200) {
      const kind = scenarios[count]
      const fixture = fileURLToPath(new URL('./realm-capacity.mjs', import.meta.url))
      const output = openSync(file, 'wx', 0o600)
      console.error('Starting', count, 'local clients for', kind ?? 'distributed')
      try {
        const child = spawnSync(process.execPath, [
          fixture, String(count), '60', '30', '--play', '--soak', ...(kind ? ['--scene=' + kind] : []),
        ], {
          env: { ...process.env, VELTHRAIN_REALM_SIZE: String(count) },
          stdio: ['ignore', output, 'inherit'],
        })
        if (child.error) throw child.error
        if (child.status !== 0) {
          console.error('Stopped at', count, 'with error code', child.status, 'or signal', child.signal)
          process.exitCode = 1
        }
      } finally {
        closeSync(output)
      }
    }
    const rows = readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
    const [row] = rows
    console.log(JSON.stringify({
      count, file, scene: row?.scenario, clock: row?.clockPercent, p95: row?.delivery?.worstClientP95Ms,
      worst: row?.delivery?.worstGapMs, issues: trialIssues(count, rows),
    }))
    // A nonzero process exit is decisive even if a partial log looks good.
    return process.exitCode ? [] : rows
  })
  if (results.at(-1).issues.length) process.exitCode = 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  run(process.argv[2], process.argv[3])
