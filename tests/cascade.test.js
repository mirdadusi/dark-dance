import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { CAVES, elders, FALLS } from '../src/world/caverns.js'
import { basins } from '../src/world/fallbanks.js'
import { height, walkable } from '../src/world/land.js'
import { surfaceCurrent } from '../src/render/world/cascade.js'

test('both cascades feed wadeable pools with dry landings, elders and entrance paths', () => {
  for (const [i, p] of basins.entries()) {
    const a = FALLS[i],
      b = CAVES[i]
    for (const n of [a, b, elders[i]]) {
      assert.ok(height(n.x, n.z) > 0)
      assert.ok(walkable(n.x, n.z), n.name)
    }
    for (let k = 0; k <= 32; k++) {
      const t = k / 32,
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      assert.ok(height(x, z) > -0.1 && walkable(x, z), a.name)
    }
    for (let k = 1; k <= 12; k++) {
      assert.ok(height(p.x, p.z + k) < -0.46 && walkable(p.x, p.z + k))
    }
    assert.ok(!walkable(p.x, p.z - 1))
  }
})

test('streamed water geometry only covers wet triangles and tracks the real bed depth', () => {
  const flows = surfaceCurrent(null, { value: 0 }, { value: null })
  const g = new T.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2)
  const tile = new T.Mesh(g)
  flows.mesh(tile)
  assert.equal(tile.children.length, 0)
  g.attributes.position.setY(0, -0.83)
  flows.mesh(tile)
  assert.equal(tile.children.length, 1)
  const water = tile.children[0].geometry
  assert.equal(water.index.count, 3)
  assert.ok(Math.abs(water.attributes.channel.getX(0) - 0.41) < 0.00001)
  assert.ok(water.attributes.channel.getX(1) < 0)
  for (const attr of Object.values(water.attributes)) assert.ok(attr.array.every(Number.isFinite))
  g.dispose()
  tile.material.dispose()
  water.dispose()
  tile.children[0].material.dispose()
})

test('a tiny puddle keeps the original tile bounds, upward normals and independent triangle storage', () => {
  const flows = surfaceCurrent(null, { value: 0 }, { value: null })
  function corner(index) {
    const plane = new T.PlaneGeometry(24, 24, 42, 42).rotateX(-Math.PI / 2)
    plane.attributes.position.setY(index, -0.64)
    const tile = new T.Mesh(plane)
    flows.mesh(tile)
    return tile
  }
  const first = corner(0)
  const { geometry } = first.children[0]
  assert.equal(geometry.attributes.position.count, 3)
  const second = corner(1)
  assert.equal(geometry.index.count, 3)
  assert.notEqual(geometry.index.array.buffer, second.children[0].geometry.index.array.buffer)
  for (const tile of [first, second]) {
    const [{ geometry, material }] = tile.children
    const { position, normal, uv } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      assert.deepEqual([normal.getX(i), normal.getY(i), normal.getZ(i)], [0, 1, 0])
      assert.equal(uv.getX(i), position.getX(i))
      assert.equal(uv.getY(i), position.getZ(i))
    }
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    assert.deepEqual(geometry.boundingSphere.center.toArray(), [0, Math.fround(-0.42), 0])
    assert.equal(geometry.boundingSphere.radius, Math.sqrt(288))
    assert.equal(material.depthWrite, true)
    assert.equal(tile.children[0].renderOrder, -2)
    geometry.dispose()
    tile.geometry.dispose()
    tile.material.dispose()
  }
  first.children[0].material.dispose()
})
