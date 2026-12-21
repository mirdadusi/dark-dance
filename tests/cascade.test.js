import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { CAVES, elders, FALLS } from '../src/world/caverns.js'
import { basins } from '../src/render/world/fallbanks.js'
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
