// Fixed-time simulation replay. No sockets, disk writes, client rendering,
// authentication, or wall-clock pacing. Use realm-capacity.mjs for those
// parts of multiplayer that depend on the transport and host scheduler.
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'

const count = Number(process.argv[2] ?? 1000)
const seconds = Number(process.argv[3] ?? 60)
const mode = process.argv[4] ?? 'travel'
assert.ok(Number.isInteger(count) && count >= 2 && count <= 1000)
assert.ok(Number.isInteger(seconds) && seconds >= 1 && seconds <= 600)
assert.ok(['travel', 'crowd', 'held'].includes(mode), 'Use travel, crowd or held.')

const w = createWorld()
w.publicRealm = true
w.lootSeed = 123
const commands = Object.create(null)
const actors = []
for (let i = 0; i < count; i++) {
  const id = 'p' + (10000 + i).toString(16)
  const hero = join(w, id, 'Guest' + i)
  const input = { action: 'travel:' + (mode === 'crowd' ? 1 : i % 12), auto: true }
  commands[id] = input
  actors.push({ hero, input, theta: i * 2.39996323, i })
}
const arrival = performance.now()
step(w, commands, 0.05)
const arrivalMs = performance.now() - arrival
for (const { input } of actors) delete input.action
for (let i = 1; i < 25; i++) step(w, commands, 0.05)

const times = []
let casts = 0,
  events = 0,
  peakBolts = 0
for (let tick = 0; tick < seconds * 20; tick++) {
  for (const { hero, input, theta, i } of actors) {
    const a = theta + (0.95 * tick) / 20
    input.x = Math.cos(a)
    input.z = Math.sin(a)
    input.cast = mode === 'held' || (tick + i) % 10 === 0 ? 0 : -1
    input.action = hero.hp <= 0 && tick % 20 === 0 ? 'revive' : undefined
  }
  const start = performance.now()
  const frame = step(w, commands, 0.05)
  times.push(performance.now() - start)
  events += frame.length
  casts += frame.filter((e) => e.type === 'cast').length
  peakBolts = Math.max(peakBolts, w.bolts.length)
}
const mean = times.reduce((a, b) => a + b) / times.length
const p95 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)]
assert.ok(casts >= count && Math.abs(w.time - seconds - 1.25) < 1e-6)
console.log(
  JSON.stringify({
    mode,
    count,
    seconds,
    casts,
    events,
    peakBolts,
    arrivalMs: +arrivalMs.toFixed(2),
    meanTickMs: +mean.toFixed(3),
    p95TickMs: +p95.toFixed(3),
  }),
)
