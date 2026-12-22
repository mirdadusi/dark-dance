import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { liftAt, boltHeight, sweepContact } from '../src/core/leap.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { controlChannel } from '../src/net/control-channel.js'
import { publicMage } from '../src/server/realm-stream.js'
function session() {
  const w = createWorld()
  const p = join(w, 'me', 'Finn')
  w.enemies = []
  p.safe = 0
  return { w, p }
}
test('A quick jump survives a neutral sample, consumes once and respects landing and cooldown', () => {
  const channel = controlChannel()
  assert.equal(channel({ jump: true }, 20), true)
  const peer = { input: {}, actions: [] }
  acceptInput(peer, { jump: true }, 5)
  acceptInput(peer, { x: 1 }, 10)
  const { w, p } = session()
  step(w, { me: inputForStep(peer, 20) }, 0.05)
  assert.equal(inputForStep(peer, 21).jump, undefined)
  const start = p.leap
  assert.ok(Number.isFinite(start))
  assert.equal(publicMage(p).leap, start)
  step(w, { me: { jump: true } }, 0.3)
  assert.ok(liftAt(w.time, p) > 1)
  assert.equal(p.leap, start)
  const saved = loadWorld(saveWorld(w))
  assert.ok(liftAt(saved.time, saved.players.me) > 1)
  step(w, {}, 0.55)
  step(w, { me: { jump: true } })
  assert.equal(liftAt(w.time, p), 0)
  step(w, {}, 1)
  step(w, { me: { jump: true } })
  assert.ok(p.leap > start)
})
test('Matched low arrows pass underneath only on a well-timed jump', () => {
  for (const when of [0, 0.28, 0.7]) {
    const { w, p } = session()
    step(w, { me: { jump: true } })
    if (when) step(w, {}, when)
    const hp = p.hp
    w.bolts.push({
      id: 'arrow',
      owner: 'foe',
      hostile: true,
      x: p.x - 0.75,
      z: p.z,
      vx: 12,
      vz: 0,
      power: 32,
      kind: 'arrow',
      life: 0.6,
      span: 1.2,
    })
    step(w, {}, 0.1)
    assert.equal(p.hp === hp, when === 0.28)
  }
})
test('First swept contact wins even when both segment ends miss. The spell body and arc are shared.', () => {
  const a = { x: 1, z: 0.58, hp: 3 },
    b = { x: 1.45, z: 0, hp: 4 }
  const shot = { x: 0, z: 0, kind: 'arrow', life: 1, span: 1 }
  assert.equal(sweepContact([b, a], shot, 2, 0, 0.62, 0, 0.04).actor, a)
  assert.ok(boltHeight(shot, 0.5) > boltHeight(shot, 0))
  assert.equal(sweepContact([a], shot, 2, 0, 0.5, 0, 0.04), null)
})
test('Frozen, fallen and wind-carried mages cannot force a jump or change its height', () => {
  for (const props of [{ hp: 0 }, { frozen: 1 }, { gust: 1 }]) {
    const { w, p } = session()
    Object.assign(p, props)
    step(w, { me: { jump: true, leap: w.time } })
    assert.equal(p.leap ?? null, null)
  }
})
