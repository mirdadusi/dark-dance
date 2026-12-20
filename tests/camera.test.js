import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraRig, relative, terrainAim, companionFade } from '../src/camera.js'
const near = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b)
const flat = () => 0

test('movement is relative to camera north, east, south and west', () => {
  for (const [i, [x, z]] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ].entries()) {
    const yaw = (i * Math.PI) / 2
    const front = relative(0, -1, yaw),
      right = relative(1, 0, yaw)
    near(front.x, x)
    near(front.z, z)
    near(right.x, -z)
    near(right.z, x)
    near(front.x * right.x + front.z * right.z, 0)
    near(Math.hypot(...Object.values(relative(0.6, 0.8, yaw + 0.7))), 1)
  }
})

test('orbit has no yaw limit, keeps both camera pitches and never flips', () => {
  const rig = cameraRig()
  const pose = (low) => rig.pose(0, 0, 0, 1, 1.6, low, 0, 0, flat, false)
  const base = pose(0)
  for (let i = 0; i < 17; i++) rig.orbit(Math.PI / 2, 1, true)
  near(rig.yaw, Math.PI / 2)
  const east = pose(1)
  assert.ok(east.eyeX < east.fx && east.eyeY > east.fy)
  near(east.eyeZ, east.fz)
  near(pose(0).eyeY, base.eyeY)
  rig.orbit(0, -100, true)
  assert.ok(pose(1).eyeY >= 0.52)
  rig.reset()
  assert.deepEqual(pose(0), base)
})

test('landscape camera clears a ridge between mage and lens', () => {
  const rig = cameraRig()
  const ridge = (_, z) => (z > 2 && z < 4 ? 3 : 0)
  const p = rig.pose(0, 0, 0, 1, 1, 1, 0, 0, ridge, false)
  assert.ok(p.eyeY > 3 && p.fy + ((p.eyeY - p.fy) * 3) / p.eyeZ > 3)
})
test('ground aim takes the first hillside crossing and sky casts stay finite', () => {
  const origin = { x: 0, y: 3, z: 0 }
  const hit = terrainAim({ origin, direction: { x: 1, y: -0.1, z: 0 } }, (x) => (x > 5 && x < 8 ? 4 : 0))
  near(hit.x, 5, 0.005)
  near(hit.z, 0)
  const sky = terrainAim({ origin, direction: { x: 0, y: 0.6, z: -0.8 } }, flat)
  assert.deepEqual(sky, { x: 0, z: -40 })
})

test('only companions between the mage and lens fade, even after turning', () => {
  for (const yaw of [0, Math.PI / 2, 2.1, Math.PI, -Math.PI / 2]) {
    const eye = relative(0, 7, yaw)
    const tier = (x, z) => companionFade(0, 0, eye, relative(x, z, yaw))
    assert.equal(tier(0, 4), 5)
    assert.equal(tier(0, -3), 0)
    assert.equal(tier(0, 0), 0)
    assert.equal(tier(1.7, 3), 0)
    assert.ok(tier(0, 1) > 0 && tier(0, 1) < 5)
  }
})
