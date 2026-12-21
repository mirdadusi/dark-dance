import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'

function subject(t, kind, variant) {
  const a = createActor(kind, null, null, null, null, null, null, null, 0, variant)
  t.after(() => a.dispose())
  return a
}

test('Both shoulders follow Hadrun’s spine and neither mane follows the animated tail', (t) => {
  const a = subject(t, 'warden', 'hadrun')
  const [mesh] = a.root.children
  const { finish, position, skinIndex } = mesh.geometry.attributes
  const shoulders = new Set()
  let tail = 0
  for (let i = 0; i < position.count; i++) {
    const bone = mesh.skeleton.bones[skinIndex.getX(i)].name
    const code = finish.getY(i)
    if (bone === 'brush') {
      assert.ok(position.getZ(i) < 0)
      tail++
    }
    if (bone === 'spine' && code === -12) shoulders.add(Math.sign(position.getX(i)))
  }
  assert.ok(tail > 0)
  assert.ok(shoulders.has(-1) && shoulders.has(1))
})

test('All six corneas move with Hadrun’s head, with three eyes on each side', (t) => {
  const a = subject(t, 'warden', 'hadrun')
  const [mesh] = a.root.children
  const { finish, position, skinIndex } = mesh.geometry.attributes
  const samples = new Map()
  for (let i = 0; i < position.count; i++) {
    if (finish.getY(i) !== -6) continue
    assert.equal(mesh.skeleton.bones[skinIndex.getX(i)].name, 'head')
    const pt = new Vector3().fromBufferAttribute(position, i).toArray().join(',')
    samples.set(pt, (samples.get(pt) ?? 0) + 1)
  }
  // The innermost ring of each cornea collapses to a single pole.
  const poles = [...samples].filter(([, n]) => n > 1)
  assert.equal(poles.length, 6)
  assert.equal(poles.filter(([point]) => point.startsWith('-')).length, 3)
})

test('Fur follows the rig in local coordinates and never uses the chain mail finish', (t) => {
  for (const [kind, variant] of [
    ['warden', 'hadrun'],
    ['wraith', 'hound'],
    ['knight', 'frost'],
  ]) {
    const actor = subject(t, kind, variant)
    const [mesh] = actor.root.children
    const { geometry } = mesh
    const { finish, skinIndex } = geometry.attributes
    let tips = 0,
      roots = 0,
      pelt = 0
    const joints = new Set()
    for (let i = 0; i < finish.count; i++) {
      const code = finish.getY(i)
      assert.notEqual(code, -10)
      if (code === -11) pelt++
      if (code !== -12) continue
      const u = finish.getZ(i)
      const v = finish.getW(i)
      assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1)
      if (v === 1) tips++
      if (v === 0) roots++
      joints.add(mesh.skeleton.bones[skinIndex.getX(i)].name)
    }
    assert.ok(tips > 0)
    assert.equal(tips, roots)
    if (variant === 'hadrun') assert.ok(pelt > 0)
    if (variant === 'frost') assert.deepEqual(joints, new Set(['arm-1', 'arm1']))
    actor.animate(0.5, 0.1, { moving: true, cast: 0.7 })
    assert.equal(mesh.geometry, geometry)
    assert.ok(geometry.index.array instanceof Uint16Array)
    assert.equal(geometry.groups.length, 0)
  }
})

test('Plate rims and mail rings keep separate surface coordinates on a forged mage', (t) => {
  const a = subject(t, 'mage')
  a.animate(1, 0.03, { armor: 7, weapon: 7, forged: { armor: { 7: 2 } } })
  const { finish } = a.root.children[0].geometry.attributes
  let plates = 0,
    links = 0
  for (let i = 0; i < finish.count; i++) {
    const code = finish.getY(i)
    assert.ok(code !== -11 && code !== -12)
    if (code === -10) links++
    else if (code === 0 && finish.getX(i) > 0.32) plates++
    else continue
    const u = finish.getZ(i),
      v = finish.getW(i)
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1)
  }
  assert.ok(links > 0 && plates > 0)
})

test('The Cantor can open the mandible through a chord without pulling it away from the skull', (t) => {
  const a = subject(t, 'warden', 'cantor')
  const [mesh] = a.root.children
  const jaw = a.root.getObjectByName('jaw')
  const { finish, skinIndex } = mesh.geometry.attributes
  const crowns = new Set()
  for (let i = 0; i < finish.count; i++) {
    if (finish.getY(i) === -5) crowns.add(mesh.skeleton.bones[skinIndex.getX(i)].name)
  }
  assert.deepEqual(crowns, new Set(['jaw', 'head']))
  const hinge = () => new Vector3(0, 0, 0.208).applyQuaternion(jaw.quaternion).add(jaw.position)
  const rest = hinge()
  const opening = jaw.rotation.x
  for (let i = 0; i < 50; i++) {
    a.animate(i / 60, 1 / 60, { north: { abbey: { phase: 'chord' } } })
    assert.ok(hinge().distanceTo(rest) < 1e-6)
  }
  assert.ok(jaw.rotation.x > opening + 0.4)
})
