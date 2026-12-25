import assert from 'node:assert/strict'
import { approachingActor } from '../src/render/actors/approach.js'

export const crowdSteps = {
  'six distant arrivals with ready outfits and a nearby attacker'(c) {
    c.time = 0
    c.queue = approachingActor(1, () => c.time)
    c.prepare = (id, urgent = false) => c.queue.prepare(id, function* () {
      c.time += 0.1
      return id
    }, urgent)
  },
  'the renderer prepares the crowd during one frame'(c) {
    c.queue.begin()
    c.ready = [1, 2, 3, 4, 5, 6].map(id => c.prepare(id)).filter(Boolean)
    c.attacker = c.prepare(7, true)
    c.queue.end()
  },
  'four distant rigs and the attacker appear and the other two can follow next frame'(c) {
    assert.deepEqual(c.ready, [1, 2, 3, 4])
    assert.equal(c.attacker, 7)
    c.queue.begin()
    assert.equal(c.prepare(5), 5)
    assert.equal(c.prepare(6), 6)
    c.queue.end()
  },
}
