import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'

function inspect(mesh) {
  const { geometry: g, skeleton } = mesh
  const { position, skinIndex, skinWeight } = g.attributes
  assert.ok(position.count < 33000)
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(g.index.array.every((v) => v < position.count))
  assert.ok(skinIndex.array.every((v) => v < skeleton.bones.length))
  for (let i = 0; i < position.count; i++) {
    const total = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
    assert.ok(Math.abs(total - 1) < 1e-5)
  }
}

const lord = (i) => createActor('warden', undefined, undefined, undefined, undefined, undefined, undefined, i)
test('The six dungeon lords unfold through their prologue and change posture at each phase', () => {
  const models = new Set()
  for (let index = 0; index < 6; index++) {
    const a = lord(index),
      copy = lord(index)
    const [mesh] = a.root.children
    inspect(mesh)
    assert.equal(copy.root.children[0].geometry, mesh.geometry)
    assert.notEqual(copy.root.children[0].skeleton, mesh.skeleton)
    models.add(mesh.geometry)
    const joint = (name) => mesh.skeleton.getBoneByName(name)
    const heights = [],
      angles = []
    let mouth = 0
    for (let i = 0; i < 240; i++) {
      const dt = [0, 1 / 60, 0.035, 0.1][i % 4]
      const t = i / 30
      a.animate(t, dt, {
        intro: Math.max(0, 4 - t),
        phase: t < 5 ? 0 : t < 6 ? 1 : 2,
        cast: t > 7 ? 8 - t : 0,
      })
      a.root.updateMatrixWorld()
      for (const b of mesh.skeleton.bones) assert.ok(b.matrixWorld.elements.every(Number.isFinite))
      if (i === 20 || i === 135) heights.push(joint('hips').position.y)
      if (i === 142 || i === 206) angles.push(joint('fin1').rotation.y)
      mouth = Math.max(mouth, joint('jaw').rotation.x)
    }
    assert.ok(heights[1] > heights[0] + 0.15)
    assert.ok(angles[1] < angles[0] - 0.06)
    assert.ok(mouth > 0.45)
    a.dispose()
    copy.dispose()
  }
  assert.equal(models.size, 6)
})

test('Upgrades add rank-specific smithwork without duplicating armor or moving the staff tip', () => {
  const a = createActor('mage'),
    b = createActor('mage')
  let last = 0
  for (let rank = 1; rank <= 5; rank++) {
    const params = { forged: { weapon: [rank], armor: [rank] }, weapon: 0, armor: 0 }
    const tipBefore = a.tip.getWorldPosition(new Vector3())
    a.animate(0, 0, params)
    b.animate(0, 0, params)
    const part = a.root.getObjectByName('forgeInlay')
    assert.ok(part.visible)
    assert.equal(part.geometry, b.root.getObjectByName('forgeInlay').geometry)
    assert.equal(part.skeleton, a.root.children[0].skeleton)
    assert.equal(a.root.children[0].geometry, b.root.children[0].geometry)
    inspect(part)
    assert.ok(part.geometry.attributes.position.count > last)
    last = part.geometry.attributes.position.count
    assert.ok(a.tip.getWorldPosition(new Vector3()).distanceTo(tipBefore) < 0.00001)
  }
  a.animate(0, 0, { weapon: 1, armor: 1 })
  assert.equal(a.root.getObjectByName('forgeInlay').visible, false)
  assert.ok(b.root.getObjectByName('forgeInlay').visible)
  a.dispose()
  b.dispose()
})

test('Cast weight transfers through the lower body then returns to stance, with no accumulated arm rotation', () => {
  const actor = createActor('mage')
  const joint = (name) => actor.root.children[0].skeleton.getBoneByName(name)
  const base = joint('hips').position.y
  let dip = base
  for (let i = 0; i < 720; i++) {
    actor.animate(i / 60, 1 / 60, { cast: i < 540 ? 1 - (i % 28) / 28 : 0, spell: 1 })
    dip = Math.min(dip, joint('hips').position.y)
  }
  assert.ok(base - dip > 0.06)
  assert.ok(Math.abs(base - joint('hips').position.y) < 0.02)
  assert.ok(Math.abs(joint('arm1').rotation.y) < 0.001)
  assert.ok(Math.abs(joint('digits-1').rotation.z) < 0.55)
  actor.dispose()
})

test('Abyss minions do not inherit royal masks or weapons', () => {
  for (const kind of ['archer', 'knight', 'wraith']) {
    const normal = createActor(kind)
    const guard = createActor(kind, undefined, undefined, undefined, undefined, undefined, undefined, 2)
    assert.equal(guard.root.children[0].geometry, normal.root.children[0].geometry)
    inspect(guard.root.children[0])
    normal.dispose()
    guard.dispose()
  }
})

test('Distant remote mages share one light rig while nearby players, the local hero and portraits keep full detail', () => {
  const actor = createActor('mage')
  const [mesh] = actor.root.children
  const head = actor.root.getObjectByName('mageHead')
  const skeleton = mesh.skeleton
  for (const appearance of ['woman', 'man']) {
    const pose = {
      appearance,
      armor: 7,
      weapon: 5,
      school: 'ice',
      distant: true,
      forged: { weapon: [0, 0, 0, 0, 0, 3] },
    }
    actor.animate(0, 0, pose)
    const close = mesh.geometry
    const inlay = actor.root.getObjectByName('forgeInlay')
    assert.ok(head.visible && inlay.visible)
    const tipBefore = actor.tip.getWorldPosition(new Vector3())
    actor.animate(0, 0, { ...pose, remote: true })
    const distant = mesh.geometry
    assert.ok(distant.attributes.position.count < 1500)
    assert.ok(!head.visible && !inlay.visible)
    assert.equal(mesh.skeleton, skeleton)
    inspect(mesh)
    assert.ok(actor.tip.getWorldPosition(new Vector3()).distanceTo(tipBefore) < 0.00001)
    actor.animate(0, 0, { ...pose, remote: true, portrait: true })
    assert.equal(mesh.geometry, close)
    assert.ok(head.visible && inlay.visible)
    actor.animate(0, 0, { ...pose, remote: true })
    assert.equal(mesh.geometry, distant)
    actor.animate(0, 0, { ...pose, remote: true, distant: false })
    assert.equal(mesh.geometry, close)
    assert.ok(head.visible && inlay.visible)
  }
  actor.dispose()
})
