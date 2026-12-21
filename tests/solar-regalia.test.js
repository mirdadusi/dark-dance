import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { prepareVisages } from '../src/render/actors/visages.js'

const creature = (variant) =>
  createActor(variant === 'hound' ? 'wraith' : 'warden', null, null, null, null, null, null, null, 0, variant)
const body = (actor) => actor.root.children[0]
const bone = (actor, key) => body(actor).skeleton.getBoneByName(key)
function advance(actor, seconds, params, fps = 60) {
  for (let i = 1; i <= seconds * fps; i++) actor.animate(i / fps, 1 / fps, params)
  actor.root.updateMatrixWorld()
  assert.ok(body(actor).skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
}
function validate(mesh, budget) {
  const { geometry: g, skeleton: s } = mesh
  const { position, skinWeight, skinIndex } = g.attributes
  assert.ok(position.count > 0 && position.count < budget)
  assert.ok(Object.values(g.attributes).every((a) => a.array.every(Number.isFinite)))
  assert.ok(g.index.array.every((j) => j < position.count))
  assert.ok(skinIndex.array.every((j) => j < s.bones.length))
  assert.ok(skinWeight.array.every((w) => w >= -1e-6 && w <= 1.000001))
  for (let i = 0; i < position.count; i++) {
    const w = skinWeight
    assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-6)
  }
}

test('Both lineages switch between battle, inspection and distant models without changing the armor or losing the face atlas', async () => {
  assert.equal(await prepareVisages(), false) // Node has no image decoder
  const a = createActor('mage')
  const m = body(a),
    head = m.getObjectByName('mageHead')
  const original = m.geometry
  const distinct = new Set()
  for (const appearance of ['woman', 'man'])
    for (const portrait of [true, false]) {
      const p = { appearance, portrait, darkElf: true }
      a.animate(1, 0.03, p)
      assert.equal(m.geometry, original)
      validate(head, portrait ? 65535 : 15500)
      const elf = head.geometry
      distinct.add(elf)
      const { finish: f, position } = elf.attributes
      let peaks = 0,
        pigments = 0
      const u = appearance === 'woman' ? 1 : 1.5
      for (let i = 0; i < f.count; i++) {
        if (f.getZ(i) > 1) {
          assert.ok(f.getZ(i) > u && f.getZ(i) < u + 0.5 && f.getW(i) >= 0 && f.getW(i) <= 1)
          pigments++
        }
        if (position.getY(i) > 2.02 && Math.abs(position.getX(i)) > 0.25) peaks++
      }
      assert.ok(peaks > 0 && pigments > 2000)
      a.animate(1, 0.03, { ...p, darkElf: false })
      assert.notEqual(head.geometry, elf)
      assert.ok(!head.geometry.attributes.finish.array.some((x, i) => i % 4 === 2 && x > 1))
      a.animate(1, 0.03, { ...p, portrait: false, remote: true, distant: true })
      validate(m, 1500)
      assert.equal(head.visible, false)
      const distant = m.geometry
      a.animate(1, 0.03, { ...p, darkElf: false, portrait: false, remote: true, distant: true })
      assert.notEqual(m.geometry, distant)
      a.animate(1, 0.03, p)
      assert.ok(head.visible)
      assert.equal(head.geometry, elf)
      assert.equal(m.geometry, original)
    }
  assert.equal(distinct.size, 4)
  a.dispose()
})

test('The Second Sun mantle shares the moving forge rig, hides at distance and restores the original fittings on unequip', () => {
  const a = createActor('mage')
  const p = { armor: 5, weapon: 4, forged: { armor: { 5: 3 }, weapon: { 4: 4 } } }
  a.animate(1, 0.03, p)
  const m = body(a),
    inlay = m.getObjectByName('forgeInlay')
  const before = inlay.geometry
  a.animate(1, 0.03, { ...p, sunMantle: true })
  const mantle = inlay.geometry
  assert.equal(m.skeleton, inlay.skeleton)
  validate(inlay, 33000)
  assert.ok(mantle.attributes.position.count > before.attributes.position.count + 1000)
  a.animate(1, 0.03, { ...p, sunMantle: true, remote: true, distant: true })
  assert.equal(inlay.visible, false)
  a.animate(1, 0.03, { ...p, sunMantle: true, remote: true })
  assert.ok(inlay.visible)
  assert.equal(inlay.geometry, mantle)
  a.animate(1, 0.03, p)
  assert.equal(inlay.geometry, before)
  a.dispose()
})

