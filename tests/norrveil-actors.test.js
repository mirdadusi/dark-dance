import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor, npcEyes } from '../src/render/actors/actors.js'
import { locomotion } from '../src/render/motion/motion.js'

function subject(t, kind = 'mage', variant) {
  const actor = createActor(
    kind,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    0,
    variant,
  )
  t.after(() => actor.dispose())
  return actor
}
const joint = (a, id) => a.root.getObjectByName(id)
const body = (a) => a.root.children[0]
function advance(a, p, count = 42, fps = 60) {
  for (let i = 0; i < count; i++) a.animate(i / fps, 1 / fps, p)
  a.root.updateMatrixWorld(true)
  assert.ok(body(a).skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
}
function validate(mesh, budget) {
  const g = mesh.geometry
  const { position, skinWeight, skinIndex } = g.attributes
  assert.ok(position.count > 0 && position.count < budget)
  assert.ok(g.index.array instanceof Uint16Array && g.index.array.every((i) => i < position.count))
  assert.ok(Object.values(g.attributes).every((a) => a.array.every(Number.isFinite)))
  assert.ok(skinIndex.array.every((j) => j < mesh.skeleton.bones.length))
  const w = skinWeight
  assert.ok(w.array.every((x) => x >= -1e-6 && x <= 1.000001))
  for (let i = 0; i < position.count; i++)
    assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-6)
}

test('Dwarf mages share garments and use independent face, beard and distant meshes', (t) => {
  const a = subject(t)
  const model = body(a)
  const h = joint(a, 'mageHead')
  const garment = model.geometry
  const shapes = new Set()
  for (const appearance of ['woman', 'man']) {
    const profile = { appearance, dwarf: true }
    for (const portrait of [false, true]) {
      advance(a, { ...profile, portrait }, 2)
      const g = h.geometry
      shapes.add(g)
      assert.equal(h.skeleton, model.skeleton)
      assert.equal(garment, model.geometry)
      assert.ok(model.scale.y < 0.8)
      validate(h, portrait ? 65535 : 15500)
      const f = g.attributes.finish
      const u = appearance === 'man' ? 2.5 : 2
      let pixels = 0
      for (let i = 0; i < f.count; i++) {
        if (Math.abs(f.getY(i) + 2.14) > 0.001) continue
        assert.ok(f.getZ(i) > u && f.getZ(i) < u + 0.5)
        assert.ok(f.getW(i) >= 0 && f.getW(i) <= 1)
        pixels++
      }
      assert.ok(pixels > 1200)
    }
    advance(a, { ...profile, remote: true, distant: true }, 2)
    assert.equal(h.visible, false)
    const march = model.geometry
    shapes.add(march)
    validate(model, 11000)
    advance(a, { appearance, remote: true, distant: true }, 2)
    assert.notEqual(model.geometry, march)
    assert.ok(model.scale.y > 0.9)
    advance(a, { appearance }, 2)
    assert.equal(model.geometry, garment)
    assert.equal(h.visible, true)
  }
  assert.equal(shapes.size, 6)
})

test('Shorter legs change cadence without resetting the running phase', () => {
  const walk = locomotion(1.7, 1, false)
  const regular = walk(true, 3, 0.08)
  const shorter = walk(true, 3, 0.08, 0, 0.76)
  const reference = locomotion(1.7, 1, false)
  reference(true, 3, 0.08)
  assert.ok(shorter.stride > reference(true, 3, 0.08).stride)
  assert.ok(shorter.stride > regular.stride && shorter.stride < regular.stride + 1.12)
})

