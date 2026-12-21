import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { BUILDINGS } from '../src/world/houses.js'
import { CASTLES, entrance } from '../src/world/places.js'
import { palaceFloors, cathedralFloors, insideFloor } from '../src/world/palace-plan.js'
import { walkable, clearShot, height } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { createArchitecture } from '../src/render/world/architecture.js'

for (const [i, hall] of [...CASTLES, BUILDINGS[0]].entries()) {
  test(hall.name + ' connects both wings, Hall of Oaths, dungeon and escape route', () => {
    const start = entrance(i === 2 ? 4 : i)
    const point = (dx, z) => ({ x: hall.cx + dx, z })
    const floors = i === 2 ? cathedralFloors : palaceFloors
    let area = 0
    for (let x = -35.5; x < 36; x++) for (let z = -84.5; z < 20; z++) if (insideFloor(floors, x, z)) area++
    assert.ok(area > 4500)
    for (const sign of [-1, 1]) {
      const first = i === 2 ? point(27 * sign, -4) : point(25 * sign, 0)
      const second = point(26 * sign, -30)
      const cell = point(27 * sign, -70)
      const route = [start, first, second, point(0, -30), point(0, -70), cell, start]
      for (let j = 1; j < route.length; j++) {
        const a = route[j - 1],
          b = route[j]
        assert.ok(walkable(b.x, b.z))
        assert.ok(pathTo(a, b, 0.6)?.length)
      }
      assert.equal(clearShot(first, second), true)
      assert.equal(clearShot(point(21 * sign, -6), point(21 * sign, -30)), false)
      assert.equal(walkable(hall.cx + sign * 6, -48), false)
      assert.equal(walkable(hall.cx + sign * 4.65, -48), false)
      assert.equal(walkable(hall.cx + sign * 26, -39.3), false)
      assert.equal(walkable(hall.cx + sign * 27, -61.5), false)
      assert.equal(walkable(hall.cx + sign * (i === 2 ? 34.56 : 33.56), first.z), false)
    }
    for (let z = -40; z >= -56; z -= 0.25) {
      assert.equal(height(hall.cx, z), 0.1 + (z + 40) / 2)
      assert.ok(walkable(hall.cx, z))
    }
    assert.equal(height(hall.cx, -70), -7.9)
    assert.equal(clearShot(point(-8, -70), point(8, -70)), true)
    assert.equal(walkable(hall.cx, -85), false)
  })
}

test('spires, courts and underground chambers have finite batched geometry and retain it across visits', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const step = createArchitecture(
    scene,
    () => null,
    () => new T.Sprite(),
    () => new T.Group(),
    camera,
  )
  const show = (x, z) => step(x, z, 10, { time: 20, enemies: [], crowns: [] }, { x, z })
  for (const hall of [...CASTLES, BUILDINGS[0]]) {
    show(hall.x, hall.z)
    const exterior = new T.Box3()
    scene.traverseVisible((mesh) => {
      if (mesh.isMesh) exterior.union(new T.Box3().setFromObject(mesh))
    })
    assert.ok(exterior.max.y > 30)
    show(hall.cx, -70)
    const meshes = []
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh || !mesh.geometry.attributes.plot) return
      const { position, normal, plot, color } = mesh.geometry.attributes
      assert.equal(position.count, plot.count)
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(normal.normalized && color.normalized)
      assert.ok(mesh.geometry.index.array.every((v) => v < position.count))
      meshes.push(mesh)
    })
    assert.ok(meshes.length > 4 && meshes.length < 20)
    const total = scene.children.length
    show(hall.x, hall.z)
    show(hall.cx, -70)
    assert.equal(scene.children.length, total)
  }
})
