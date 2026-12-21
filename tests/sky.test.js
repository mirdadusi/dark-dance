import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraRig, relative, terrainAim } from '../src/render/camera.js'
import { SELKA, flooded, waterLevel } from '../src/expeditions/selka/selka-plan.js'
import { selkaHeight } from '../src/expeditions/selka/selka-terrain.js'
import { lensClearance } from '../src/render/lens-clearance.js'

const flat = () => 0
const pose = (rig, mode, ground = flat, q = 1, aspect = 1.6) =>
  rig.pose(0, 0, 0, q, aspect, mode, 0, 0, ground, false, 1 / 60)
const elevation = ({ eyeX, eyeY, eyeZ, fx, fy, fz }) =>
  Math.atan2(fy - eyeY, Math.hypot(fx - eyeX, fz - eyeZ))
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' expected ' + b)

test('the free lens reaches the zenith without touching the ground or inverting the horizon', () => {
  for (const q of [0.52, 1, 1.4]) {
    const rig = cameraRig()
    for (let i = 1; i <= 180; i++) {
      rig.orbit(0.13, -0.01, true)
      const p = pose(rig, 1, flat, q)
      assert.ok(p.eyeY >= 0.52)
      near(elevation(p), Math.min(1.5, i * 0.01))
      near(Math.sin(rig.yaw - Math.atan2(p.fx - p.eyeX, p.eyeZ - p.fz)), 0)
    }
    rig.orbit(0, 0.14, true)
    near(elevation(pose(rig, 1, flat, q)), 1.36)
  }
})

test('eye clearance and sky direction remain independent on an uphill slope beside a wall', () => {
  const rig = cameraRig(lensClearance([(add) => add({ x: 0, z: 5, r: 1 })]))
  const slope = (_, z) => z * 0.58
  rig.orbit(0, -1.23, true)
  for (let i = 0; i < 80; i++) {
    const p = pose(rig, 1, slope, 1.2, 0.53)
    assert.ok(p.eyeY >= slope(p.eyeX, p.eyeZ) + 0.52 - 1e-6)
    near(elevation(p), 1.23)
  }
  assert.ok(pose(rig, 1, slope, 1.2, 0.53).eyeZ < 4.4)
})

test('a long drag in overhead view reaches the sky and leaves landscape and reset views independent', () => {
  const rig = cameraRig()
  const original = pose(rig, 0)
  rig.orbit(0, -2.36, false)
  assert.ok(elevation(pose(rig, 0)) > 1.45)
  near(elevation(pose(rig, 1)), 0)
  let last = Infinity
  for (let i = 0; i <= 30; i++) {
    const angle = elevation(pose(rig, i / 30))
    assert.ok(angle <= last && angle >= 0)
    last = angle
  }
  rig.reset()
  assert.deepEqual(pose(rig, 0), original)
})

test('an upward ray across the zenith still casts forward from the mage', () => {
  for (const yaw of [0, Math.PI / 2, 2.4, -1.8]) {
    const back = relative(1, 8, yaw)
    const direction = { ...relative(0, 0.2, yaw), y: Math.sqrt(0.96) }
    const projected = terrainAim({ origin: { ...back, y: 1.6 }, direction }, flat, { x: 0, z: 0, yaw })
    assert.equal(projected.sky, true)
    const expected = relative(0, -50, yaw)
    near(projected.x, expected.x)
    near(projected.z, expected.z)
  }
})

test('the shortest boom stays clear of the Selka flood even when the bank is lower than the water', () => {
  const rig = cameraRig()
  rig.orbit(0, -1.3, true)
  const x = SELKA + 16,
    z = 3
  const y = selkaHeight(x, z)
  assert.ok(flooded({ x, z }, 94))
  for (let second = 73; second <= 120; second++) {
    const crest = waterLevel(second)
    const p = rig.pose(x, y, z, 0.52, 1.8, 1, 0, 0, selkaHeight, false, 1, false, crest)
    assert.ok(p.eyeY >= crest + 0.25)
    near(elevation(p), 1.3)
  }
})
