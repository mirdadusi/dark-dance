import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'

const bride = () => createActor('warden', undefined, '#84f6ef', null, null, null, null, null, 0, 'vessa')
test('Vessa owns a moving veil and a distinct, shared suit bound to the warden skeleton', (t) => {
  const boss = bride()
  const other = bride()
  const plain = createActor('warden')
  t.after(() => [boss, other, plain].forEach((a) => a.dispose()))
  const body = boss.root.children[0]
  const veil = boss.root.getObjectByName('brideVeil')
  const copy = other.root.getObjectByName('brideVeil')
  assert.ok(veil?.isSkinnedMesh)
  assert.equal(veil.skeleton, body.skeleton)
  assert.equal(veil.geometry, copy.geometry)
  assert.equal(body.geometry, other.root.children[0].geometry)
  assert.notEqual(body.geometry, plain.root.children[0].geometry)
  assert.notEqual(veil.material, copy.material)
  for (const mesh of [body, veil]) {
    assert.ok(mesh.geometry.index.array instanceof Uint16Array)
    const { skinIndex, skinWeight, position, color } = mesh.geometry.attributes
    assert.ok(position.array.every((v) => Math.abs(v) < 2.8))
    for (const a of [position, color]) assert.ok(a.array.every(Number.isFinite))
    assert.ok(skinIndex.array.every((i) => i < body.skeleton.bones.length))
    for (let i = 0; i < skinWeight.count; i++) {
      const w = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i)
      assert.ok(Math.abs(w - 1) < 1e-5)
    }
  }
  let released = 0
  veil.material.addEventListener('dispose', () => released++)
  for (let i = 0; i < 80; i++) boss.animate(i / 60, 1 / 60, { unveiled: 12 })
  assert.ok(veil.material.opacity < 0.4)
  assert.ok(copy.material.opacity > 0.9)
  for (let i = 0; i < 120; i++) boss.animate(i / 60, 1 / 60, { unveiled: 0 })
  assert.ok(veil.material.opacity > 0.9)
  t.after(() => assert.equal(released, 1))
})

test('the Bride gathers her tide, follows through and returns to a guarded pose', (t) => {
  const boss = bride()
  t.after(() => boss.dispose())
  const hand = boss.root.getObjectByName('hand-1')
  const point = () => hand.getWorldPosition(new Vector3())
  const idle = point()
  let raised, strike
  for (let i = 0; i < 140; i++) {
    const before = point()
    boss.animate(i / 60, 1 / 60, { cast: Math.max(0, 1 - i / 56) })
    assert.ok(point().distanceTo(before) < 0.48)
    if (i === 30) raised = point()
    if (i === 57) strike = point()
  }
  assert.ok(raised.y > idle.y + 0.47)
  assert.ok(strike.z > raised.z + 0.31)
  assert.ok(point().distanceTo(idle) < 0.41)
  for (let i = 0; i < 90; i++) boss.animate(i / 60, 1 / 60, { dead: true })
  assert.ok(boss.root.getObjectByName('hips').position.y < 0.3)
})

test('the three drowned sailors carry salt-weathered local variants with the same combat bones', (t) => {
  for (const kind of ['archer', 'knight', 'wraith']) {
    const make = () => createActor(kind, null, null, null, null, null, null, null, 0, 'sailor')
    const native = make(),
      twin = make(),
      inland = createActor(kind)
    t.after(() => [native, twin, inland].forEach((a) => a.dispose()))
    const [mesh] = native.root.children
    assert.equal(native.root.children.length, 1)
    assert.equal(mesh.geometry, twin.root.children[0].geometry)
    assert.notEqual(mesh.geometry, inland.root.children[0].geometry)
    assert.deepEqual(
      mesh.skeleton.bones.map((b) => b.name),
      inland.root.children[0].skeleton.bones.map((b) => b.name),
    )
    const { position, skinIndex } = mesh.geometry.attributes
    assert.ok(position.count < 22000)
    assert.ok(position.array.every((v) => Number.isFinite(v) && Math.abs(v) < 3))
    assert.ok(skinIndex.array.every((v) => v < mesh.skeleton.bones.length))
  }
})

test('the salt blessing follows the owner’s staff and coexists with forged equipment', (t) => {
  const avatar = createActor('mage')
  t.after(() => avatar.dispose())
  const params = { armor: 2, weapon: 5, forged: { armor: { 2: 2 }, weapon: { 5: 1 } } }
  const ornament = () => avatar.root.getObjectByName('forgeInlay')
  avatar.animate(0, 0.01, { eirnQuest: 5 })
  assert.equal(ornament(), undefined)
  avatar.animate(0.1, 0.01, { eirnQuest: 6 })
  const blessed = ornament().geometry
  const { skinIndex } = blessed.attributes
  assert.ok(blessed.attributes.position.count > 100)
  for (let i = 0; i < skinIndex.count; i++)
    assert.equal(ornament().skeleton.bones[skinIndex.getX(i)].name, 'hand1')
  avatar.animate(0.2, 0.01, { ...params, eirnQuest: 6 })
  const combined = ornament().geometry
  avatar.animate(0.3, 0.01, { ...params, eirnQuest: 6, remote: true })
  const standard = ornament().geometry
  assert.equal(combined.index.count, standard.index.count + blessed.index.count)
  avatar.animate(0.4, 0.01, { ...params, eirnQuest: 6 })
  assert.equal(ornament().geometry, combined)
})
