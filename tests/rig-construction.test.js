import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { fadedActorSample, prepareActor } from '../src/render/actors/actors.js'
import { MeshBuffer } from '../src/render/actors/mesh-buffer.js'
import { quadruped } from '../src/render/actors/quadruped.js'
import { shelterSteps } from '../src/render/actors/contact-shadow.js'
import { finishNow } from '../src/render/slices.js'
import { rigWorkSteps } from './rig-work-steps.js'

test('A foreground Hadrun finishes the suspended creature’s cold build', () => {
  const c = {}
  for (const step of Object.values(rigWorkSteps)) step(c)
})

test('Closing the first hound preserves another owner and closing both allows a clean restart', () => {
  fadedActorSample().geometry.dispose()
  const make = () => prepareActor('wraith', { variant: 'hound' })
  for (const finish of [false, true]) {
    const a = make(), b = make()
    assert.equal(a.next().done, false)
    assert.equal(b.next().done, false)
    a.return()
    if (!finish) {
      b.return()
      continue
    }
    const first = finishNow(b), other = finishNow(make())
    try {
      const left = first.root.children[0], right = other.root.children[0]
      assert.equal(left.geometry, right.geometry)
      assert.equal(left.geometry.attributes.position.count, 7863)
      assert.notEqual(left.skeleton, right.skeleton)
    } finally {
      first.dispose()
      other.dispose()
    }
  }
})

test('A failed skin reaches both owners and an older owner cannot discard a retry', () => {
  let started = 0, closed = 0
  const failure = new Error('Interrupted build')
  function* build() {
    started++
    try {
      yield
      yield
      throw failure
    } finally {
      closed++
    }
  }
  const make = () => quadruped(MeshBuffer, undefined, build)
  const first = make(), second = make()
  first.next()
  second.next()
  assert.equal(started, 1)
  assert.throws(() => second.next(), (err) => err === failure)
  const retry = make()
  retry.next()
  assert.throws(() => first.next(), (err) => err === failure)
  const joined = make()
  joined.next()
  assert.equal(started, 2)
  retry.return()
  assert.equal(closed, 1)
  joined.return()
  assert.equal(closed, 2)
})

test('Large skin normals and the contact bake can yield without publishing incomplete attributes', () => {
  const source = new T.SphereGeometry(1, 150, 100)
  const mesh = new MeshBuffer()
  mesh.vertexCount = source.attributes.position.count
  mesh.indexCount = source.index.count
  mesh.reserve(0)
  mesh.xyz.set(source.attributes.position.array)
  mesh.indices.set(source.index.array)
  const work = mesh.stageGeometry()
  let next, slices = 0
  while (!(next = work.next()).done) {
    assert.equal(next.value, undefined)
    slices++
  }
  assert.ok(slices > 10, 'large bakes need smaller steps than four full-volume passes')
  const geometry = next.value
  source.computeVertexNormals()
  assert.deepEqual(geometry.attributes.normal.array, source.attributes.normal.array)
  const expected = geometry.attributes.shelter.array
  const deferred = shelterSteps(source)
  for (let i = 0; i < 5; i++) assert.equal(deferred.next().done, false)
  deferred.return()
  const fresh = new T.BoxGeometry(1, 3, 5, 65, 64, 32)
  finishNow(shelterSteps(fresh))
  finishNow(shelterSteps(source))
  assert.deepEqual(source.attributes.shelter.array, expected)
})
