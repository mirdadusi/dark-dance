import test from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
test('The portrait looks toward the lens from either side and releases attention in profile', (t) => {
  const actor = createActor('mage')
  t.after(() => actor.dispose())
  const bone = (name) => actor.root.getObjectByName('mageHead').skeleton.getBoneByName(name)
  const sample = (yaw, faceCamera = true) => {
    actor.root.rotation.y = yaw
    for (let i = 0; i < 36; i++)
      actor.animate(i / 60, 1 / 60, { appearance: 'woman', darkElf: true, portrait: true, faceCamera })
    return [bone('pupils').position.x, bone('head').rotation.y]
  }
  const left = sample(-0.35),
    right = sample(0.35)
  assert.ok(left[0] - right[0] > 0.002, 'left and right eye targets differ')
  assert.ok(left[1] - right[1] > 0.12, 'neck turns with the gaze')
  const rear = sample(Math.PI)
  const side = sample(1.6)
  for (let i = 0; i < 2; i++) assert.ok(Math.abs(rear[i] - side[i]) < 0.003)
  for (const yaw of [-3, -1.7, -1.2, -0.8, 0, 0.8, 1.2, 1.7, 3])
    assert.ok(Math.abs(sample(yaw)[0]) <= 0.00311)
  // The head and eyes settle exponentially when leaving the mirror.
  const a = sample(0.3, false),
    b = sample(-0.3, false)
  assert.ok(Math.abs(a[0] - b[0]) < 0.00001)
  assert.ok(Math.abs(a[1] - b[1]) < 0.0001)
})
