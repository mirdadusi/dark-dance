import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { vestures } from '../src/render/actors/heraldry.js'
import { schoolPose } from '../src/render/motion/motion.js'
import { createWagon } from '../src/render/world/wagon.js'

function valid(mesh, width, length) {
  const { geometry: g, skeleton } = mesh
  const { skinIndex, skinWeight, position } = g.attributes
  assert.ok(position.count < 33000)
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(g.index.array.every((i) => i < position.count))
  assert.ok(skinIndex.array.every((j) => j < skeleton.bones.length))
  assert.ok(skinWeight.array.every((w) => w >= -1e-6 && w <= 1 + 1e-6))
  g.computeBoundingBox()
  for (const p of [g.boundingBox.min, g.boundingBox.max]) {
    assert.ok(Math.abs(p.x) < width)
    assert.ok(Math.abs(p.z) < length)
  }
}

test('All schools share the same armor mesh while the six dyes and casting stances remain distinct', () => {
  const models = new Set(),
    finishes = new Set(),
    poses = new Set()
  for (const school of Object.keys(vestures).filter(Boolean)) {
    const a = createActor('mage')
    a.animate(1, 0.03, { school, armor: 7, weapon: 7 })
    const [mesh] = a.root.children
    models.add(mesh.geometry)
    finishes.add(mesh.material)
    const b = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
    for (const bone of Object.values(b)) bone.rotation.set(0, 0, 0)
    schoolPose(b, school, 1, 0.1)
    poses.add(b['arm-1'].rotation.x.toFixed(2))
    valid(mesh, 1.3, 1.55)
    for (let i = 0; i < 80; i++) {
      a.animate(i / 60, 0.016, {
        school,
        armor: 7,
        weapon: 7,
        spell: 4,
        cast: 0.5,
        moving: i < 60,
        hit: i === 52 ? 1 : 0,
      })
    }
    assert.notDeepEqual(b['train1'].rotation.toArray(), b['train-1'].rotation.toArray())
    a.dispose()
  }
  assert.equal(poses.size, 6)
  assert.equal(models.size, 1)
  assert.equal(finishes.size, 6)
})

test('Merchant wagon builds lazily as one rig, remains inside the road and reuses the visible model', () => {
  const scene = new Scene()
  const tick = createWagon(scene)
  tick(0, 0, 0, 0, 0, 0, false)
  assert.equal(scene.children.length, 0)
  tick(5, 2, 6, 1, 1, 0, true)
  const [mesh] = scene.children
  assert.ok(mesh.isSkinnedMesh)
  assert.equal(scene.children.length, 1)
  valid(mesh, 1.2, 3)
  assert.deepEqual(mesh.position.toArray(), [5, 2, 6])
  assert.equal(mesh.rotation.y, 1)
  tick(0, 0, 0, 0, 2, 1, false)
  assert.equal(mesh.visible, false)
  tick(1, 1, 1, 1, 33, 1, true)
  assert.equal(mesh.visible, true)
  assert.equal(scene.children.length, 1)
  assert.equal(scene.children[0], mesh)
})

test('Wheels roll by distance, the draft horse plants and lifts each foot, stopped axles stay still', () => {
  const scene = new Scene()
  const tick = createWagon(scene)
  tick(0, 0, 0, 0, 0, 1.55, true)
  const [mesh] = scene.children
  const bone = (id) => mesh.skeleton.getBoneByName(id)
  const feet = mesh.skeleton.bones.filter((b) => b.name.startsWith('foot'))
  const v = new Vector3()
  const samples = feet.map(() => [])
  for (let i = 1; i <= 120; i++) {
    tick(0, 0, 0, 0, i / 60, 1.55, true)
    mesh.updateMatrixWorld()
    feet.forEach((f, j) => samples[j].push(f.getWorldPosition(v).y))
  }
  for (const heights of samples) {
    assert.ok(Math.max(...heights) > 0.24)
    assert.ok(Math.min(...heights) > 0.1)
    assert.ok(heights.filter((y) => y < 0.123).length > 42)
  }
  const angle = bone('axle0').rotation.x
  assert.ok(Math.abs(angle * 0.563 - 3.1) < 0.001)
  assert.notEqual(angle, bone('axle1').rotation.x)
  tick(0, 0, 0, 0, 3, 0, true)
  assert.equal(angle, bone('axle0').rotation.x)
})
