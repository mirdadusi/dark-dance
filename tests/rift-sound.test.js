import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRiftSound } from '../src/audio/rift-sound.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'

function listener(i = 0) {
  const tones = []
  function param() {
    return {
      value: 0,
      setTargetAtTime(value) {
        this.value = value
      },
    }
  }
  function node() {
    return {
      gain: param(),
      pan: param(),
      connect(to) {
        this.next = to
        return to
      },
      disconnect() {
        this.next = null
      },
    }
  }
  const ctx = { createGain: node, createStereoPanner: node, currentTime: 0 }
  const note = (n) => 440 * 2 ** ((n - 69) / 12)
  const audio = createRiftSound(
    ctx,
    node(),
    node(),
    note,
    (wave, hz, to, duration, amp, attack, pan, at, bus) => {
      assert.ok(hz > 0 && to > 0 && amp > 0 && amp < 0.5)
      assert.ok(duration > attack && attack > 0 && duration < 3 && at >= ctx.currentTime)
      tones.push({ wave, hz, to, duration, bus })
    },
  )
  const p = { x: rifts[i].x, z: rifts[i].z, hp: 100 }
  const world = { rifts: rifts.map(() => null), time: 12 }
  return { audio, ctx, p, world, tones }
}

test('gate swells follow the camera, recede with distance and fall quiet outside the encounter', () => {
  const { audio, ctx, p, world, tones } = listener()
  audio.update(world, { ...p, x: p.x + 30 })
  assert.equal(tones.length, 0)
  p.x -= 5
  audio.update(world, p, 0)
  const gate = tones[0].bus
  const strength = gate.gain.value
  assert.ok(strength > 0 && gate.next.pan.value > 0)
  p.x -= 4
  audio.update(world, p, Math.PI)
  assert.ok(gate.gain.value < strength && gate.next.pan.value < 0)
  ctx.currentTime = 6
  world.rifts[0] = { phase: 'cooldown', hazards: [] }
  audio.update(world, p)
  assert.equal(tones.length, 3)
  assert.equal(gate.gain.value, 0)
  audio.stop()
  assert.equal(gate.next.next.next, null)
})

test('overlapping circles play one rising warning with the remaining time, quieting after a dodge', () => {
  const { audio, ctx, p, world, tones } = listener(2)
  const mark = { x: p.x, z: p.z, start: 11, end: 12.6, radius: 2 }
  world.rifts[2] = { phase: 'wave', wave: 3, hazards: [mark, { ...mark, x: p.x - 4 }] }
  audio.update(world, p)
  const risk = tones.find((t) => t.wave === 'triangle')
  assert.ok(risk.to > risk.hz && Math.abs(risk.duration - 0.6) < 1e-6)
  assert.equal(risk.bus.gain.value, 1)
  p.x += 6
  audio.update(world, p)
  assert.ok(risk.bus.gain.value < 0.25 && risk.bus.next.pan.value < 0)
  ctx.currentTime += 0.61
  world.time += 0.61
  audio.update(world, p)
  assert.equal(risk.bus.gain.value, 0)
  assert.equal(tones.length, 5)
})

test('all three rifts and their spell weaves use finite cues, suppressing duplicates across nearby mages', () => {
  const bursts = []
  for (const [rift] of rifts.entries()) {
    const { audio, tones } = listener(rift)
    for (const stage of ['start', 'wave', 'strike', 'won', 'reset']) {
      const e = { type: 'rift', rift, wave: 3, stage }
      const before = tones.length
      audio.event(e)
      const once = tones.length
      assert.ok(once > before)
      audio.event(e)
      assert.equal(tones.length, once)
    }
    const before = tones.length
    audio.event({ type: 'riftReward', rift, first: true })
    assert.equal(tones.length, before + 6)
    for (const stage of ['equip', 'ready', 'release']) audio.event({ type: 'weave', rift, stage })
    bursts.push(tones.at(-1).wave)
  }
  assert.deepEqual(bursts, ['air', 'triangle', 'sine'])
})
