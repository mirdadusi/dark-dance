import { randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import { chmod, link, lstat, mkdir, open, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'

export const maxBytes = 24 * 1024
export const recordBytes = maxBytes + 1024
export const reportLimit = 256
export const retentionMs = 14 * 24 * 60 * 60 * 1000
export const reportFile = /^[a-f0-9]{16}\.json$/
const pendingFile = /^[a-f0-9]{16}\.pending$/

async function remove(file) {
  try {
    await unlink(file)
  } catch (error) {
    // The local reviewer can remove an entry concurrently.
    if (error.code !== 'ENOENT') throw error
  }
}

// The game is the sole writer. Store just the expiration index in memory.
// The operator's CLI can see a complete report or no report, never a partial one.
export async function diagnosticStore(dataDir, enabled, now = Date.now) {
  const dir = join(dataDir, 'diagnostics')
  if (enabled) await mkdir(dir, { recursive: true, mode: 0o700 })
  const info = await lstat(dir).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!info) return
  if (!info.isDirectory()) throw new Error('Invalid diagnostic directory')
  async function checkDirectory() {
    const current = await lstat(dir)
    if (!current.isDirectory() || current.dev !== info.dev || current.ino !== info.ino)
      throw new Error('Diagnostic directory changed')
    if (current.mode & 0o077) await chmod(dir, 0o700)
  }
  await checkDirectory()

  const dates = new Map()
  const entries = await readdir(dir, { withFileTypes: true })
  // Remove interrupted writes first, including any remaining hard links
  // from a crash after publication but before removing the staging name.
  for (const entry of entries) {
    if (entry.isFile() && pendingFile.test(entry.name)) await remove(join(dir, entry.name))
  }
  for (const entry of entries) {
    const { name } = entry
    if (!entry.isFile() || !reportFile.test(name)) continue
    try {
      const file = await open(join(dir, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      try {
        const stat = await file.stat()
        if (!stat.isFile() || stat.nlink !== 1) continue
        if (stat.mode & 0o077) await file.chmod(0o600)
        // A restored copy can have a new mtime. Prefer its original receipt time.
        let timestamp = stat.mtimeMs
        if (stat.size <= recordBytes) {
          const text = await file.readFile('utf8')
          try {
            const { receivedAt } = JSON.parse(text)
            if (Number.isSafeInteger(receivedAt)) timestamp = Math.min(timestamp, receivedAt)
          } catch { /* Corrupt entries still age out. */ }
        }
        dates.set(name, timestamp)
      } finally {
        await file.close()
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }

  async function prune(limit) {
    await checkDirectory()
    const cutoff = now() - retentionMs
    // Reconcile CLI deletions before making room for another report.
    if (dates.size > limit) {
      const present = new Set(await readdir(dir))
      for (const name of dates.keys()) if (!present.has(name)) dates.delete(name)
    }
    for (const [name, receivedAt] of [...dates].sort((a, b) => a[1] - b[1])) {
      if (receivedAt > cutoff && dates.size <= limit) break
      await remove(join(dir, name))
      dates.delete(name)
    }
  }

  async function write(report) {
    if (!enabled) throw new Error('Diagnostic intake disabled')
    await checkDirectory()
    const id = randomBytes(8).toString('hex')
    const receivedAt = now()
    const json = JSON.stringify({ id, receivedAt, report })
    if (Buffer.byteLength(json) > recordBytes) throw new Error('Report too large')
    const pending = join(dir, id + '.pending')
    const file = await open(pending, 'wx', 0o600)
    try {
      try {
        await file.writeFile(json)
        await file.sync()
      } finally {
        await file.close()
      }
      await prune(reportLimit - 1)
      await link(pending, join(dir, id + '.json'))
      dates.set(id + '.json', receivedAt)
      return id
    } finally {
      await remove(pending)
    }
  }

  // Serialize publication and expiry, including when incoming reports race
  // for the last slot. A failed operation does not poison subsequent writes.
  await prune(reportLimit)
  let tail = Promise.resolve()
  function schedule(operation) {
    const result = tail.then(operation)
    tail = result.catch(() => {})
    return result
  }
  return {
    save: report => schedule(() => write(report)),
    expire: () => schedule(() => prune(reportLimit)),
    drain: () => tail,
  }
}
