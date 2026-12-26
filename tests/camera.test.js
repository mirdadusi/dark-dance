import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraRig, relative, terrainAim, companionFade, residentFade } from '../src/render/camera.js'
import { lensClearance } from '../src/render/lens-clearance.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { terrainCache } from '../src/render/terrain-cache.js'
import { CASTLES, LIMIT } from '../src/world/places.js'
import { BUILDINGS } from '../src/world/houses.js'
import { palaceHeight } from '../src/world/palace-plan.js'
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

test('wall avoidance settles without zoom oscillation and resets after fast travel', () => {
  const trace = lensClearance([
    (add) => {
      add({ x: 0, z: 6, r: 0.2, halfX: 2, halfZ: 1.5 })
      add({ x: 0, z: 1, r: 0.2 })
    },
  ])
  assert.equal(trace(0, 0, 0, 3, 0), 1) // Ignore a lamp post.
  assert.equal(trace(3, 0, 0, 8, 0), 1)
  assert.ok(trace(0, 0, 0, 8, 0) < 0.55)
  const rig = cameraRig(trace)
  const pose = (x, jumped = false, low = 1) =>
    rig.pose(x, 0, 0, 1, 1.6, low, 0, 0, flat, false, 1 / 60, jumped)
  const far = pose(10)
  let prev = far
  for (let i = 0; i < 80; i++) {
    const next = pose(0)
    assert.ok(next.eyeZ <= prev.eyeZ && next.eyeZ >= 4.35)
    prev = next
  }
  near(prev.eyeX, 0)
  near(prev.eyeZ, 4.35)
  const leaving = pose(10)
  assert.ok(leaving.eyeZ > prev.eyeZ && leaving.eyeZ < far.eyeZ)
  assert.deepEqual(pose(10, true), far)
  near(pose(0, true, 0).eyeZ, 17)
})

test('expanded castles and the cathedral register their facades at the actual gate locations', () => {
  const trace = lensClearance()
  for (const { x, z, name } of [...CASTLES, BUILDINGS[0]]) {
    assert.ok(trace(x, z, 0, -8, 0) < 0.4, name)
  }
})

test('the swept lens grows from the mage and sees obstructions on either side of a cell boundary', () => {
  for (const border of [-32, 0, 16]) for (const sign of [-1, 1]) for (const swap of [true, false]) {
    // Both ends of the ray lie in the same column. Only the lens margin
    // overlaps the neighbouring column containing the building.
    const point = (a, b) => swap ? [b, a] : [a, b]
    const [x, z] = point(border + sign * 1.125, 20)
    const check = lensClearance([add => add({ x, z, r: 1 })])
    const probe = (side, rise = 0) => check(...point(border - sign * side, 14), ...point(0, 8), rise)
    const extent = Math.max(.25 / .48, 5 / (8 + .48))
    near(probe(.125), .8 + .2 * extent)
    near(probe(.4), 1)
    near(probe(.125, 6), 1) // above the 2.45 m cover
    near(check(...point(border + sign * .125, 20), ...point(-sign * 6, 0), 0), 1)
    near(check(x, z, ...point(-sign * 6, 0), 0), 0)
  }
})

