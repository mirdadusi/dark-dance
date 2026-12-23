// One staging operation at a time across all rooms in a store. A request
// behind a busy writer captures the latest room state only when it starts.
// Explicit transactions can cancel both the pending request and the running
// publication, even if they received a staged copy of the room object.
import { randomBytes } from 'node:crypto'
import { renameSync } from 'node:fs'
import { unlink, writeFile } from 'node:fs/promises'
import { setImmediate as yieldTurn } from 'node:timers/promises'

// Retrying a snapshot above the format limit needs operator intervention,
// even if plenty of physical disk space remains.
export function checkSaveSize(bytes, limit) {
  if (bytes > limit)
    throw Object.assign(Error('Invalid party checkpoint. Size limit exceeded.'), { code: 'CHECKPOINT_TOO_LARGE' })
}

export function checkpointWriter(capture, destination, committed, abandoned) {
  // A fast host restart can start a new writer before cancelled I/O on
  // the old host completes. Each writer only removes its own staging file.
  const suffix = '.' + randomBytes(8).toString('hex') + '.pending'
  const waiting = new Map()
  let running

  function supersede(code) {
    if (running?.code === code) running.cancelled = true
    const next = waiting.get(code)
    if (next) {
      waiting.delete(code)
      next.resolve(false)
    }
  }

  async function publish(job) {
    const { code, room } = job
    const file = destination(code)
    const temp = file + suffix
    const { prefix, rows, limit, encode } = capture(room)
    // Avoid a giant JSON concatenation, UTF-8 conversion and long run of
    // synchronous work for a mature realm. The scheduler gets a chance to
    // run simulation and sockets even when a write completes immediately.
    async function* chunks() {
      let chunk = prefix
      let budget = limit, end = performance.now() + 2
      for (let i = 0; i < rows.length; i++) {
        if (job.cancelled) return
        chunk += (i ? ',' : '') + encode(rows[i])
        if (chunk.length >= 128 * 1024 || performance.now() >= end) {
          const bytes = Buffer.byteLength(chunk)
          checkSaveSize(bytes, budget)
          budget -= bytes
          yield chunk
          await yieldTurn()
          chunk = ''
          end = performance.now() + 2
        }
      }
      chunk += ']}'
      checkSaveSize(Buffer.byteLength(chunk), budget)
      yield chunk
    }

    // Only the simulation thread can publish a file. The callback and
    // rename must be indivisible with respect to a synchronous transaction.
    try {
      // Clean abandoned stages on the first write only. Merely opening a
      // store for inspection never touches another host's staging files.
      if (abandoned.length)
        await Promise.all(abandoned.splice(0).map(path => unlink(path).catch(() => {})))
      if (job.cancelled) return false
      await writeFile(temp, chunks(), { flag: 'wx', mode: 0o600, flush: true })
      if (!job.cancelled) {
        renameSync(temp, file)
        job.committed = true
        committed(code)
        return true
      }
    } finally {
      if (!job.committed) await unlink(temp).catch(() => {})
    }
    return false
  }

  async function pump() {
    if (running) return
    while (waiting.size) {
      const job = waiting.values().next().value
      running = job
      waiting.delete(job.code)
      try {
        job.resolve(await publish(job))
      } catch (error) {
        if (job.cancelled) job.resolve(false)
        else job.reject(error)
      } finally {
        running = null
      }
    }
  }

  function schedule(room) {
    const { code } = room
    const next = waiting.get(code)
    if (next) {
      next.room = room
      return next.promise
    }
    const job = { code, room, ...Promise.withResolvers() }
    waiting.set(code, job)
    pump()
    return job.promise
  }
  return { schedule, supersede }
}
