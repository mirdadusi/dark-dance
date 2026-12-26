import assert from 'node:assert/strict'
import { stagedScene } from '../src/render/slices.js'
import { destinationWork } from '../src/render/travel-jobs.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import * as loading from '../src/render/loading.js'
import { previewTravel, bindTravelPreview } from '../src/client/travel-preview.js'
import { elders, FALLS } from '../src/world/caverns.js'
import { elderPreview } from '../src/render/actors/elder-preview.js'

export const crossingSteps = {
  'the map is preparing a focused destination'(c) {
    const listeners = new Map()
    c.choices = []
    bindTravelPreview({ addEventListener: (type, fn) => listeners.set(type, fn) }, action => c.choices.push(action))
    c.send = (type, id, pointerType = 'mouse', movementX = 0) => {
      const button = { dataset: { do: 'travel:' + id }, contains: () => false }
      listeners.get(type)?.({ target: { closest: () => button }, pointerType, movementX, movementY: 0 })
    }
    c.send('focusin', 10)
  },
  'scrolling places another button under the stationary pointer'(c) {
    c.send('pointerover', 12)
    c.send('pointermove', 12)
    c.send('pointermove', 12, 'touch', 10)
  },
  'keep the focused job until deliberate movement or a press chooses another waystone'(c) {
    assert.deepEqual(c.choices, ['travel:10'])
    c.send('pointermove', 12, 'mouse', 1)
    c.send('pointerdown', 11, 'touch')
    assert.deepEqual(c.choices, ['travel:10', 'travel:12', 'travel:11'])
  },
  'a waterfall destination with its ground tile waiting on the worker'(c) {
    c.closed = c.warmed = 0
    c.token = { wait: Promise.resolve(), pending: () => true }
    const empty = { *prime() {} }
    const land = {
      *prime() {
        try { yield c.token } finally { c.closed++ }
      },
      *primeFalls() { yield; c.warmed++ },
    }
    c.jobs = destinationWork(FALLS[0], true, empty, land, empty, () => true)
  },
  'the browser prepares the destination in slices'(c) {
    for (let i = 0; i < 10; i++) {
      const step = c.jobs.next()
      if (step.value?.wait) { c.wait = step.value.wait; return }
      assert.equal(step.done, false)
    }
  },
  'the waterfall can finish before the terrain reply and cancellation releases the tile'(c) {
    assert.equal(c.wait, c.token.wait)
    assert.equal(c.warmed, 1)
    assert.equal(c.closed, 0)
    c.jobs.return()
    assert.equal(c.closed, 1)
  },
  'a mage still at Sanctuary and two unvisited waterfall terraces'(c) {
    c.built = []
    c.warmed = []
    c.elders = elderPreview(function* (kind) {
      yield
      c.built.push(kind)
      return { root: { kind } }
    }, root => c.warmed.push(root))
  },
  async 'the map highlights Veilfall twice before the mage arrives'(c) {
    const first = c.elders.prime(FALLS[0])
    c.elders.approach({ x: 0, z: 0 })
    assert.equal(first, c.elders.prime(FALLS[0]))
    await first
  },
  'finish only the Veilfall elder before arrival and reuse that actor on return'(c) {
    assert.deepEqual(c.built, [elders[0].kind])
    const actor = c.elders.arrive(0)
    assert.deepEqual(c.warmed, [actor.root])
    c.elders.clear()
    assert.equal(c.elders.arrive(0), actor)
    assert.equal(c.built.length, 1)
  },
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
