import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_LEVEL } from '../src/core/ascent.js'
import { cueFor, monster, monsterLooks, rankAt, troops } from './monster-render-cases.js'

const ultra = { mobile: false, quality: 2, characters: 'auto' }
const forced = { mobile: true, quality: 0.6, characters: 'full' }
const body = actor => actor.root.children[0]

test('all levels select the expected field and boss rigs, with no silent rank fallback', () => {
  for (const kind of [...troops, 'warden']) {
    let previous, rank
    for (let level = 1; level <= MAX_LEVEL; ++level) {
      const expected = kind === 'warden' ? 3 : level < 3 ? 0 : level < 6 ? 1 : 2
      const next = rankAt(kind, level)
      assert.equal(next, expected)
      const actor = monster({ kind, rank: next, level }, ultra)
      const geometry = body(actor).geometry
      if (previous) assert.equal(previous === geometry, next === rank, kind + ' at level ' + level)
      previous = geometry
      rank = next
      actor.dispose()
    }
  }
})

function checkGeometry(mesh, label) {
  const { index, attributes } = mesh.geometry
  const { position, skinWeight, skinIndex } = attributes
  assert.ok(index.count > 0 && index.count % 3 === 0, label)
  assert.ok(index.array.every(i => i < position.count), label)
  assert.ok(skinIndex.array.every(j => j < mesh.skeleton.bones.length), label)
  for (const attr of Object.values(attributes)) {
    assert.equal(attr.count, position.count, label)
    const a = attr.array
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(label + ' invalid vertex')
  }
  const weights = skinWeight.array
  for (let i = 0; i < weights.length; i += 4) {
    const total = weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3]
    if (Math.abs(total - 1) > 1e-5) assert.fail(label + ' invalid skin weights')
  }
}

function pose(actor, look) {
  const cue = cueFor(look)
  const mesh = body(actor)
  let t = 0
  for (const params of [
    { moving: true, velocity: 3.2 }, { cast: 1 }, { cast: 0.35 }, { cast: 0 },
    { hit: 0.8, hitAngle: 1.2 }, { frozen: true }, { dead: true },
  ]) {
    for (const dt of [0.016, 0.033, 0.067]) {
      t += dt
      actor.animate(t, dt, { alert: true, ...cue, ...params })
    }
    actor.root.updateMatrixWorld(true)
    mesh.skeleton.update()
    assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite), look.label)
    assert.ok(actor.tip.matrixWorld.elements.every(Number.isFinite), look.label)
  }
}

test('monster outfits retain valid skinning and animation through mobile pressure and Ultra', t => {
  const counts = [0, 0, 0]
  const seen = new WeakSet()
  const check = (actor, look, tier) => {
    actor.root.traverseVisible(mesh => {
      if (!mesh.isSkinnedMesh) return
      if (!seen.has(mesh.geometry)) {
        checkGeometry(mesh, look.label)
        seen.add(mesh.geometry)
      }
      counts[tier] += mesh.geometry.index.count / 3
    })
  }
  const looks = [...monsterLooks()]
  for (const look of looks) {
    const settings = { mobile: true, quality: 0.75, characters: 'auto' }
    const full = monster(look, ultra)
    const explicit = monster(look, forced)
    const low = monster(look, settings)
    try {
      const original = body(low).geometry
      const high = body(full).geometry
      assert.equal(full.tip.parent.name, low.tip.parent.name, look.label)
      assert.equal(body(explicit).geometry, high, look.label)
      check(full, look, 0)
      check(low, look, 1)
      settings.quality = 0.6
      low.animate(0, 0.02)
      check(low, look, 2)
      const small = body(low).geometry
      assert.ok(small.index.count <= original.index.count && original.index.count <= high.index.count, look.label)
      assert.equal(body(full).geometry, high, look.label)
      settings.quality = 0.75
      low.animate(0, 0.02)
      assert.equal(body(low).geometry, original, look.label)
      settings.quality = 0.6
      pose(full, look)
      pose(low, look)
    } finally {
      explicit.dispose()
      full.dispose()
      low.dispose()
    }
  }
  t.diagnostic(looks.length + ' looks, total triangles across samples for Ultra, Low, stressed Low: ' + counts.join(', '))
})
