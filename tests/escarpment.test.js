import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mountainBelt } from '../src/render/world/escarpment.js'
import { LIMIT } from '../src/world/geography.js'

for (const coarse of [true, false]) {
  test(`outer mountain ring closes around the playable corners (${coarse ? 'touch' : 'desktop'})`, () => {
    const mesh = mountainBelt(coarse)
    const { position, normal } = mesh.attributes
    assert.ok(mesh.index.array instanceof Uint16Array)
    assert.ok(position.count < (coarse ? 12000 : 65536))
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(normal.array.every(Number.isFinite))
    let maxHeight = -Infinity
    for (let i = 0; i < position.count; i++) {
      const r = Math.hypot(position.getX(i), position.getZ(i))
      assert.ok(r > Math.SQRT2 * LIMIT)
      assert.ok(normal.getY(i) > 0)
      maxHeight = Math.max(maxHeight, position.getY(i))
    }
    assert.ok(maxHeight > 100)
    // Each row wraps back onto its first column. In particular the seam
    // must use the same positions and vertex normals on both sides.
    const stride = mesh.index.getX(2)
    for (let j = 0; j < position.count - stride; j += stride) {
      const last = 6 * (j + stride - 1)
      assert.equal(mesh.index.getX(last + 1), j)
      assert.equal(mesh.index.getX(last + 5), j + stride)
    }
    mesh.dispose()
  })
}
