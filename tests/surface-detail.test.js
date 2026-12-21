import test from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'

test('Facial materials share a rig, remain in gamut and carry local strand coordinates', () => {
  const mage = createActor('mage')
  const head = mage.root.getObjectByName('mageHead')
  for (const appearance of ['woman', 'man']) {
    for (const portrait of [false, true]) {
      mage.animate(1, 0.03, { appearance, portrait })
      const { color, finish, skinIndex } = head.geometry.attributes
      const samples = new Set()
      assert.equal(head.material, mage.root.children[0].material)
      assert.ok(head.geometry.index.array instanceof Uint16Array)
      assert.ok(color.array.every((channel) => Number.isFinite(channel) && channel >= 0))
      for (let i = 0; i < finish.count; i++) {
        const code = finish.getY(i)
        if (code > -5) continue
        samples.add(code)
        if (code === -8) {
          const u = finish.getZ(i)
          const v = finish.getW(i)
          assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1)
        }
        if (code === -6) assert.equal(head.skeleton.bones[skinIndex.getX(i)].name, 'pupils')
      }
      assert.deepEqual(samples, new Set([-5, -6, -7, -8]))
    }
  }
  mage.dispose()
})

test('Upgraded armor shares its ornament mesh across appearances and hides it on distant mages', () => {
  const mage = createActor('mage')
  const gear = { armor: 4, weapon: 6, forged: { armor: { 4: 2 }, weapon: { 6: 3 } } }
  mage.animate(0, 0.03, { ...gear, portrait: true, appearance: 'woman' })
  const inlay = mage.root.getObjectByName('forgeInlay')
  const [body] = mage.root.children
  const ornaments = inlay.geometry
  const armor = body.geometry
  assert.ok(inlay.visible)
  assert.equal(inlay.skeleton, body.skeleton)
  mage.animate(1, 0.03, { ...gear, remote: true, distant: true })
  assert.equal(inlay.visible, false)
  assert.equal(mage.root.getObjectByName('mageHead').visible, false)
  mage.animate(2, 0.03, { ...gear, portrait: true, appearance: 'man' })
  assert.equal(inlay.geometry, ornaments)
  assert.equal(inlay.material, body.material)
  assert.equal(body.geometry, armor)
  assert.ok(inlay.visible)
  mage.dispose()
})
