import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { prepareActor } from '../src/render/actors/actors.js'
import { approachingActor } from '../src/render/actors/approach.js'
import { finishNow } from '../src/render/slices.js'

test('a distant rig yields over frames, urgent combat reuses its work and a session change cancels it', () => {
  let time = 0, builds = 0, releases = 0
  const queue = approachingActor(1, () => time++)
  function* build() {
    try {
      builds++
      yield
      yield
      return 'ready'
    } finally {
      releases++
    }
  }
  queue.begin()
  assert.equal(queue.prepare('a', build, false), undefined)
  assert.equal(queue.prepare('b', build, false), undefined)
  queue.end()
  queue.begin()
  assert.equal(queue.prepare('b', build, false), undefined)
  assert.equal(queue.prepare('a', build, true), 'ready')
  assert.equal(builds, 1)
  assert.equal(queue.prepare('b', build, false), undefined)
  queue.end()
  queue.begin()
  queue.end()
  assert.equal(releases, 2)
  queue.begin()
  queue.prepare('c', build, false)
  queue.clear()
  assert.equal(releases, 3)
})

test('mobile outfits reduce triangles while preserving rig, weapon, face and full-detail cache', () => {
  for (const kind of ['mage', 'knight', 'wraith', 'archer', 'warden', 'mara']) {
    const make = reduced => finishNow(prepareActor(kind, { reduced, armor: 4, weapon: 3, darkElf: true }))
    const full = make(false), low = make(true), repeated = make(false)
    const body = actor => actor.root.children.find(n => n.isSkinnedMesh)
    try {
      const a = body(full), b = body(low)
      assert.equal(a.geometry, body(repeated).geometry)
      assert.ok(b.geometry.index.count < a.geometry.index.count, kind)
      assert.deepEqual(b.skeleton.bones.map(b => b.name), a.skeleton.bones.map(b => b.name))
      for (const attr of Object.values(b.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
      const n = b.geometry.attributes.position.count
      assert.ok(b.geometry.index.array.every(i => i < n))
      assert.equal(low.tip.parent.name, full.tip.parent.name)
      if (kind === 'mage') {
        assert.equal(a.getObjectByName('mageHead').geometry, b.getObjectByName('mageHead').geometry)
        const geometry = b.geometry
        low.animate(1, 0.02, { armor: 1, weapon: 1 })
        low.animate(2, 0.02, { armor: 4, weapon: 3, darkElf: true })
        assert.equal(b.geometry, geometry)
      }
    } finally {
      for (const actor of [full, low, repeated]) actor.dispose()
    }
  }
})

test('all distant arrivals share a deadline including time between calls', () => {
  let clock = 0, builds = 0
  const queue = approachingActor(1, () => clock)
  function* build() { return ++builds }
  queue.begin()
  assert.equal(queue.prepare('a', build), 1)
  clock = .7
  assert.equal(queue.prepare('b', build), 2)
  clock = 1
  assert.equal(queue.prepare('c', build), undefined)
  assert.equal(queue.prepare('danger', build, true), 3)
  queue.end()
  queue.begin()
  assert.equal(queue.prepare('c', build), 4)
  queue.end()
})

test('one moving mage writes each solved leg and finger rotation just once', () => {
  const actor = finishNow(prepareActor('mage'))
  const bones = actor.root.children[0].skeleton.bones
  const counts = {}
  function track(name, object, key) {
    const target = bones.find(b => b.name === name)[object]
    const original = target[key]
    counts[name] = 0
    target[key] = function (...args) {
      counts[name]++
      return original.apply(this, args)
    }
  }
  try {
    // Finish the interrupted-pose blend before counting solver writes.
    actor.animate(.9, .1, { moving: true, velocity: 3, spell: 4, cast: .7 })
    track('leg1', 'rotation', 'setFromQuaternion')
    track('knee1', 'rotation', 'setFromQuaternion')
    track('forefinger', 'quaternion', 'setFromEuler')
    track('thumb', 'quaternion', 'setFromEuler')
    actor.animate(1, 1 / 30, { moving: true, velocity: 3, spell: 4, cast: .55 })
    assert.deepEqual(counts, { leg1: 1, knee1: 1, forefinger: 1, thumb: 1 })
  } finally { actor.dispose() }
})

test('the actor skin shader reads all three possible joint influences and skips the padding', async () => {
  const { actorSkinBase } = await import('../src/render/actors/surface-detail.js')
  const sources = [...actorSkinBase.matchAll(/getBoneMatrix\( skinIndex\.(\w) \)/g)].map(m => m[1])
  assert.deepEqual(sources, ['x', 'y', 'z'])
  for (const [kind, opts] of [['mage', { weapon: 4, armor: 4 }], ['archer'], ['warden', { variant: 'hadrun' }]]) {
    const actor = finishNow(prepareActor(kind, opts))
    try {
      actor.root.traverse(node => {
        if (!node.isSkinnedMesh) return
        const weights = node.geometry.getAttribute('skinWeight')
        for (let i = 0; i < weights.count; i++) assert.equal(weights.getW(i), 0)
      })
    } finally { actor.dispose() }
  }
})
