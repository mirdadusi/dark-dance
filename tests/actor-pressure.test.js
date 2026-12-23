import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { BufferAttribute, BufferGeometry, PlaneGeometry } from 'three'
import { prepareActor } from '../src/render/actors/actors.js'
import { patternCache } from '../src/render/actors/pattern-cache.js'
import { compactSkin, OPEN, LOFT, OVAL } from '../src/render/actors/patch-index.js'
import { finishNow } from '../src/render/slices.js'

function skins(actor) {
  const result = []
  actor.root.traverseVisible(mesh => {
    if (mesh.isSkinnedMesh) result.push(mesh.geometry)
  })
  return result
}
const triangles = list => list.reduce((sum, skin) => sum + skin.index.count / 3, 0)
const vertices = list => list.reduce((sum, skin) => sum + new Set(skin.index.array).size, 0)

test('mobile hero fill shares one shader and cannot spill into a portrait or a companion', t => {
  const mage = finishNow(prepareActor('mage', { reduced: true }))
  t.after(() => mage.dispose())
  const material = params => {
    mage.animate(1, .02, { school: 'storm', ...params })
    const body = mage.root.children[0]
    assert.equal(body.material, mage.root.getObjectByName('mageHead').material)
    return body.material
  }
  const common = material({})
  const lit = material({ heroFill: true })
  assert.notEqual(lit, common)
  assert.equal(lit.customProgramCacheKey(), common.customProgramCacheKey())
  assert.equal(material({ portrait: true, heroFill: true }), common)
  assert.equal(material({ remote: true, heroFill: true }), material({ remote: true }))
  assert.equal(material({ heroFill: true }), lit)
  assert.equal(material({}), common)
})

test('pressure changes the live index, keeps a complete skinned mage and restores the original buffers', () => {
  let constrained = false
  for (const reduced of [true, false]) {
    const actor = finishNow(prepareActor('mage', { reduced, pressure: () => constrained }))
    const other = finishNow(prepareActor('mage', { reduced }))
    try {
      for (const look of [
        {},
        { weapon: 5, armor: 7, darkElf: true, sunMantle: true, forged: { armor: { 7: 3 } } },
        { weapon: 4, armor: 6, dwarf: true, appearance: 'woman', starMantle: true },
      ]) {
        actor.animate(1, .02, look)
        other.animate(1, .02, look)
        const original = skins(actor)
        const rig = actor.root.children.find(mesh => mesh.isSkinnedMesh).skeleton
        const tip = actor.tip.parent
        constrained = true
        actor.animate(2, .02, { ...look, cast: .35, spell: 1 })
        const compact = skins(actor)
        assert.equal(compact.length, original.length)
        assert.ok(compact.length >= 2)
        assert.ok(triangles(compact) < .45 * triangles(original))
        assert.ok(vertices(compact) < .6 * vertices(original))
        assert.equal(actor.tip.parent, tip)
        assert.equal(actor.root.getObjectByName('mageHead').skeleton, rig)
        assert.ok(compact[0].userData.garmentIndices > 0)
        assert.ok(compact[0].userData.garmentIndices < compact[0].index.count)
        for (const [i, view] of compact.entries()) {
          const base = original[i]
          assert.equal(skins(other)[i], base)
          assert.notEqual(view.index, base.index)
          assert.ok(view.index.array.every(v => v < base.attributes.position.count))
          for (const [name, attr] of Object.entries(base.attributes)) assert.equal(view.attributes[name], attr)
        }
        actor.animate(3, .02, look)
        skins(actor).forEach((view, i) => assert.equal(view, compact[i]))
        constrained = false
        actor.animate(4, .02, look)
        skins(actor).forEach((view, i) => assert.equal(view, original[i]))
      }
    } finally {
      actor.dispose()
      other.dispose()
    }
  }
})

test('pressure cuts resident and combat geometry without thinning portraits or already-distant allies', () => {
  for (const [kind, params] of [
    ['mara', {}], ['yrsa', {}], ['torven', {}], ['knight', {}], ['archer', {}],
    ['warden', {}], ['wraith', {}], ['mage', { portrait: true }], ['mage', { remote: true, distant: true }],
  ]) {
    const make = pressure => finishNow(prepareActor(kind, { ...params, reduced: true, pressure }))
    const original = make(), small = make(() => true)
    try {
      const base = skins(original), compact = skins(small)
      if (params.portrait || params.distant) {
        compact.forEach((g, i) => assert.equal(g, base[i]))
      } else {
        assert.ok(triangles(compact) > 0)
        assert.ok(triangles(compact) < .55 * triangles(base), kind)
        assert.ok(vertices(compact) < .7 * vertices(base), kind)
        assert.equal(small.tip.parent.name, original.tip.parent.name)
      }
    } finally {
      small.dispose()
      original.dispose()
    }
  }
})

test('coarse patches retain open boundaries, every loft profile and closed pole fans without crossing patches', () => {
  const source = new BufferGeometry()
  source.setIndex(new BufferAttribute(new Uint32Array(6 * (9 * 7 + 18 * 5 + 6 * 4)), 1))
  const view = compactSkin(source, [9, 7, OPEN, 18, 5, LOFT, 6, 4, OVAL])
  const indices = view.index.array
  assert.ok(indices instanceof Uint32Array)
  for (const corner of [0, 9, 70, 79]) assert.ok(indices.includes(corner))
  for (let row = 0; row <= 5; row++) assert.ok(indices.includes(80 + 18 * row))
  const end = 80 + 18 * 6
  const edges = new Set()
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.subarray(i, i + 3)
    const patch = v => v < 80 ? 1 : v < end ? 2 : 3
    assert.ok(tri.every(v => v < end + 30 && patch(v) === patch(tri[0])))
    assert.equal(new Set(tri).size, 3)
    for (let k = 0; k < 3; k++) edges.add(tri[k] + '-' + tri[(k + 1) % 3])
    if (tri[0] >= end) {
      const rings = Array.from(tri, v => Math.floor((v - end) / 6))
      assert.ok(rings.filter(r => r === 0 || r === 4).length <= 1)
    }
  }
  assert.ok(edges.has('95-80'), 'last loft sector wraps to the first vertex')
})

test('secondary indices count toward the idle pattern budget and share the original lifetime', () => {
  const source = new PlaneGeometry(1, 1, 4, 4)
  const size = Object.values(source.attributes).reduce((n, a) => n + a.array.byteLength, source.index.array.byteLength)
  const cache = patternCache(size + 16)
  cache.set('cloth', source, [4, 4, OPEN])
  const a = {}, b = {}
  cache.attach(a, source)
  cache.attach(b, source)
  cache.display(a, true)
  const compact = a.geometry
  cache.display(b, true)
  assert.equal(compact, b.geometry)
  const disposed = []
  for (const g of [source, compact]) g.addEventListener('dispose', () => disposed.push(g))
  cache.release(a)
  assert.equal(disposed.length, 0)
  cache.display(b, false)
  assert.equal(b.geometry, source)
  cache.release(b)
  assert.equal(cache.has('cloth'), false)
  assert.equal(disposed.length, 2)
  assert.ok(disposed.includes(source) && disposed.includes(compact))
})
