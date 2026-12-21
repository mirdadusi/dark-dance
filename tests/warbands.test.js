import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { attackTrack, reaction } from '../src/render/motion/motion.js'

const enemy = (kind, rank) =>
  createActor(kind, undefined, undefined, undefined, undefined, undefined, undefined, undefined, rank)
const joint = (a, name) => a.root.children[0].skeleton.getBoneByName(name)
const position = (node) => node.getWorldPosition(new Vector3())

test('field ranks keep distinct silhouettes in shared single-draw suits', () => {
  for (const kind of ['knight', 'wraith', 'archer']) {
    const shapes = new Set()
    for (const rank of [0, 1, 2]) {
      const a = enemy(kind, rank),
        b = enemy(kind, rank)
      const [mesh] = a.root.children
      assert.equal(a.root.children.length, 1)
      assert.equal(mesh.geometry, b.root.children[0].geometry)
      assert.notEqual(mesh.skeleton, b.root.children[0].skeleton)
      const { position, skinIndex, skinWeight } = mesh.geometry.attributes
      assert.ok(position.count < 19000)
      assert.ok(mesh.geometry.index.array.every((i) => i < position.count))
      for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
      assert.ok(skinIndex.array.every((j) => j < mesh.skeleton.bones.length))
      for (let i = 0; i < skinWeight.count; i++) {
        const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
        assert.ok(Math.abs(1 - sum) < 1e-5)
      }
      shapes.add(mesh.geometry)
      a.dispose()
      b.dispose()
    }
    assert.equal(shapes.size, 3)
  }
})

test('the blade carries through damage and returns to guard across frame rates', () => {
  for (const hz of [20, 30, 60, 120]) {
    const a = enemy('knight', 2)
    const frames = Math.round(0.8 * hz)
    for (let i = 0; i <= 2 * frames; i++) {
      a.animate(i / hz, 1 / hz, { cast: Math.max(0, 1 - i / frames) })
      const tip = position(a.tip)
      if (i === frames / 2) assert.ok(tip.z < -0.5)
      if (i === frames || i === frames + 1) {
        assert.ok(tip.z > 2.1 && Math.abs(tip.x) < 0.6)
        assert.ok(position(joint(a, 'foot-1')).z > 0.21)
      }
      if (i === 2 * frames) assert.ok(tip.z < 1.1 && tip.y > 2)
    }
    a.dispose()
  }
})

test('archers hold to release, let the string return and nock a fresh arrow', () => {
  const a = enemy('archer', 1)
  const arrow = joint(a, 'arrow')
  const bow = joint(a, 'hand-1')
  for (let i = 0; i <= 68; i++) {
    a.animate(i / 60, 1 / 60, { cast: Math.max(0, 1 - i / 35) })
    if (i === 34 || i === 35) {
      assert.ok(position(bow).z - position(arrow).z > 0.53)
      assert.ok(position(a.tip).y > 1.42)
      assert.equal(arrow.scale.z, 1)
    }
    if (i === 40) {
      assert.ok(arrow.scale.z < 0.01)
      assert.ok(position(bow).z - position(arrow).z < 0.35)
      assert.ok(position(joint(a, 'hand1')).z < position(arrow).z - 0.2)
    }
  }
  assert.equal(arrow.scale.z, 1)
  a.dispose()
})

test('freezing a telegraphed attack cancels its release and its follow-through', () => {
  const swing = attackTrack('warden', true)
  assert.ok(swing(0.5, 0.05, false).wind > 0.97)
  assert.equal(swing(0, 0.05, true).swing, 0)
  assert.equal(swing(0, 0.05, false).swing, 0)
  const bow = attackTrack('archer', false)
  assert.equal(bow(0.05, 0.05, false).draw, 1)
  assert.equal(bow(0, 0.05, true).draw, 0)
  assert.equal(bow(0, 0.05, false).shaft, 1)
})

test('ankles follow opposite sides of a slope under directional recoil', () => {
  const a = createActor('mage')
  a.root.position.set(1, 0.3, 5)
  a.root.rotation.y = Math.PI / 2
  const ground = (x, z) => 0.3 + 0.34 * (z - 5)
  const left = joint(a, 'foot-1'),
    right = joint(a, 'foot1')
  let previous
  for (let i = 0; i < 80; i++) {
    a.animate(i / 60, 1 / 60, { ground, hit: i >= 45 && i <= 51 ? 1 : 0, hitAngle: Math.PI / 2 })
    if (i < 44) continue
    for (const foot of [left, right]) {
      const p = position(foot)
      assert.ok(Math.abs(p.y - ground(p.x, p.z) - 0.134) < 0.001)
    }
    const ankle = position(left)
    if (previous) assert.ok(previous.distanceTo(ankle) < 0.001)
    previous = ankle
  }
  assert.ok(position(left).y > position(right).y + 0.1)
  a.dispose()
  const l = reaction()(1, 1 / 60, -Math.PI / 2),
    r = reaction()(1, 1 / 60, Math.PI / 2)
  assert.equal(l.lateral, -r.lateral)
  assert.ok(l.lateral < 0 && l.whip > l.lateral)
})
