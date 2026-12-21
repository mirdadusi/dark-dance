import test from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { Vector3 } from 'three'
import { inspectionGeometry } from '../src/render/inspection.js'

test('Each mage has rounded, shaded corneas that close with the eyelids at both distances', () => {
  const actor = createActor('mage')
  const face = actor.root.getObjectByName('mageHead')
  for (const appearance of ['woman', 'man'])
    for (const portrait of [true, false]) {
      const pose = { appearance, portrait }
      actor.animate(1, 0.03, pose)
      const { position, finish, skinIndex } = face.geometry.attributes
      assert.ok(position.count < (portrait ? 65535 : 18000))
      const pupils = [[], []]
      for (let i = 0; i < position.count; i++) {
        if (finish.getY(i) !== -6) continue
        assert.equal(face.skeleton.bones[skinIndex.getX(i)].name, 'pupils')
        pupils[Number(position.getX(i) > 0)].push(i)
      }
      for (const ids of pupils) {
        const dome = ids.filter((i) => finish.getZ(i) >= 0)
        const center = dome.filter((i) => finish.getW(i) === 0)
        const rim = dome.filter((i) => finish.getW(i) === 1)
        assert.ok(center.length >= 16 && rim.length === center.length)
        const mean = (indexes) => indexes.reduce((a, i) => a + position.getZ(i), 0) / indexes.length
        assert.ok(mean(center) > mean(rim) + 0.001)
        const span = (f) => Math.max(...ids.map(f)) - Math.min(...ids.map(f))
        assert.ok(span((i) => position.getY(i)) > 0.85 * span((i) => position.getX(i)))
        const open = span((i) => position.getY(i))
        const lids = face.skeleton.getBoneByName('lids')
        lids.scale.y = 0.025
        actor.root.updateMatrixWorld(true)
        // Measure in head space so the randomized idle nod cannot change
        // the apparent opening angle of a closed eyelid.
        const y = (i) => {
          const point = face.applyBoneTransform(i, new Vector3().fromBufferAttribute(position, i))
          return lids.parent.worldToLocal(face.localToWorld(point)).y
        }
        assert.ok(span(y) < open * 0.09)
      }
    }
  actor.dispose()
})

test('Armor and portrait inspection hide the staff even in profile without modifying the world mesh', () => {
  const actor = createActor('mage')
  const [mesh] = actor.root.children
  for (let tier = 0; tier < 8; tier++) {
    actor.animate(0.5, 0.03, { armor: tier, weapon: tier, portrait: true })
    const full = mesh.geometry
    assert.ok(full.attributes.position.count < 33000)
    full.computeBoundingBox()
    for (const limit of [full.boundingBox.min, full.boundingBox.max]) {
      assert.ok(Math.abs(limit.x) < 1.3 && Math.abs(limit.z) < 1.55)
    }
    const inspection = inspectionGeometry(full, 'armor')
    assert.equal(inspectionGeometry(full, 'face'), inspection)
    assert.equal(inspectionGeometry(full, 'whole'), full)
    assert.equal(inspection.index, full.index)
    assert.equal(inspection.attributes.position, full.attributes.position)
    assert.equal(full.drawRange.count, Infinity)
    const start = inspection.drawRange.count
    assert.ok(start > 0 && start < full.index.count && start % 3 === 0)
    for (let i = start; i < full.index.count; i++) {
      const index = full.attributes.skinIndex.getX(full.index.getX(i))
      assert.equal(mesh.skeleton.bones[index].name, 'hand1')
    }
  }
  actor.dispose()
})
