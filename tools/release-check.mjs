// Local evidence for an operator. This command never publishes or uploads files.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dayReport } from './day-report.mjs'

const read = file => JSON.parse(readFileSync(file, 'utf8'))
function digest(root, names) {
  const hash = createHash('sha256')
  function visit(name) {
    const path = join(root, name)
    const stat = lstatSync(path)
    if (stat.isDirectory()) {
      for (const child of readdirSync(path).sort())
        if (child !== '.DS_Store') visit(name + '/' + child)
      return
    }
    if (!stat.isFile()) throw Error('Unexpected non-file in candidate: ' + name)
    const bytes = readFileSync(path)
    hash.update(name + '\0' + bytes.length + '\0').update(bytes)
  }
  for (const name of names) visit(name)
  return hash.digest('hex')
}

export function fingerprint(root) {
  return digest(root, ['package.json', 'package-lock.json', 'index.html', 'server.js',
    'vite.config.js', 'src', 'public', 'tests', 'tools'])
}

export function receipt(root) {
  const { version } = read(join(root, 'package.json'))
  const lock = read(join(root, 'package-lock.json'))
  if (!version || lock.version !== version || lock.packages?.['']?.version !== version)
    throw Error('Package versions disagree')
  const bundle = digest(root, ['dist'])
  const html = readFileSync(join(root, 'dist/index.html'), 'utf8')
  const entry = html.match(/<script[^>]*type="module"[^>]*src="\.\/(assets\/index-[\w-]{8}\.js)"/)?.[1]
  if (!entry || !html.includes('Version ' + version + '</') || !lstatSync(join(root, 'dist', entry)).size)
    throw Error('Missing built version or entry module')
  return { version, node: process.version, entry, fingerprint: fingerprint(root), bundle }
}

export function verify(root, frozen) {
  const current = receipt(root)
  if (frozen.version !== current.version || frozen.fingerprint !== current.fingerprint) throw Error('Source changed')
  if (frozen.entry !== current.entry || frozen.bundle !== current.bundle) throw Error('Bundle changed')
  if (frozen.node !== current.node) throw Error('Node version changed')
  return current
}

export function checkSequence(status, frozen, replay) {
  if (status.state !== 'passed' || status.seconds !== 86400 || status.runs?.length !== 3)
    throw Error('Full observation sequence required')
  if (status.fingerprint !== frozen.fingerprint || status.node !== frozen.node)
    throw Error('Observation belongs to a different candidate or runtime')
  let end = 0
  return [120, 7200, 86400].map((seconds, index) => {
    const report = replay(seconds)
    const start = Date.parse(report.startedAt)
    if (report.seconds !== seconds || !report.runId || status.runs.indexOf(report.runId) !== index ||
        !Number.isFinite(start) || start < end) throw Error('Wrong or overlapping observation')
    end = start + seconds * 1000
    return { seconds, restored: report.restored, intervals: report.intervals, warnings: report.warnings }
  })
}

function main([command, option, directory, ...rest]) {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const path = join(root, 'test-results', 'candidate.json')
  if (command === '--freeze' && !option) {
    const before = fingerprint(root)
    execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], { cwd: root, stdio: 'inherit' })
    const frozen = receipt(root)
    if (before !== frozen.fingerprint) throw Error('Source changed during build')
    mkdirSync(join(root, 'test-results'), { recursive: true })
    const temp = path + '.' + process.pid
    writeFileSync(temp, JSON.stringify(frozen, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    renameSync(temp, path)
    console.log('Recorded build', frozen)
  } else if (command === '--check' && (!option || (option === '--day' && directory && !rest.length))) {
    const frozen = verify(root, read(path))
    console.log('Matched build', frozen)
    if (option) {
      const status = read(join(directory, 'status.json'))
      const summary = checkSequence(status, frozen, seconds =>
        dayReport(join(directory, seconds + '-watch.jsonl'), join(directory, seconds + '-play.jsonl'),
          seconds === 86400 ? '--require-day' : seconds === 7200 ? '--require-two-hours' : '--rehearsal'))
      console.log('Replayed local observations', summary)
    }
  } else throw Error('Use npm run release:freeze or npm run release:check [-- --day DIRECTORY]')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main(process.argv.slice(2))
