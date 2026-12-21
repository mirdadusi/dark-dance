// The development benchmark allows 10% drift for historical comparison.
// Raising the public ceiling has a stricter, explicit service objective.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function capacityIssues(row, final) {
  const checks = {
    transport: row.transport === 'loopback WSS + Caddy',
    online: row.count === 1000 && row.online === 1000 && row.unexpected === 0,
    elapsed: row.elapsed >= 60,
    clock: row.clockPercent >= 99 && row.clockPercent <= 101,
    delivery:
      row.minFrames >= 8 * row.elapsed && Number.isFinite(row.p95FrameGapMs) && row.p95FrameGapMs < 200,
    controls: row.samplesHz >= 27 && row.perPlayerInputHz >= (row.input === 'client' ? 4 : 27),
    gameplay: row.moved >= 950 && row.cast >= 950 && row.chat === 1000,
    activity:
      Array.isArray(row.activity) &&
      row.activity.length >= Math.floor(row.elapsed / 10) &&
      row.activity.every((window) => window.moved >= 950 && window.cast >= 950),
    restore: final?.restored === 1000,
    benchmark: row.pass === true,
  }
  return Object.keys(checks).filter((key) => !checks[key])
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = readFileSync(process.argv[2] ?? 0, 'utf8')
    .trim()
    .split(/\r?\n/)
    .filter((s) => s.startsWith('{'))
    .map((s) => JSON.parse(s))
  const rows = data.filter((row) => row.count === 1000)
  const final = data.at(-1)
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
