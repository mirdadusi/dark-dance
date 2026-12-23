// Alternate full and incremental encoders on identical private-party ticks.
// Keep a separate level-2 deflate stream per receiver and format, as in ws
// with server context takeover. Counts exclude frame headers and transport.
import assert from 'node:assert/strict'
import { createDeflateRaw, constants } from 'node:zlib'
import { createWorld, join, step } from '../src/core/sim.js'
import { partyFrames } from '../src/net/hero-snapshot.js'
import { partyBroadcast } from '../src/net/party-stream.js'
import { readState } from '../src/net/stream.js'

function receiver() {
  const codec = createDeflateRaw({ level: 2 })
  let bytes = 0
  codec.on('data', chunk => { bytes += chunk.length })
  return {
    close: () => codec.destroy(),
    compress(packet) {
      bytes = 0
      return new Promise((resolve, reject) => {
        codec.once('error', reject)
        codec.write(packet)
        codec.flush(constants.Z_SYNC_FLUSH, () => {
          codec.off('error', reject)
          resolve(bytes - 4) // permessage-deflate removes the four-byte trailer
        })
      })
    },
  }
}

const room = { world: createWorld(), members: [] }
room.world.lootSeed = 123
room.world.publicRealm = false
for (let i = 0; i < 4; i++) {
  const id = 'p' + (1000000000000000 + i)
  join(room.world, id, 'Guest' + i)
  room.members.push({ id, partyStream: 3 })
}
const prior = {}, streams = { full: receiver(), delta: receiver() }
const samples = { full: [], delta: [] }
try {
  for (let i = 0; i < 240; i++) {
    const inputs = {}
    for (const [k, p] of room.members.entries())
      inputs[p.id] = { x: Math.cos(i / 20 + k), z: Math.sin(i / 20 + k), auto: true, cast: (i + k) % 10 ? -1 : 0 }
    const events = step(room.world, inputs, .05)
    for (const mode of i % 2 ? ['full', 'delta'] : ['delta', 'full']) {
      const start = performance.now()
      const full = mode === 'full'
      const emit = full ? partyFrames(room.world, events) : partyBroadcast(room, events)
      const packets = room.members.map(p => emit(full ? p.id : p))
      const encode4 = performance.now() - start
      const packet = Buffer.from(packets[0])
      const before = performance.now()
      prior[mode] = readState(prior[mode], JSON.parse(packet.toString()), room.members[0].id)
      const decode1 = performance.now() - before
      const compressed = await streams[mode].compress(packet)
      if (i >= 40) samples[mode].push({ bytes: packet.length, compressed, encode4, decode1 })
    }
    assert.deepEqual(prior.delta, prior.full)
  }
} finally {
  for (const stream of Object.values(streams)) stream.close()
}
const means = {}
for (const [mode, rows] of Object.entries(samples)) {
  const mean = key => rows.reduce((total, row) => total + row[key], 0) / rows.length
  means[mode] = { bytes: Math.round(mean('bytes')), compressed: Math.round(mean('compressed')),
    encode4ms: +mean('encode4').toFixed(3), decode1ms: +mean('decode1').toFixed(3) }
}
console.log(JSON.stringify(means))
assert.ok(means.delta.bytes < means.full.bytes / 2)
assert.ok(means.delta.compressed < means.full.compressed)
