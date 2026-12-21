import test from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { createWorld, join, saveWorld, loadWorld, profileOf, step } from '../src/core/sim.js'

test('Appearance is cosmetic and survives solo reloads, including older saves', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { appearance: 'woman' })
  const before = profileOf(p)
  assert.equal(loadWorld(saveWorld(w)).players.me.appearance, 'woman')
  step(w, { me: { action: 'appearance:invalid' } })
  assert.equal(p.appearance, 'woman')
  step(w, { me: { action: 'appearance:man' } })
  assert.deepEqual(profileOf(p), { ...before, appearance: 'man' })
  const legacy = saveWorld(w)
  delete legacy.world.players.me.appearance
  assert.equal(loadWorld(legacy).players.me.appearance, 'man')
})

test('Both faces use the existing armor rig and reuse lower-detail geometry outside portraits', () => {
  const mage = createActor('mage')
  const [armor] = mage.root.children
  const head = mage.root.getObjectByName('mageHead')
  assert.equal(head.skeleton, armor.skeleton)
  const meshes = new Set()
  for (const appearance of ['woman', 'man']) {
    mage.animate(0, 0.02, { appearance })
    const world = head.geometry
    meshes.add(world)
    mage.animate(0, 0.02, { appearance, portrait: true })
    meshes.add(head.geometry)
    assert.ok(head.geometry.attributes.position.count > world.attributes.position.count)
    mage.animate(0, 0.02, { appearance, armor: 7 })
    assert.equal(head.geometry, world)
  }
  assert.equal(meshes.size, 4)
  for (const g of meshes) {
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
    assert.ok(g.attributes.skinIndex.array.every((i) => i < head.skeleton.bones.length))
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  }
  mage.dispose()
})
