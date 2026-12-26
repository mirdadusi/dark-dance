// Both the game and generator bind only to loopback. The sequence stops at
// the first failed measurement, missing checkpoint or changed candidate.
import { fingerprint } from '../tools/release-check.mjs'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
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

function onPower() {
  if (process.platform !== 'darwin') return true
  return /AC Power/.test(execFileSync('/usr/bin/pmset', ['-g', 'batt'], { encoding: 'utf8', timeout: 5000 }).split('\n')[0])
}

export function resourceIssue(pluggedIn, freeMiB, reserve) {
  if (!pluggedIn) return 'off-ac-power'
  if (!Number.isFinite(freeMiB) || freeMiB < reserve) return 'disk-reserve'
}

// Wait only before the very first stage. Sleep counts towards the wall-clock
// deadline. Never join two pieces of an interrupted run.
export async function waitForPower({ signal, power = onPower, clock = Date.now, pause = sleep, unchanged }) {
  const deadline = clock() + 86400000
  for (;;) {
    signal.throwIfAborted()
    if (clock() >= deadline) throw Error('Power wait expired')
    if (power()) {
      if (!unchanged()) throw Error('Source changed while waiting')
      return
    }
    await pause(60000, undefined, { signal })
  }
}

async function run(sequence, wait) {
  const target = { '--rehearsal': 120, '--through-two-hours': 7200, '--through-day': 86400 }[sequence]
  if (!Number.isInteger(target)) throw Error('Choose --rehearsal, --through-two-hours or --through-day')
  const parent = join(root, 'test-results')
  mkdirSync(parent, { recursive: true })
  const directory = mkdtempSync(join(parent, 'observation-'))
  console.log(directory)
  const fingerprintAtStart = fingerprint(root)
  const runs = []
  const status = (state, seconds, reason) => writeFileSync(join(directory, 'status.json'), JSON.stringify({
    state, seconds, reason, at: new Date().toISOString(), pid: process.pid, node: process.version, fingerprint: fingerprintAtStart, runs,
  }) + '\n', { mode: 0o600 })
  const controller = new AbortController()
  let child, awake, interrupted, reserve = 2144, current
  function cancel(reason) {
    interrupted ??= Error(reason || 'Cancelled')
    controller.abort()
    child?.kill('SIGTERM')
  }
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(name, cancel)
  const resources = () => resourceIssue(onPower(), Math.min(freeSpace(directory), freeSpace(tmpdir())), reserve)
  function check() {
    if (interrupted) throw interrupted
    const issue = resources()
    if (issue) throw Error(issue)
    if (fingerprint(root) !== fingerprintAtStart) throw Error('Source changed during observation')
  }
  try {
    if (wait) {
      if (process.platform !== 'darwin' || wait !== '--wait-for-power')
        throw Error('Only --wait-for-power on macOS is supported')
      status('waiting-for-power', 120)
      await waitForPower({ signal: controller.signal, unchanged: () => fingerprint(root) === fingerprintAtStart })
      check()
      awake = spawn('/usr/bin/caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' })
      awake.once('error', () => cancel('Cannot prevent idle sleep'))
      awake.once('exit', () => cancel('Idle sleep protection ended'))
    }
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
      runs.push(report.runId)
      writeFileSync(path('report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
      console.log('Verified', seconds, 'seconds and', report.restored, 'restored accounts')
      if (target === seconds) break
      if (seconds === 7200)
        reserve = spareMiB([watch, play, path('progress.log')].reduce((n, file) => n + statSync(file).size, 0), report.worldBytes)
    }
    status('passed', target)
  } catch (error) {
    const reason = ['off-ac-power', 'disk-reserve', 'Power wait expired', 'Source changed while waiting']
      .includes(error.message) ? error.message : undefined
    status('failed', current, reason)
    throw error
  } finally {
    awake?.kill()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await run(process.argv[2] ?? '--rehearsal', process.argv[3])