test('The star mantle follows existing shoulder sockets and restores forged gear when removed', (t) => {
  const a = subject(t)
  const common = { armor: 6, weapon: 1, forged: { armor: { 6: 2 } }, dwarf: true }
  advance(a, common, 1)
  const inlay = joint(a, 'forgeInlay'),
    forged = inlay.geometry
  const show = { ...common, starMantle: true }
  advance(a, show, 1)
  const stars = inlay.geometry
  validate(inlay, 9000)
  assert.equal(inlay.skeleton, body(a).skeleton)
  assert.ok(stars.attributes.position.count > forged.attributes.position.count + 3000)
  advance(a, { ...show, remote: true, distant: true }, 1)
  assert.ok(!inlay.visible)
  advance(a, show, 1)
  assert.ok(inlay.visible)
  assert.equal(inlay.geometry, stars)
  advance(a, common, 1)
  assert.equal(inlay.geometry, forged)
})

test('A pointed cast curls the smaller fingers while a nova opens the whole hand at different frame rates', (t) => {
  for (const fps of [30, 60, 120]) {
    const a = subject(t)
    const fore = joint(a, 'forefinger'),
      little = joint(a, 'little')
    const p = { cast: 0.61, spell: 1, dwarf: true }
    advance(a, p, fps * 0.4, fps)
    assert.ok(fore.rotation.z < -0.12)
    assert.ok(little.rotation.z > 0.44)
    const fixed = little.quaternion.clone()
    advance(a, { ...p, frozen: true }, 4, fps)
    assert.ok(fixed.equals(little.quaternion))
    advance(a, { ...p, spell: 2 }, fps * 0.4, fps)
    assert.ok(little.rotation.z < -0.12)
    advance(a, {}, fps, fps)
    assert.ok(Math.abs(little.rotation.z - 0.732) < 0.002)
  }
})

test('NPCs keep distinct dialogue poses and proportions while the frost guard uses its own one-draw mesh', (t) => {
  const actors = ['yrsa', 'torven', 'knight'].map((id, i) => subject(t, id, i === 2 ? 'frost' : undefined))
  assert.equal(new Set(actors.map((a) => body(a).geometry)).size, 3)
  assert.ok(npcEyes('torven') < npcEyes('yrsa') - 0.28)
  for (const a of actors) {
    validate(body(a), 34000)
    advance(a, { talking: true, moving: true, velocity: 2.7 })
  }
  assert.notEqual(body(actors[2]).geometry, body(subject(t, 'knight')).geometry)
})

test('The Cantor sweeps the pipe ranks open and turns toward the warned lane during the chord', (t) => {
  const a = subject(t, 'warden', 'cantor')
  const pipe = joint(a, 'fin1'),
    jaw = joint(a, 'jaw')
  validate(body(a), 29000)
  advance(a, { north: { abbey: { phase: 'sing' } } })
  const angle = pipe.rotation.z
  advance(a, { north: { abbey: { phase: 'chord', lane: 2 } } })
  assert.ok(pipe.rotation.z < angle - 0.24)
  assert.ok(jaw.rotation.x > 0.5)
  advance(a, { north: { abbey: { phase: 'sing' } } })
  assert.ok(jaw.rotation.x < 0.18)
})

test('Hadrun shares its geometry, howls before diving, and a late join immediately sees the vulnerable reflection', (t) => {
  const a = subject(t, 'warden', 'hadrun')
  const peer = subject(t, 'warden', 'hadrun')
  const model = body(a)
  const phase = (phase, remaining) => ({ north: { meridian: { phase, remaining } } })
  validate(model, 35000)
  assert.equal(body(peer).geometry, model.geometry)
  assert.notEqual(body(peer).skeleton, model.skeleton)
  const ordinary = model.material
  advance(a, phase('wake', 1))
  assert.ok(joint(a, 'jaw').rotation.x > 0.51)
  advance(a, phase('dive', 9.79), 1)
  assert.ok(model.position.y < -1.6)
  advance(a, phase('dive', 7.9), 1)
  assert.ok(!model.castShadow)
  assert.notEqual(model.material, ordinary)
  assert.equal(body(peer).material, ordinary)
  advance(peer, phase('dive', 7.9), 1)
  assert.equal(body(peer).material, model.material)
  advance(a, phase('surface', 3.3))
  assert.equal(model.material, ordinary)
  assert.ok(model.castShadow)
  assert.ok(Math.abs(model.position.y) < 0.2)
})
