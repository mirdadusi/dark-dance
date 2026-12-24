// Preload only in a local disposable capacity run. Simulate a single held
// file, not a volume outage. No suppression of the underlying fsync.
import { open } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { basename } from 'node:path'

if (basename(process.argv[1] || '') === 'realm-capacity.mjs' && process.argv[2] === '--server' &&
    process.argv.includes('--direct') && process.argv.includes('--soak')) {
  const fd = await open(new URL(import.meta.url))
  const prototype = Object.getPrototypeOf(fd)
  await fd.close()
  const original = prototype.sync
  const write = prototype.writeFile
  const copies = new WeakMap()
  const siege = process.env.VELTHRAIN_DELAY_AT_SIEGE === '1'
  let armed = false, started = false, held, flushed = 0, same = false, origin
  prototype.writeFile = function (data, ...args) {
    if (armed && (typeof data === 'string' || Buffer.isBuffer(data))) copies.set(this, data)
    return write.call(this, data, ...args)
  }
  prototype.sync = async function () {
    const data = copies.get(this)
    if (!data || !armed) return original.call(this)
    if (started) {
      await original.call(this)
      if (held) {
        if (held === data) same = true
        flushed++
      }
      return
    }
    started = true
    held = data
    const start = performance.now()
    console.error('Holding one public gameplay file at ms', Math.round(start - origin))
    await wait(4374)
    await original.call(this)
    held = undefined
    console.error('Delayed file released', JSON.stringify({
      heldMs: Math.round(performance.now() - start), otherFlushes: flushed, identicalCopy: same,
    }))
  }
  process.on('message', msg => {
    if (msg === 'start') {
      origin = performance.now()
      // Both rehearsals begin 37.5 s before the scheduled siege.
      if (siege) setTimeout(() => { armed = true }, 38000).unref()
      else armed = true
    }
    if (msg === 'sample' && (!started || held || !same))
      throw Error('Missing completed delay or independent flush of identical bytes')
  })
}
