import assert from 'node:assert/strict'
import * as T from 'three'
import { FALLS } from '../src/world/caverns.js'
import { basins } from '../src/world/fallbanks.js'
import { finishNow } from '../src/render/slices.js'
import { terrainData, terrainIndices } from '../src/render/terrain-data.js'
import { surfaceCurrent } from '../src/render/world/cascade.js'

// Probe an actual streamed wet triangle, including the terrain's Float32
// rounding and the water mesh's own shoreline culling.
function sample([x, z]) {
  const { position } = finishNow(terrainData(Math.floor(x / 24), Math.floor(z / 24), false))
  const floor = new T.Mesh(new T.BufferGeometry())
  floor.geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  floor.geometry.setIndex(new T.BufferAttribute(terrainIndices(), 1))
  surfaceCurrent(null, { value: 0 }, { value: null }).mesh(floor)
  const water = floor.children[0]
  assert.ok(water)
  const { index, attributes } = water.geometry
  const distance = (i) => (attributes.position.getX(i) - x) ** 2 + (attributes.position.getZ(i) - z) ** 2
  const i = index.array.reduce((a, b) => distance(a) < distance(b) ? a : b)
  assert.ok(distance(i) < 0.25, 'expected a water vertex within half a metre')
  const depth = attributes.channel.getX(i)
  const current = attributes.channel.getZ(i)
  for (const mesh of [water, floor]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return { depth, current }
}

export const puddleSteps = {
  'a terrain patch at the Veilfall waystone'(c) {
    const { x, z } = FALLS[0]
    const { position } = finishNow(terrainData(Math.floor(x / 24), Math.floor(z / 24), false))
    c.floor = new T.Mesh(new T.BufferGeometry())
    c.floor.geometry.setAttribute('position', new T.BufferAttribute(position, 3))
    c.floor.geometry.setIndex(new T.BufferAttribute(terrainIndices(), 1))
  },
  'the renderer builds the water and its banks'(c) {
    surfaceCurrent(null, { value: 0 }, { value: null }).mesh(c.floor)
  },
  'only vertices used by wet triangles reach the water buffers and the full shoreline is intact'({ floor }) {
    const [water] = floor.children
    try {
      const { index, attributes } = water.geometry
      const { position } = floor.geometry.attributes
      const source = floor.geometry.index.array
      const used = new Set(index.array)
      assert.ok(used.size > 0 && used.size < position.count)
      for (const attr of Object.values(attributes)) assert.equal(attr.count, used.size)
      let cursor = 0
      for (let i = 0; i < source.length; i += 3) {
        const tri = source.subarray(i, i + 3)
        if (tri.every(v => position.getY(v) > -0.37)) continue
        for (const v of tri) {
          const k = index.array[cursor++]
          assert.equal(attributes.position.getX(k), position.getX(v))
          assert.equal(attributes.position.getZ(k), position.getZ(v))
          assert.equal(attributes.channel.getX(k), Math.fround(-0.42 - position.getY(v)))
        }
      }
      assert.equal(index.count, cursor)
    } finally {
      for (const mesh of [water, floor]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  },
  'a shallow puddle and a deeper pond outside the Vale river'(c) {
    c.points = [[3, -12], [54.5, -56]]
  },
  'the Vale river and the outer pools of both waterfalls'(c) {
    c.points = [[22.5, 0], ...basins.map(({ x, z }) => [x + (z < 0 ? 4 : -4), z + 2])]
  },
  'the game streams the water at those points'(c) {
    c.samples = c.points.map(sample)
  },
  'both hold water without a downstream current'({ samples }) {
    assert.ok(samples[0].depth > 0 && samples[0].depth < 0.05)
    assert.ok(samples[1].depth > 0.22)
    assert.deepEqual(samples.map((s) => s.current), [0, 0])
  },
  'the channel and both plunge pools retain full current'({ samples }) {
    assert.deepEqual(samples.map((s) => s.current), [1, 1, 1])
  },
}
