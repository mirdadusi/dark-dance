import assert from 'node:assert/strict'
import { PlaneGeometry } from 'three'
import { patternCache } from '../src/render/actors/pattern-cache.js'
import { inspectionGeometry } from '../src/render/inspection.js'

export const inspectionSteps = {
  'an inspected robe shared by the mirror and a mage in the world'(c) {
    // A one-byte idle budget forces deterministic eviction on the last release.
    c.cache = patternCache(1)
    c.robe = new PlaneGeometry(1, 1)
    c.robe.userData.garmentIndices = 3
    c.cache.set('robe', c.robe)
    c.mirror = {}
    c.mage = {}
    c.cache.attach(c.mirror, c.robe)
    c.cache.attach(c.mage, c.robe)
    c.close = inspectionGeometry(c.mirror.geometry, 'armor')
    c.retired = 0
    c.close.addEventListener('dispose', () => c.retired++)
  },
  'the mirror changes outfits and the last wearer leaves the cache over budget'(c) {
    c.cache.release(c.mirror)
    c.afterChange = c.retired
    c.secondView = inspectionGeometry(c.mage.geometry, 'face')
    c.cache.release(c.mage)
  },
  'the close-up survives the mirror change and retires once with its robe'(c) {
    assert.equal(c.afterChange, 0)
    assert.equal(c.secondView, c.close)
    assert.equal(c.cache.has('robe'), false)
    assert.equal(c.retired, 1)
    c.robe.dispose()
    assert.equal(c.retired, 1)
    assert.notEqual(inspectionGeometry(c.robe, 'armor'), c.close)
    c.robe.dispose()
  },
}
