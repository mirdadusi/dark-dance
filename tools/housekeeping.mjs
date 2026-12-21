// Dark Dance generates disposable screenshots, but test-results may also
// contain hand-written diagnostics. Never recursively remove a directory.
import { readdirSync, lstatSync, statfsSync, unlinkSync, rmdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MiB = 1024 ** 2
const hour = 3600 * 1000
const root = dirname(dirname(fileURLToPath(import.meta.url)))
export function captures(dir, now = Date.now(), limit = 32 * MiB) {
  if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) return []
  const files = readdirSync(dir)
    .filter((name) => /^[\w.-]+\.(jpg|png|webp|webm)$/i.test(name))
    .map((name) => ({ name, stat: lstatSync(join(dir, name)) }))
    .filter(({ stat }) => stat.isFile() && stat.nlink === 1 && owned(stat))
    .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)
  let used = 0
  return files.filter(({ stat }) => {
    used += stat.size
    const age = now - stat.mtimeMs
    return age > 7 * 24 * hour || (age > 6 * hour && used > limit)
  })
}

const info = (path) => lstatSync(path, { throwIfNoEntry: false })
const owned = (s) => s && (!process.getuid || s.uid === process.getuid())
const same = (a, b) =>
  a && b && a.dev === b.dev && a.ino === b.ino && a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs
const oldFile = (s, now) => owned(s) && s.isFile() && s.nlink === 1 && now - s.mtimeMs > 24 * hour

// Interrupted Vite writes are siblings of the active optimizer. Never walk
// the active deps tree, traverse links or erase an unknown directory.
export function viteResidue(base, now = Date.now()) {
  const modules = join(base, 'node_modules')
  if (!info(base)?.isDirectory() || !info(modules)?.isDirectory()) return []
  const stale = []
  for (const name of ['.vite-temp', '.vite']) {
    const dir = join(modules, name)
    if (!info(dir)?.isDirectory()) continue
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry),
        stat = info(path)
      if (name === '.vite-temp') {
        if (/^vite\.config\.js\.timestamp-\d{13}-[\da-f]+\.mjs$/.test(entry) && oldFile(stat, now))
          stale.push({ path, stat, files: [], size: stat.size })
        continue
      }
      if (
        !/^deps_temp_[\da-f]{8}$/.test(entry) ||
        !owned(stat) ||
        !stat.isDirectory() ||
        now - stat.mtimeMs <= 24 * hour
      )
        continue
      const files = readdirSync(path)
        .sort()
        .map((name) => ({ name, stat: info(join(path, name)) }))
      if (
        files.every(
          (f) =>
            /^(?:package\.json|_metadata\.json|[\w@.-]+\.js(?:\.map)?)$/.test(f.name) && oldFile(f.stat, now),
        )
      )
        stale.push({ path, stat, files, size: files.reduce((bytes, f) => bytes + f.stat.size, 0) })
    }
  }
  return stale
}

export function pruneResidue(base, preview, now = Date.now()) {
  // Re-enumerate approved paths. A file can disappear, change or gain a
  // second link between the initial scan and the final prebuild check.
  for (const entry of viteResidue(base, now)) {
    const prior = preview.find((row) => row.path === entry.path)
    if (!prior || !same(entry.stat, prior.stat) || prior.files.length !== entry.files.length) continue
    if (!entry.files.every((f, i) => f.name === prior.files[i].name && same(f.stat, prior.files[i].stat)))
      continue
    if (!same(info(entry.path), entry.stat)) continue
    if (entry.stat.isFile()) {
      unlinkSync(entry.path)
      continue
    }
    for (const f of entry.files) {
      const path = join(entry.path, f.name)
      if (same(info(path), f.stat)) unlinkSync(path)
    }
    if (!readdirSync(entry.path).length) rmdirSync(entry.path)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = join(root, 'test-results')
  const stale = captures(dir)
  const apply = process.argv.includes('--apply')
  for (const { name, stat } of stale) {
    if (!apply) console.log('Would remove test-results/' + name)
    else {
      const file = join(dir, name)
      const current = lstatSync(file, { throwIfNoEntry: false })
      if (current?.isFile() && current.nlink === 1 && same(current, stat) && owned(current)) unlinkSync(file)
    }
  }
  const jobs = viteResidue(root)
  if (apply) pruneResidue(root, jobs)
  else for (const j of jobs) console.log('Would remove ' + j.path)
  console.log(
    `Vite temporary jobs eligible: ${jobs.length} (${(jobs.reduce((n, j) => n + j.size, 0) / MiB).toFixed(
      1,
    )} MiB).`,
  )
  const { bavail, bsize } = statfsSync(root)
  const free = Math.floor((bavail * bsize) / MiB)
  const amount = stale.reduce((sum, f) => sum + f.stat.size, 0) / MiB
  console.log(
    `${apply ? 'Pruned' : 'Eligible'}: ${stale.length} test captures (${amount.toFixed(
      1,
    )} MiB). Disk free: ${free} MiB.`,
  )
  if (process.argv.includes('--build') && free < 512) {
    console.error('Below the 512 MiB reserve. Free space before generating another build.')
    process.exitCode = 1
  }
}
