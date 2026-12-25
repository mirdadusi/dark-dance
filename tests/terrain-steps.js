import assert from 'node:assert/strict'
import { terrainCache } from '../src/render/terrain-cache.js'
import { finishNow } from '../src/render/slices.js'

export const terrainSteps = {
  'four pending terrain requests under the starting mage'(c) {
    c.jobs = []
    c.tiles = []
    c.patch = terrainCache(
      function* (i, j, data) {
        const tile = { i, j, data }
        c.tiles.push(tile)
        return tile
      },
      () => {},
      [],
      (job, current) => new Promise(resolve => c.jobs.push({ job, current, resolve })),
    )
    c.patch.prefetch(0, 0)
    assert.equal(c.jobs.length, 4)
    c.startup = c.patch.prepare(0, 0)
  },
  async 'the worker replies between two startup slices'(c) {
    c.startup.next()
    c.local = c.tiles.length
    for (const { resolve, job } of c.jobs) resolve(job)
    await Promise.resolve()
    finishNow(c.startup)
  },
  'all four visible tiles use their worker data without a second build'(c) {
    assert.equal(c.local, 0)
    assert.equal(c.tiles.length, 4)
    for (const { i, j, data, visible } of c.tiles) {
      assert.ok(visible)
      assert.deepEqual(data, { kind: 'tile', i, j })
    }
  },
  'the first live frame arrives before any terrain reply'(c) {
    c.first = c.jobs.slice()
    c.startup.next()
    c.patch(0, 0)
  },
  'the floor is complete immediately and the four late replies lose ownership'(c) {
    for (const { job, current } of c.first) {
      assert.equal(current(), false)
      const floor = c.tiles.filter(t => t.i === job.i && t.j === job.j)
      assert.equal(floor.length, 1)
      assert.ok(floor[0].visible && !floor[0].data)
    }
    assert.ok(c.startup.next().done)
  },
}
