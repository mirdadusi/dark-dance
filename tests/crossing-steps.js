import assert from 'node:assert/strict'
import { stagedScene } from '../src/render/slices.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import * as loading from '../src/render/loading.js'
import { previewTravel } from '../src/client/travel-preview.js'

export const crossingSteps = {
  'a cavern with a partly built floor'(c) {
    c.builds = c.closed = c.published = 0
    c.cave = stagedScene(function* () {
      const id = ++c.builds
      try {
        yield
        return { id }
      } finally { c.closed++ }
    }, () => c.published++)
    c.approach = c.cave.prepare()
    c.approach.next()
  },
  async 'the approach is abandoned before the next task'(c) {
    const first = c.cave.prime()
    c.cave.cancel()
    assert.equal(c.approach.next().done, true)
    await first
  },
  async 'release the incomplete floor and build one intact cavern on return'(c) {
    assert.deepEqual([c.closed, c.published], [1, 0])
    await c.cave.prime()
    c.cave.cancel()
    assert.equal(c.cave.finish().id, 2)
    assert.deepEqual([c.builds, c.closed, c.published], [2, 2, 1])
  },
  'a player considering the first Abyss stair'(c) {
    c.hero = Object.freeze({ x: 760, z: -70, scrolls: Object.freeze([1, 1, 1]) })
    c.requests = []
    c.preview = previewTravel(point => c.requests.push(point))
  },
  'the same descent is highlighted twice'(c) {
    c.preview('abyss:0', c.hero)
    c.preview('abyss:0', c.hero)
  },
  'preview only its landing without moving the player or spending a scroll'(c) {
    assert.deepEqual(c.requests, [floors[0].points[4]])
    assert.deepEqual(c.hero, { x: 760, z: -70, scrolls: [1, 1, 1] })
  },
  'a newly linked room program awaiting the driver'(c) {
    c.reads = []
    c.live = true
    c.renderer = { info: { programs: [] } }
    c.prepare = loading.previewPrograms(c.renderer, async id => {
      c.renderer.info.programs.push({ program: {}, isReady: () => true, getUniforms: () => c.reads.push(id) })
      if (id === 'old') c.live = false
    })
  },
  async 'the room is retired before compilation returns'(c) {
    await c.prepare('old', () => c.live)
  },
  async 'skip the abandoned program and prepare the next live room'(c) {
    await c.prepare('new')
    assert.deepEqual(c.reads, ['new'])
  },
}
