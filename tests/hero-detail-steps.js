import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { renderScale } from '../src/client/mobile-runtime.js'
import { cameraRig } from '../src/render/camera.js'
import { compactActors, initialZoom } from '../src/render/frame-budget.js'
import { prepareActor } from '../src/render/actors/actors.js'
import { finishNow } from '../src/render/slices.js'

export const heroDetailSteps = {
  'a Low tablet rendering the world at 658 by 395'(c) {
    const scale = renderScale(.6, 1097, 659, 1.75, true)
    c.height = Math.floor(659 * scale)
    c.aspect = 1097 / 659
    assert.deepEqual([Math.floor(1097 * scale), c.height], [658, 395])
    c.zoom = initialZoom({ mobile: true, quality: .75 })
  },
  'the initial camera frames a 2.1 metre mage on level ground'(c) {
    c.spans = [0, 1].map(mode => {
      const pose = cameraRig().pose(0, 0, 0, c.zoom, c.aspect, mode, 0, 0, () => 0, false)
      const lens = new PerspectiveCamera(mode ? 55 : 39, c.aspect, .25, 92)
      lens.position.set(pose.eyeX, pose.eyeY, pose.eyeZ)
      lens.lookAt(pose.fx, pose.fy, pose.fz)
      lens.updateMatrixWorld()
      const project = y => new Vector3(0, y, 0).project(lens).y
      return (project(2.1) - project(0)) * c.height / 2
    })
  },
  'the mage spans at least 60 pixels overhead and 140 in landscape'({ spans }) {
    assert.ok(spans[0] >= 60 && spans[1] >= 140, String(spans))
    assert.equal(initialZoom({ mobile: false, quality: .6 }), .96)
    assert.equal(initialZoom({ mobile: true, quality: 1 }), .96)
  },
  'a starter mage with automatic character detail on mobile Low'(c) {
    c.settings = { mobile: true, quality: .75, characters: 'auto' }
    c.actor = finishNow(prepareActor('mage', { reduced: true, pressure: () => compactActors(c.settings) }))
    c.body = c.actor.root.children[0].geometry
  },
  'adaptive detail switches to the compact rig'(c) {
    c.settings.quality = .6
    c.actor.animate(1, .03, { moving: true, velocity: 3, heroFill: true })
  },
  'the cape retains its 26 by 10 cells within the original starter triangle budget'({ actor, body }) {
    const compact = actor.root.children[0].geometry
    assert.notEqual(compact.index, body.index)
    const { finish } = compact.attributes
    const cape = new Set()
    // Heraldry is the cloth carrying pattern coordinates in the finish attribute.
    for (const i of compact.index.array) {
      if (finish.getX(i) === 0 && finish.getY(i) === 0 && finish.getZ(i) >= 0) cape.add(i)
    }
    assert.equal(cape.size, 27 * 11)
    const head = actor.root.getObjectByName('mageHead')
    assert.ok((compact.index.count + head.geometry.index.count) / 3 <= 18_276)
  },
}
