// Both the game and generator bind only to loopback. The sequence stops at
// the first failed measurement, missing checkpoint or changed candidate.
import { createHash } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { dayReport } from '../tools/day-report.mjs'
import { freeSpace } from '../tools/realm-observation.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))

export function spareMiB(evidenceBytes, worldBytes) {
  if (![evidenceBytes, worldBytes].every(n => Number.isSafeInteger(n) && n > 0))
    throw Error('Missing storage measurements')
  // Project twelve times all measured growth plus a checkpoint and a copy.
  return Math.max(2144, 2048 + Math.ceil((12 * evidenceBytes + 14 * worldBytes) / 1048576))
}

function fingerprint() {
  const digest = createHash('sha256')
  const sources = ['package.json', 'package-lock.json', ...['src', 'tests', 'tools'].flatMap(dir =>
    readdirSync(join(root, dir), { recursive: true }).filter(f => /\.(m?js|json)$/.test(f)).map(f => join(dir, f)))]
  for (const name of sources.sort()) digest.update(name + '\0').update(readFileSync(join(root, name))).update('\0')
  return digest.digest('hex')
}

function onPower() {
  if (process.platform !== 'darwin') return true
  return /AC Power/.test(execFileSync('/usr/bin/pmset', ['-g', 'batt'], { encoding: 'utf8', timeout: 5000 }).split('\n')[0])
}

export function resourceIssue(pluggedIn, freeMiB, reserve) {
  if (!pluggedIn) return 'off-ac-power'
  if (!Number.isFinite(freeMiB) || freeMiB < reserve) return 'disk-reserve'
}

async function run(sequence) {
  const target = { '--rehearsal': 120, '--through-two-hours': 7200, '--through-day': 86400 }[sequence]
  if (!Number.isInteger(target)) throw Error('Choose --rehearsal, --through-two-hours or --through-day')
  const parent = join(root, 'test-results')
  mkdirSync(parent, { recursive: true })
  const directory = mkdtempSync(join(parent, 'observation-'))
  console.log(directory)
  const fingerprintAtStart = fingerprint()
  const status = (state, seconds, reason) => writeFileSync(join(directory, 'status.json'), JSON.stringify({
    state, seconds, reason, at: new Date().toISOString(), pid: process.pid, node: process.version, fingerprint: fingerprintAtStart,
  }) + '\n', { mode: 0o600 })
  let child, interrupted, reserve = 2144, current
  function cancel(reason) {
    interrupted ??= Error(reason || 'Cancelled')
    child?.kill('SIGTERM')
  }
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(name, cancel)
  const resources = () => resourceIssue(onPower(), Math.min(freeSpace(directory), freeSpace(tmpdir())), reserve)
  function check() {
    if (interrupted) throw interrupted
    const issue = resources()
    if (issue) throw Error(issue)
    if (fingerprint() !== fingerprintAtStart) throw Error('Source changed during observation')
  }
  try {
    for (const seconds of [120, 7200, 86400]) {
      current = seconds
      check()
      const path = suffix => join(directory, seconds + '-' + suffix)
      const watch = path('watch.jsonl'), play = path('play.jsonl')
      const args = ['tests/realm-capacity.mjs', '200', String(seconds), '30', '--play', '--soak', '--mixed',
        '--observe=' + watch, '--trace-simulation', ...(seconds === 120 ? ['--siege=alderwick'] : [])]
      const out = openSync(play, 'wx', 0o600), err = openSync(path('progress.log'), 'wx', 0o600)
      status('running', seconds)
      const started = Date.now()
      const monitor = setInterval(() => {
        try {
          const issue = resources()
          if (issue) return cancel(issue)
          const last = existsSync(watch) ? statSync(watch).mtimeMs : started
          if (Date.now() - last > (last === started ? 180000 : 30000)) cancel('Missing heartbeat')
        } catch { cancel('Could not monitor local resources') }
      }, 15000)
      try {
        child = spawn(process.execPath, args, {
          cwd: root, env: { ...process.env, VELTHRAIN_REALM_SIZE: '200' }, stdio: ['ignore', out, err],
        })
        const [code] = await once(child, 'close')
        child = undefined
        if (interrupted) throw interrupted
        if (code !== 0) throw Error('Workload stopped. See the private progress log for ' + seconds + ' seconds.')
      } finally {
        clearInterval(monitor)
        closeSync(out)
        closeSync(err)
      }
      check()
      const report = dayReport(watch, play, seconds === 86400 ? '--require-day' :
        seconds === 7200 ? '--require-two-hours' : '--rehearsal')
      writeFileSync(path('report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
      console.log('Verified', seconds, 'seconds and', report.restored, 'restored accounts')
      if (target === seconds) break
      if (seconds === 7200)
        reserve = spareMiB([watch, play, path('progress.log')].reduce((n, file) => n + statSync(file).size, 0), report.worldBytes)
    }
    status('passed', target)
  } catch (error) {
    const reason = ['off-ac-power', 'disk-reserve'].includes(error.message) ? error.message : undefined
    status('failed', current, reason)
    throw error
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await run(process.argv[2] ?? '--rehearsal')
