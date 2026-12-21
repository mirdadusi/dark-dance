// CPU-only projection benchmark. Warm up 20 cycles, then measure 60 rounds of
// two 50 ms combat ticks plus a shared view and all recipient-specific packets.
import { createWorld, join, step } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
const n = 1000
const world = createWorld()
world.publicRealm = true
const room = { world, byId: new Map(), members: [] }
const inputs = {}
for (let i = 0; i < n; i++) {
  const id = 'p' + (1000000000000000 + i)
  join(world, id, 'Guest' + i)
  room.byId.set(id, { profile: { friends: [] } })
  room.members.push({ id, packed: !process.argv.includes('--plain') })
  inputs[id] = { action: 'travel:' + (i % 12) }
}
step(world, inputs, 0.05)
let times = [],
  total = 0
for (let i = 0; i < 80; i++) {
  const start = performance.now()
  const events = []
  for (let j = 0; j < 2; j++) {
    const a = (i * 2 + j) / 20
    for (let k = 0; k < n; k++) {
      const input = inputs[room.members[k].id]
      input.action = undefined
      input.cast = (k + i * 2 + j) % 10 === 0 ? 0 : -1
      input.x = Math.cos(a + k * 2.39)
      input.z = Math.sin(a + k * 2.39)
    }
    events.push(...step(world, inputs, 0.05))
  }
  const sim = performance.now()
  const send = realmBroadcast(room, events)
  const encode = performance.now()
  for (const peer of room.members) {
    const packet = send(peer)
    total += packet.length
  }
  const end = performance.now()
  if (i > 19) times.push([sim - start, encode - sim, end - encode, end - start])
}
const sum = (i) => {
  let r = times.map((a) => a[i]).sort((a, b) => a - b)
  return [r.reduce((a, b) => a + b) / r.length, r[Math.floor(0.95 * r.length)]].map((x) =>
    Number(x.toFixed(2)),
  )
}
console.log(
  'simulation, world, viewers, total [mean,p95] and Mbps',
  ...[0, 1, 2, 3].map(sum),
  (total * 8) / 1e6 / 8,
)
