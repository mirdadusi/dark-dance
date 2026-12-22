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
