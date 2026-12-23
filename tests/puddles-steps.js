import assert from 'node:assert/strict'
import * as T from 'three'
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
  const distance = (i) => (position[3 * i] - x) ** 2 + (position[3 * i + 2] - z) ** 2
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
