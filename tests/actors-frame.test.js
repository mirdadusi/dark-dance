import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Group, Object3D, MeshBasicMaterial } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { locomotion } from '../src/render/motion/motion.js'
import { weaponTrail } from '../src/render/spells/weapon-trail.js'

test('Shared meshes fit joint indices in a byte and retain all skin coordinates after reusing work buffers', () => {
  const a = createActor('mage')
  a.animate(1, 0.02, { appearance: 'woman', darkElf: true, portrait: true, armor: 7, weapon: 7 })
  const head = a.root.getObjectByName('mageHead')
  const { finish, position, skinIndex } = head.geometry.attributes
  assert.ok(skinIndex.array instanceof Uint8Array)
  assert.ok(skinIndex.array.every((i) => i < head.skeleton.bones.length))
  const original = position.array.slice()
  const b = createActor('knight')
  assert.deepEqual(position.array, original)
  // Rebuild the same area-weighted normals with Three's reference path.
  const reference = new BufferGeometry()
  reference.setAttribute('position', position)
  reference.setIndex(head.geometry.index)
  reference.computeVertexNormals()
  assert.deepEqual(head.geometry.attributes.normal.array, reference.attributes.normal.array)
  let skin = 0
  for (let i = 0; i < finish.count; i++) {
    if (Math.abs(finish.getY(i) + 2.14) > 0.0001) continue
    assert.ok(finish.getZ(i) >= 1 && finish.getZ(i) < 2)
    skin++
  }
  assert.ok(skin > 100)
  b.dispose()
  a.dispose()
})

const timings = [
  ...[20, 30, 60, 120].map((rate) => Array(rate / 2).fill(1 / rate)),
  Array(5).fill([0.008, 0.009, 0.053, 0.03]).flat(),
]

test('Starting a run reaches the same step after half a second on fast, slow and uneven displays', () => {
  const phases = timings.map((steps) => {
    const move = locomotion(0, 1, false)
    let step
    for (const dt of steps) step = move(true, 5.8, dt)
    return step.stride
  })
  assert.ok(Math.max(...phases) - Math.min(...phases) < 0.012, phases.join(', '))
})

test('Staff light trails persist for 150 ms across frame rates and break cleanly at a teleport', () => {
  for (const steps of timings) {
    const root = new Group(), wrist = new Object3D(), tip = new Object3D()
    new Group().add(root)
    root.add(wrist)
    wrist.add(tip)
    tip.position.y = 1
    let mesh, tick
    const effect = (object, at, duration, draw) => {
      mesh = object
      tick = draw
    }
    weaponTrail(effect, { root, tip, frozen: { visible: false } }, new MeshBasicMaterial(), 1)
    let time = 0
    tick(mesh, 0)
    for (const dt of steps) {
      time += dt
      root.position.x = time * 2
      tick(mesh, time)
    }
    const { drawRange, attributes } = mesh.geometry
    assert.equal(drawRange.count, 54)
    assert.ok(Math.abs(attributes.position.getX(18) - 0.7) < 0.001)
    root.position.x += 8
    tick(mesh, time + 0.01)
    assert.equal(drawRange.count, 0)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})

test('Cycling through weapons releases stale buffers without disposing a shared outfit', () => {
  const a = createActor('mage')
  const b = createActor('mage')
  const suit = a.root.children[0].geometry
  const mesh = b.root.children[0]
  assert.equal(mesh.geometry, suit)
  let live = 0, retired = 0
  suit.addEventListener('dispose', () => live++)
  for (let i = 1; i < 15; i++) {
    b.animate(1, 0.02, { weapon: i % 8, armor: 7 - Math.floor(i / 8) })
    if (i === 1) mesh.geometry.addEventListener('dispose', () => retired++)
  }
  assert.equal(retired, 1)
  assert.equal(live, 0)
  b.dispose()
  const c = createActor('mage')
  assert.equal(c.root.children[0].geometry, suit)
  c.dispose()
  a.dispose()
})