test('Mirror hounds share a single body and move independently on four paws, holding a bite when frozen', () => {
  const a = creature('hound'),
    other = creature('hound')
  validate(body(a), 8000)
  assert.equal(body(a).geometry, body(other).geometry)
  assert.notEqual(body(a).skeleton, body(other).skeleton)
  const paws = body(a).skeleton.bones.filter((b) => b.name.includes('Paw'))
  assert.equal(paws.length, 4)
  const height = paws.map(() => []),
    v = new Vector3()
  for (let i = 1; i <= 120; i++) {
    a.animate(i / 60, 1 / 60, { moving: true, velocity: 3.5 })
    paws.forEach((b, j) => height[j].push(b.getWorldPosition(v).y))
  }
  for (const y of height) {
    assert.ok(Math.min(...y) > 0.085 && Math.max(...y) > 0.34)
    assert.ok(y.filter((h) => h < 0.125).length > 20)
  }
  advance(a, 0.3, { cast: 0.5 })
  const jaw = bone(a, 'jaw'),
    brush = bone(a, 'brush')
  assert.ok(jaw.rotation.x > 0.6)
  const swipe = brush.rotation.y
  advance(a, 0.6, { frozen: true })
  assert.equal(brush.rotation.y, swipe)
  assert.ok(jaw.rotation.x > 0.6)
  advance(a, 0.6, {})
  assert.ok(jaw.rotation.x < 0.15)
  advance(a, 1, { dead: true })
  const fallen = brush.matrixWorld.clone()
  advance(a, 0.5, { dead: true })
  assert.ok(brush.matrixWorld.equals(fallen))
  a.dispose()
  other.dispose()
})

test('The Many-Faced One unfolds mirror blades with an echo and Azra splits her crown on inversion', () => {
  const azra = creature('azra'),
    kiln = creature('kiln')
  assert.notEqual(body(azra).geometry, body(kiln).geometry)
  for (const a of [azra, kiln]) {
    validate(body(a), 65535)
    advance(a, 1, {})
    const hinge = bone(a, 'fin1')
    const before = hinge.rotation.z
    advance(a, 1, { sun: a === azra ? { open: 14 } : { echo: 0.54 } })
    assert.ok(hinge.rotation.z < before - 0.12)
    advance(a, 0.5, { cast: 0.68, sun: a === azra ? { turn: 0.7 } : { echo: 1.2 } })
    advance(a, 0.5, { hit: 0.4, hitAngle: 1.5 })
    advance(a, 1, { dead: true })
    a.dispose()
  }
})

test('The glassmaker, guide and lenskeeper carry separate tools and their own animated dialogue faces', () => {
  const outfits = new Set()
  for (const name of ['iven', 'nima', 'sada']) {
    const a = createActor(name)
    validate(body(a), 30000)
    outfits.add(body(a).geometry)
    let opening = 0
    for (let i = 1; i <= 60; i++) {
      a.animate(i / 60, 1 / 60, { talking: true, gaze: 0.6 })
      opening = Math.max(opening, bone(a, 'jaw').rotation.x)
    }
    assert.ok(opening > 0.065)
    a.dispose()
  }
  assert.equal(outfits.size, 3)
})

test('A spell extends the leading shoulder then eases both sockets back at different frame rates', () => {
  for (const fps of [30, 60, 120]) {
    const a = createActor('mage')
    const p = { appearance: 'woman', darkElf: true, spell: 1 }
    const lead = bone(a, 'arm1'),
      other = bone(a, 'arm-1')
    const rest = lead.position.z
    advance(a, 0.4, { ...p, cast: 0.73 }, fps)
    assert.ok(lead.position.z > rest + 0.04)
    assert.ok(lead.position.z > other.position.z + 0.04)
    advance(a, 1, p, fps)
    assert.ok(Math.abs(lead.position.z - rest) < 0.003)
    a.dispose()
  }
})
