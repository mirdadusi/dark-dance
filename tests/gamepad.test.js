import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stick, padReader } from '../src/client/gamepad.js'

function device(index = 1) {
  return {
    index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  }
}

test('stick dead zones suppress drift, retain analog movement and bound diagonal speed', () => {
  assert.deepEqual(stick(0.1, -0.1), [0, 0])
  assert.deepEqual(stick(NaN, -0.5), [0, 0])
  assert.ok(Math.abs(stick(0, -0.59)[1] + 0.5) < 1e-8)
  const [x, z] = stick(-1, 1)
  assert.ok(Math.abs(Math.hypot(x, z) - 1) < 1e-8)
  assert.equal(x, -z)
})

test('pads in sparse slots must be connected and use the standard mapping', () => {
  const pad = device()
  const reader = padReader()
  const frame = () => reader.sample([null, pad], 0.016)
  pad.mapping = ''
  assert.equal(frame(), null)
  pad.mapping = 'standard'
  pad.connected = false
  assert.equal(frame(), null)
  pad.connected = true
  assert.equal(frame().active, false)
  pad.axes = [1, 0, -0.2, 0]
  assert.equal(frame().turn, 0)
  assert.equal(frame().x, 1)
  pad.axes[3] = 1
  assert.ok(frame().tilt > 0.95)
})

test('buttons emit one press per hold and stay disarmed across menu, focus and connection changes', () => {
  const pad = device()
  const reader = padReader()
  const frame = () => reader.sample([pad], 0.016)
  pad.buttons[7].value = 0.9
  assert.equal(frame(), null)
  pad.buttons[7].value = 0
  assert.equal(frame().active, false)
  pad.buttons[7].value = 0.9
  const start = frame()
  const held = frame()
  assert.ok(start.hit(7))
  assert.ok(held.down(7))
  assert.equal(held.hit(7), false)
  reader.reset()
  assert.equal(frame(), null)
  pad.buttons[7].value = 0
  assert.equal(frame().down(7), false)
  pad.buttons[1].pressed = true
  assert.ok(frame().hit(1))
  assert.equal(reader.sample([], 0.016), null)
  assert.equal(reader.connected, false)
  assert.equal(frame(), null)
  pad.buttons[1].pressed = false
  assert.equal(frame().active, false)
})

test('D-pad and stick repeat navigation after a delay, with immediate direction changes', () => {
  const pad = device()
  const reader = padReader()
  const step = () => reader.sample([pad], 0.1).step
  assert.equal(step(), 0)
  pad.buttons[12].pressed = true
  assert.deepEqual([step(), step(), step(), step(), step()], [-1, 0, 0, 0, -1])
  pad.buttons[12].pressed = false
  pad.axes[0] = 0.9
  assert.deepEqual([step(), step()], [2, 0])
  pad.axes[0] = -1
  assert.equal(step(), -2)
  pad.axes[0] = 0
  pad.axes[1] = 1
  assert.equal(step(), 1)
})
