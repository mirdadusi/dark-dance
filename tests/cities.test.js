import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cityZones, walks } from '../src/render/world/city.js'
import { clearShot, height, roads, walkable } from '../src/world/land.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { VILLAGES, WAYPOINTS } from '../src/world/places.js'
import { cityRoads, districtAt, houses, wards } from '../src/world/plan.js'
import { villagers } from '../src/core/quests.js'
import { createWorld, join, saveWorld, loadWorld } from '../src/core/sim.js'

function checkStreet(path) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i]
    const n = Math.ceil(Math.hypot(X - x, Z - z) * 12)
    for (let j = 0; j <= n; j++) {
      const px = x + ((X - x) * j) / n,
        pz = z + ((Z - z) * j) / n
      assert.ok(walkable(px, pz), 'Blocked street at ' + px + ', ' + pz)
    }
  }
}

test('city streets, pedestrian circuits, gates and legacy market approaches stay open', () => {
  for (const path of cityRoads) {
    assert.ok(roads.includes(path))
    checkStreet(path)
  }
  for (const path of walks) checkStreet([...path, path[0]])
  for (const ward of wards) {
    assert.equal(districtAt(ward.x, ward.z), ward.name)
    if (!ward.gate) continue
    const [x, z, direction] = ward.gate
    const dx = direction === 'east' ? 2 : 0,
      dz = dx ? 0 : 2
    checkStreet([
      [x - dx, z - dz],
      [x + dx, z + dz],
    ])
    assert.ok(clearShot({ x: x - dx, z: z - dz }, { x: x + dx, z: z + dz }))
  }
  for (const [i, v] of VILLAGES.entries()) {
    const entry = WAYPOINTS[i + 1],
      speaker = villagers[i]
    checkStreet([
      [v.x, v.z],
      [entry.x, entry.z],
      [speaker.x, speaker.z],
    ])
  }
})

test('chart silhouettes agree with city collisions, including stand-alone monuments', () => {
  for (const { plots, circles, lights, town } of wards) {
    const v = VILLAGES[town]
    for (const [x, z] of [...plots, ...circles]) {
      assert.equal(walkable(x, z), false)
      assert.equal(height(x, z), 0.1)
      assert.ok(houses[town].some(([a, b]) => Math.hypot(v.x + a - x, v.z + b - z) < 1e-6))
      assert.ok(!clearShot({ x: x - 0.1, z }, { x: x + 0.1, z }))
    }
    for (const [x, z] of lights) assert.equal(walkable(x, z), false)
  }
})

test('old saves inside the new cathedral resume on a nearby street', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Vael')
  Object.assign(p, { x: -45, z: -3, gold: 124 })
  const restored = loadWorld(saveWorld(w)).players.me
  assert.ok(walkable(restored.x, restored.z))
  assert.ok(Math.hypot(restored.x - p.x, restored.z - p.z) < 8)
  assert.equal(restored.gold, p.gold)
})

test('masonry batches retain complete, independently removable facades', () => {
  const kit = masonryKit(
    () => null,
    () => new T.Sprite(),
  )
  const b = kit.region(0, 0)
  b.footprint(2, 0, 2, 2)
  b.box('stone', 0xffffff, 2, 1, 0, 2, 2, 2)
  b.footprint(2, 4, 2, 2)
  b.box('stone', 0xffffff, 2, 1, 4, 2, 2, 2)
  const [mesh] = b.finish().group.children
  const indices = mesh.geometry.attributes.plot.array
  kit.focus.value.set(0, 1.08, 0)
  kit.sightline({ x: 4, z: 0 })
  assert.equal(kit.opacities.value[indices[0]], 0)
  assert.equal(kit.opacities.value[indices.at(-1)], 1)
  kit.sightline({ x: -4, z: 0 })
  assert.equal(kit.opacities.value[indices[0]], 1)
  for (const zone of cityZones(kit.region)) {
    const { group } = zone.build()
    group.traverse((object) => {
      if (!object.isMesh) return
      const { normal, position, plot } = object.geometry.attributes
      assert.equal(position.count, plot.count)
      assert.ok(normal.array.every(Number.isFinite) && position.array.every(Number.isFinite))
    })
  }
})
