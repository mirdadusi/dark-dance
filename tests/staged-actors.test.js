import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor, prepareActor, stageResident } from '../src/render/actors/actors.js'
import { finishNow } from '../src/render/slices.js'

test('cold mage preparation shares complete buffers with the portrait, never partially built geometry', (t) => {
  const job = prepareActor('mage')
  let slices = 0
  let step = job.next()
  while (!step.done) {
    assert.equal(step.value, undefined)
    slices++
    step = job.next()
  }
  assert.ok(slices > 10)
  const mage = step.value
  const portrait = createActor('mage')
  t.after(() => {
    mage.dispose()
    portrait.dispose()
  })
  for (const part of [(actor) => actor.root.children[0], (actor) => actor.root.getObjectByName('mageHead')]) {
    const mesh = part(mage)
    assert.equal(mesh.geometry, part(portrait).geometry)
    assert.notEqual(mesh.skeleton, part(portrait).skeleton)
    const { position, normal, skinIndex } = mesh.geometry.attributes
    assert.ok(position.count > 1000)
    assert.equal(position.count, normal.count)
    assert.equal(position.count, skinIndex.count)
    assert.ok(mesh.geometry.index.array.every((i) => i < position.count))
    assert.ok(normal.array.every(Number.isFinite))
  }
})

test('interleaved facial row and mesh jobs keep resident buffers separate and reuse a completed suit', (t) => {
  const first = stageResident('miren')
  const second = stageResident('perrin')
  for (let i = 0; i < 9; i++) {
    assert.equal(first.next().done, false)
    assert.equal(second.next().done, false)
  }
  first.return()
  const portrait = createActor('perrin')
  const resident = finishNow(second)
  const other = finishNow(stageResident('miren'))
  t.after(() => {
    portrait.dispose()
    resident.dispose()
    other.dispose()
  })
  const geometry = (a) => a.root.children[0].geometry
  assert.equal(geometry(resident), geometry(portrait))
  assert.notEqual(geometry(other), geometry(resident))
})

test('a returning mage stages the exact gear, inlays and face before the first live pose', (t) => {
  const look = {
    weapon: 7, armor: 7, appearance: 'woman', darkElf: true, school: 'ember',
    forged: { armor: { 7: 3 }, weapon: { 7: 5 } }, eirnQuest: 6, sunMantle: true, starMantle: true,
  }
  const starter = createActor('mage')
  t.after(() => starter.dispose())
  const parts = (actor) => [
    actor.root.children[0].geometry,
    actor.root.getObjectByName('mageHead').geometry,
    actor.root.getObjectByName('forgeInlay')?.geometry,
  ]
  const initial = parts(starter)
  const job = prepareActor('mage', look, starter)
  let steps = 0, step
  while (!(step = job.next()).done) {
    steps++
    for (const [i, g] of parts(starter).entries()) assert.equal(g, initial[i])
  }
  assert.ok(steps > 12)
  assert.equal(step.value, starter)
  const ready = parts(starter)
  for (const [i, g] of ready.entries()) {
    assert.ok(g && g !== initial[i])
    assert.equal(g.attributes.normal.count, g.attributes.position.count)
  }
  starter.animate(1, 1 / 60, look)
  const other = createActor('mage')
  t.after(() => other.dispose())
  other.animate(1, 1 / 60, look)
  for (const actor of [starter, other])
    for (const [i, g] of parts(actor).entries()) assert.equal(g, ready[i])
})

test('cancelling while building a new look leaves the old one intact, then a different remote can finish', (t) => {
  const starter = createActor('mage')
  t.after(() => starter.dispose())
  const initial = starter.root.children[0].geometry
  const job = prepareActor('mage', { weapon: 6, armor: 6, dwarf: true }, starter)
  for (let i = 0; i < 10; i++) assert.ok(!job.next().done)
  job.return()
  assert.equal(starter.root.children[0].geometry, initial)
  const look = { weapon: 3, armor: 5, dwarf: true, appearance: 'woman', distant: true, remote: true }
  const remote = finishNow(prepareActor('mage', look))
  t.after(() => remote.dispose())
  assert.equal(remote.root.getObjectByName('mageHead').visible, false)
  const ready = remote.root.children[0].geometry
  assert.notEqual(ready, initial)
  remote.animate(1, 1 / 60, look)
  assert.equal(remote.root.children[0].geometry, ready)
})

test('the first encounter stages its exact rank and crypt armor through the shared outfit path', (t) => {
  for (const [kind, params] of [['archer', { rank: 2 }], ['warden', { dungeon: 0, wing: 1 }]]) {
    const job = prepareActor(kind, params)
    let steps = 0, next
    while (!(next = job.next()).done) steps++
    const actor = next.value
    const direct = createActor(kind, undefined, undefined, params.dungeon, params.wing,
      undefined, undefined, undefined, params.rank)
    t.after(() => {
      actor.dispose()
      direct.dispose()
    })
    assert.ok(steps > 4)
    assert.equal(actor.root.children[0].geometry === direct.root.children[0].geometry, true)
  }
})
