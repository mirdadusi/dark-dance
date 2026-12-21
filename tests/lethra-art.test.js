import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { masonryKit } from '../src/render/world/masonry.js'
import { cities } from '../src/expeditions/lethra/lethra-cities.js'
import { reach, shoreGeometry } from '../src/expeditions/lethra/lethra-lake.js'
import {
  lethraLots,
  lethraWidth,
  bridgeCenters,
  stairGap,
} from '../src/expeditions/lethra/lethra-obstacles.js'
import { hall, alarmBounds, petalAngle } from '../src/expeditions/lethra/lethra-halls.js'
import { createLethra, lethraFight, lethraHazard } from '../src/expeditions/lethra/lethra.js'
import { skiff, dials, lethraCenters, LETHRA, PARALLAX } from '../src/expeditions/lethra/lethra-plan.js'
import { walkable, height } from '../src/world/land.js'
import { climate } from '../src/world/climate.js'
import { ridge, stairY } from '../src/expeditions/lethra/lethra-terrain.js'

test('Lethra supports the skiff, dials, sentries and every metre of the meridian road', () => {
  const points = [...dials, skiff]
  for (const [zone, cx] of lethraCenters.entries())
    for (const z of zone ? [0] : [476, 120, -110, -474])
      for (const sign of [-1, 1]) points.push({ x: cx + sign * 4, z })
  for (const { x, z } of points) {
    assert.ok(walkable(x, z), 'Blocked position at ' + x + ',' + z)
    assert.ok(Number.isFinite(height(x, z)))
  }
  for (let z = -700; z <= 700; z += 0.5) {
    assert.ok(walkable(LETHRA, z), 'Road blocked at ' + z)
    assert.equal(height(LETHRA, z), ridge(0, z))
    assert.ok(Math.abs(ridge(0, z) - ridge(0, z + 0.5)) < 0.32)
  }
  for (const v of bridgeCenters)
    for (let z = v - 41; z <= v + 41; z++) assert.equal(height(LETHRA, z), height(LETHRA, v))
})

test('The split stair is continuous on both sides and impassable down the middle', () => {
  for (let z = -14; z <= 14; z += 0.25) {
    assert.equal(walkable(PARALLAX, z), stairGap(z) === 0)
    for (const x of [PARALLAX - 4, PARALLAX + 4]) {
      assert.ok(walkable(x, z))
      assert.equal(height(x, z), stairY(z))
    }
  }
})

test('City foundations rest on level land and block movement', () => {
  for (const [x, v, w, d] of lethraLots) {
    assert.ok(!walkable(x + LETHRA, v))
    for (let z = v - d / 2; z <= v + d / 2; z += 0.5) {
      const edge = Math.abs(x) + w / 2
      assert.ok(edge < lethraWidth(0, z), 'Unsupported lot at ' + x + ',' + v)
      assert.ok(Math.abs(ridge(edge, z) - ridge(x, v)) < 0.1, 'Uneven lot at ' + x + ',' + v)
    }
  }
})

test('Only Lethra’s exterior experiences the 180-second eclipse', () => {
  for (const t of [0, 180, 360]) {
    const light = (elapsed, x = LETHRA) => climate({ time: t + elapsed }, { x, z: 0 }).eclipse
    assert.equal(light(139), 0)
    assert.equal(light(160), 1)
    assert.equal(light(180), 0)
    assert.ok(light(142) < light(144))
    assert.ok(!light(160, PARALLAX))
  }
})

function checkGeometry(g) {
  const size = g.attributes.position.count
  assert.ok(size > 0)
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count, size)
    assert.ok(attr.array.every(Number.isFinite))
  }
  if (g.index) assert.ok(g.index.array.every((i) => i < size))
}

test('Lake approach geometry faces up and matches the collision surface', () => {
  const { position, normal } = shoreGeometry(476, 540).attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      v = position.getZ(i)
    if (Math.abs(x) > lethraWidth(0, v) - 0.1) continue
    assert.ok(normal.getY(i) > 0.75)
    assert.ok(Math.abs(position.getY(i) - height(LETHRA + x, v)) < 0.001)
  }
})

test('Both halls mask the correct hazard side and open the Crown during a strike', () => {
  const kit = masonryKit(
    () => null,
    () => new T.Group(),
  )
  const w = { lethra: createLethra(), time: 160 }
  for (const [zone, cx] of lethraCenters.entries()) {
    const root = new T.Group()
    const piece = (draw, x = 0, z = 0) => {
      const b = kit.region(cx + x, z, !!zone)
      draw(b)
      const { group } = b.finish()
      group.position.set(x, 0, z)
      root.add(group)
      return group
    }
    if (!zone) {
      const lake = reach(root, piece, () => null)
      lake.update(w.time)
      cities(piece)
    } else {
      const show = hall(zone, root, piece)
      const strip = root.children.find((m) => m.renderOrder === 2)
      const f = lethraFight(w, zone)
      show(w)
      assert.equal(strip.visible, false)
      Object.assign(f, { phase: 'warning', remaining: 1 })
      show(w)
      assert.equal(strip.visible, true)
      for (let x = -23.75; x < 24; x += 0.5)
        assert.equal(
          alarmBounds(zone).some(([u, b]) => Math.abs(x - u) < b / 2),
          lethraHazard({ x: cx + x, z: -42 }, zone),
        )
      if (zone === 2) {
        Object.assign(f, { phase: 'strike', remaining: 2 })
        show(w)
        assert.equal(strip.visible, false)
        const angle = petalAngle('strike', 2)
        assert.ok(angle > petalAngle('shutterWest', 1))
        assert.equal(root.children.filter((o) => o.rotation.x === angle).length, 6)
      }
      const hanging = root.children.filter((o) => o.isGroup && o.position.y > 5)
      assert.equal(hanging.length, zone === 2 ? 7 : 3)
      const camera = new T.PerspectiveCamera()
      for (const pitch of [-0.87, -0.08]) {
        camera.rotation.x = pitch
        camera.updateMatrixWorld()
        show(w, null, 0, 0, camera)
        for (const group of hanging) {
          assert.equal(group.visible, pitch === -0.08)
          group.traverse((o) => {
            if (o.geometry) assert.ok(o.geometry.attributes.plot.array.every((v) => v === 0))
          })
        }
      }
    }
    root.updateMatrixWorld()
    root.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      if (o.geometry) checkGeometry(o.geometry)
    })
  }
})
