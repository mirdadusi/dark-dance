// node tests/water-profile.mjs /path/to/0.34.4
// Replay the 38 m foreground catchment of a direct arrival. Time only
// the water build and its first culling sphere, outside the digest pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { FALLS } from '../src/world/caverns.js'
import { terrainData, terrainIndices } from '../src/render/terrain-data.js'
import { finishNow } from '../src/render/slices.js'

function terrain({ x, z }) {
  const tiles = []
  for (let i = Math.floor((x - 38) / 24); i <= Math.floor((x + 38) / 24); i++) {
    for (let j = Math.floor((z - 38) / 24); j <= Math.floor((z + 38) / 24); j++) {
      const dx = Math.max(0, Math.abs(x - (24 * i + 12)) - 12)
      const dz = Math.max(0, Math.abs(z - (24 * j + 12)) - 12)
      if (Math.hypot(dx, dz) >= 38) continue
      const { position } = finishNow(terrainData(i, j, false))
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(position, 3))
      geometry.setIndex(new T.BufferAttribute(terrainIndices(), 1))
      tiles.push(new T.Mesh(geometry))
    }
  }
  return tiles
}

function digest(tiles) {
  const hash = createHash('sha256')
  let wetTiles = 0, vertices = 0, triangles = 0, bytes = 0
  for (const [i, floor] of tiles.entries()) {
    const [water] = floor.children
    if (!water) continue
    const { attributes, index, boundingSphere } = water.geometry
    wetTiles++
    vertices += attributes.position.count
    triangles += index.count / 3
    bytes += index.array.byteLength
    hash.update(JSON.stringify([i, water.renderOrder, water.receiveShadow, boundingSphere, index.count]))
    // Vertex numbering is private. Compare what each submitted triangle
    // actually reads, including current strength and shared shore samples.
    for (const key of ['position', 'uv', 'normal', 'channel']) {
      const { array, itemSize } = attributes[key]
      const drawn = new Float32Array(index.count * itemSize)
      let n = 0
      for (const vertex of index.array) {
        for (let j = 0; j < itemSize; j++) drawn[n++] = array[vertex * itemSize + j]
      }
      bytes += array.byteLength
      hash.update(drawn)
    }
  }
  assert.ok(wetTiles && vertices && triangles)
  return { wetTiles, vertices, triangles, bytes, sha256: hash.digest('hex') }
}

async function water(root) {
  const { surfaceCurrent } = await import(pathToFileURL(resolve(root, 'src/render/world/cascade.js')))
  return surfaceCurrent(null, { value: 0 }, { value: null })
}

const reference = process.argv[2] && await water(process.argv[2])
const candidate = await water('.')
for (const site of [...FALLS, { name: 'Sanctuary', x: 0, z: 0 }, { name: 'Pond', x: 54.5, z: -56 }]) {
  const tiles = terrain(site)
  const samples = { reference: [], candidate: [] }
  const results = {}
  for (let i = -5; i < 31; i++) {
    const jobs = [['reference', reference], ['candidate', candidate]]
    for (const [label, flow] of i % 2 ? jobs.reverse() : jobs) {
      if (!flow) continue
      const start = performance.now()
      for (const floor of tiles) {
        flow.mesh(floor)
        const g = floor.children[0]?.geometry
        if (g && !g.boundingSphere) g.computeBoundingSphere()
      }
      const elapsed = performance.now() - start
      if (i >= 0) samples[label].push(elapsed)
      if (i === 0) results[label] = digest(tiles)
      for (const tile of tiles) {
        tile.children[0]?.geometry.dispose()
        tile.clear()
      }
    }
  }
  for (const label of Object.keys(results)) {
    const times = samples[label].sort((a, b) => a - b)
    results[label].medianMs = +times[15].toFixed(3)
    results[label].p95Ms = +times[29].toFixed(3)
  }
  console.log(JSON.stringify({ site: site.name, tiles: tiles.length, ...results }))
  if (reference) {
    assert.equal(results.candidate.sha256, results.reference.sha256, site.name)
    assert.ok(results.candidate.bytes <= results.reference.bytes)
  }
  for (const floor of tiles) {
    floor.geometry.dispose()
    floor.material.dispose()
  }
}
