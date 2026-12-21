// Dark Dance generates disposable screenshots, but test-results may also
// contain hand-written diagnostics. Never recursively remove a directory.
import { readdirSync, lstatSync, statfsSync, unlinkSync } from 'node:fs'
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
    .filter(({ stat }) => stat.isFile() && stat.nlink === 1)
    .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)
  let used = 0
  return files.filter(({ stat }) => {
    used += stat.size
    const age = now - stat.mtimeMs
    return age > 7 * 24 * hour || (age > 6 * hour && used > limit)
  })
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
      if (current?.isFile() && current.ino === stat.ino && current.mtimeMs === stat.mtimeMs) unlinkSync(file)
    }
  }
  const { bavail, bsize } = statfsSync(root)
  const free = Math.floor((bavail * bsize) / MiB)
  const amount = stale.reduce((sum, f) => sum + f.stat.size, 0) / MiB
  console.log(
    `${apply ? 'Pruned' : 'Eligible'}: ${stale.length} test captures (${amount.toFixed(1)} MiB). Disk free: ${free} MiB.`,
  )
  if (process.argv.includes('--build') && free < 512) {
    console.error('Below the 512 MiB reserve. Free space before generating another build.')
    process.exitCode = 1
  }
}
