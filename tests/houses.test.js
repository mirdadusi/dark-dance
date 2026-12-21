import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { BUILDINGS } from '../src/world/houses.js'
import { walkable } from '../src/world/land.js'
import { speakers, storyProps } from '../src/world/stories.js'
import { VILLAGES } from '../src/world/places.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { furnish } from '../src/render/world/interiors.js'

// Flood a half-metre walking grid, checking the midpoint of each step too.
// Outdoor tests stay within town bounds so a blocked street can't be bypassed
// with a long detour through the wilderness.
function reachable(x, z, targets, limit) {
  const paths = [[x, z]]
  const seen = new Set()
  let missing = targets
  for (const [a, b] of paths) {
    missing = missing.filter((t) => Math.hypot(a - t.x, b - t.z) > t.range)
    if (!missing.length) break
    for (const [dx, dz] of [
      [-0.5, 0],
      [0.5, 0],
      [0, -0.5],
      [0, 0.5],
    ]) {
      const u = a + dx,
        v = b + dz
      const key = u * 4096 + v
      if (seen.has(key) || Math.abs(u - x) > limit || Math.abs(v - z) > limit) continue
      if (!walkable(a + dx / 2, b + dz / 2) || !walkable(u, v)) continue
      seen.add(key)
      paths.push([u, v])
    }
  }
  assert.deepEqual(
    missing.map((t) => t.name),
    [],
  )
}

test('every city entrance opens onto a walkable street connected to the market', () => {
  for (const [i, town] of VILLAGES.entries()) {
    const doors = BUILDINGS.filter((b) => b.town === i)
    reachable(
      town.x,
      town.z,
      doors.map((b) => ({ ...b, range: 0.5 })),
      36,
    )
    for (const { x, z, exitYaw, name } of doors) {
      const along = (d) => walkable(x + Math.sin(exitYaw) * d, z + Math.cos(exitYaw) * d)
      assert.equal(along(-1.45), false, name)
      for (let d = 0; d < 0.65; d += 0.1) assert.ok(along(d), name)
    }
  }
})

test('the aisle to each speaker and every quest prop can be walked from the door', () => {
  for (const [i, b] of BUILDINGS.entries()) {
    const props = storyProps.filter((o) => o.building === i)
    reachable(
      b.cx,
      b.entryZ,
      [{ ...speakers[i], range: 0.7 }, ...props.map((o) => ({ ...o, range: 1.9 }))],
      38,
    )
    for (const [x, z] of [...b.rects, ...b.circles]) assert.equal(walkable(b.cx + x, z), false, b.name)
  }
})

test('all interior batches render finite geometry and restore per-player lighting when a visitor changes', () => {
  const kit = masonryKit(
    () => null,
    () => new T.Sprite(),
  )
  const camera = new T.PerspectiveCamera()
  for (const [i, b] of BUILDINGS.entries()) {
    const data = furnish(kit.region, b, i, () => new T.Group())
    const { group, lamps, update } = data
    assert.equal(group.position.x, b.cx)
    group.traverse((mesh) => {
      if (!mesh.geometry) return
      mesh.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius), b.name)
    })
    for (const v of [0, 2, 8, -1, 0]) {
      const stories = []
      stories[i] = v
      update(20, { stories }, camera, { time: 20 })
      if (i < 2) {
        const bits = v === -1 ? 7 : Math.max(0, v - 1)
        const state = lamps.slice(-3).map((l) => !l.off)
        assert.deepEqual(
          state,
          [1, 2, 4].map((bit) => Boolean(bits & bit)),
        )
      }
    }
  }
})