test('indexed camera sweeps match clipping every building plane across corners and cell seams', () => {
  // Independent reference. Clip the interval against all four planes
  // even when one edge of the widening segment is parallel to a wall.
  function cross(box, x, z, dx, dz, rise, margin) {
    let start = 0, end = 1
    for (const [gap, speed] of [
      [x - box.x - box.r, margin - dx], [box.x - x - box.r, margin + dx],
      [z - box.z - box.r, margin - dz], [box.z - z - box.r, margin + dz],
      [-2.45, -rise],
    ]) {
      if (speed > 0) start = Math.max(start, gap / speed)
      else if (speed < 0) end = Math.min(end, gap / speed)
      else if (gap > 0) return 1
    }
    return end > start ? start : 1
  }
  const boxes = Array.from({ length: 32 }, (_, i) =>
    ({ x: Math.sin(2 * i) * 18, z: Math.cos(3 * i) * 17, r: 1 }))
  const check = lensClearance([add => boxes.forEach(add)])
  for (let i = 0; i < 1024; i++) {
    const x = Math.sin(i) * 20, z = Math.cos(5 * i) * 20
    const dx = i % 7 ? Math.cos(i * 3) * 7 : .16
    const dz = i % 5 ? Math.sin(i * 4) * 7 : -.48
    const rise = 6 * Math.sin(i * 2)
    const first = Math.min(...boxes.map(box =>
      .8 * cross(box, x, z, dx, dz, rise, .16) + .2 * cross(box, x, z, dx, dz, rise, .48)))
    near(check(x, z, dx, dz, rise), first)
  }
})

test('looking down the palace stairs keeps the landing below the mage’s boots', () => {
  const rig = cameraRig()
  const ground = (_, z) => palaceHeight(z)
  let prev
  for (let z = -38; z > -58; z -= 0.1) {
    const y = palaceHeight(z)
    const { eyeY, eyeZ } = rig.pose(0, y, z, 1, 1.6, 1, 0, 0, ground, true)
    if (prev != null) assert.ok(Math.abs(eyeY - prev) < 0.26)
    prev = eyeY
    for (let d = 0.1; d < eyeZ - z; d += 0.1) {
      const line = y + 0.18 + (eyeY - y - 0.18) * d / (eyeZ - z)
      assert.ok(line > palaceHeight(z + d))
    }
  }
})

test('tactical cutaway removes a towering facade but keeps the low stall under the same sightline', () => {
  const kit = masonryKit(() => null, () => null)
  const b = kit.region(0, 0)
  for (const height of [18, 1]) {
    b.footprint(0, 6, 3, 2)
    b.box('stone', 0xffffff, 0, height / 2, 6, 3, height, 2)
  }
  kit.focus.value.set(0, 1.08, 0)
  const check = (y, z, expected) => {
    kit.sightline({ x: 0, y, z })
    assert.deepEqual(Array.from(kit.opacities.value.slice(1, 3)), expected)
  }
  check(15, 16, [0, 1])
  check(1.3, 8, [0, 0])
  check(1.3, -8, [1, 1])
})

test('terrain streaming limits work while walking and reclaims distant tiles on teleport', () => {
  const live = new Set()
  let started = 0
  function* generate(i, j) {
    started++
    yield
    yield
    const tile = { i, j }
    live.add(tile)
    return tile
  }
  const patch = terrainCache(generate, (tile) => assert.ok(live.delete(tile)))
  function step(x, z) {
    patch(x, z)
    assert.ok(live.size <= 42)
    assert.ok([...live].some((t) => t.visible && t.i === Math.floor(x / 24) && t.j === Math.floor(z / 24)))
  }
  for (let i = 0; i < 120; i++) step(0, 0)
  const count = started
  for (let i = 0; i < 20; i++) step(0, 0)
  assert.equal(started, count)
  for (let i = 0; i < 1000; i++) {
    const before = started
    step(i * 0.23, -i * 0.13)
    assert.ok(started <= before + 1)
  }
  for (const x of [-LIMIT, LIMIT]) for (const z of [-LIMIT, LIMIT]) step(x, z)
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

test('street traffic crossing the mage fades, with taller camera angles keeping the rest visible', () => {
  const eye = { x: 0, y: 1.8, z: 7 }
  assert.equal(residentFade(0, 0, eye, { x: 0, z: 0 }), 5)
  assert.equal(residentFade(0, 0, eye, { x: 0, z: 3 }), 5)
  assert.equal(residentFade(0, 0, eye, { x: 0, z: -3 }), 0)
  assert.equal(residentFade(0, 0, { ...eye, y: 12 }, { x: 0, z: 3 }), 0)
})
