import assert from 'node:assert/strict'
import { fadedActorSample, prepareActor } from '../src/render/actors/actors.js'
import { finishNow } from '../src/render/slices.js'

export const rigWorkSteps = {
  'a cold Hadrun rig'(c) {
    // Preload only the fabric so the first yield must be in the creature.
    fadedActorSample().geometry.dispose()
    c.coldRig = () => prepareActor('warden', { variant: 'hadrun' })
    c.paused = c.coldRig()
  },
  'a second rig finishes while the first is paused between slices'(c) {
    const step = c.paused.next()
    assert.equal(step.done, false)
    assert.equal(step.value, undefined)
    c.foreground = finishNow(c.coldRig())
  },
  'two independent skeletons share one complete skin without publishing a partial mesh'(c) {
    // The other actor finished the common work. Resuming must not rebuild it.
    const result = c.paused.next()
    try {
      assert.ok(result.done)
      const a = c.foreground.root.children[0], b = result.value.root.children[0]
      assert.notEqual(a.skeleton, b.skeleton)
      assert.notEqual(a.skeleton.bones[0], b.skeleton.bones[0])
      assert.equal(a.geometry, b.geometry)
      const { position, normal, shelter } = a.geometry.attributes
      assert.equal(position.count, 34477)
      assert.equal(normal.count, position.count)
      assert.equal(shelter.count, position.count)
      assert.equal(a.geometry.index.count, 47844 * 3)
    } finally {
      c.foreground.dispose()
      result.value?.dispose()
      c.paused.return()
    }
  },
}
