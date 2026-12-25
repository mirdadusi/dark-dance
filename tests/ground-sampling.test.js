import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, PlaneGeometry, Vector3 } from 'three'
import { actorDestination } from '../src/render/ground-sampling.js'
import { surfaceCurrent } from '../src/render/world/cascade.js'
import { height, river } from '../src/world/terrain.js'
import { CASTLES, interiorAt } from '../src/world/places.js'
import { airLift } from '../src/expeditions/avara/avara-plan.js'

test('only an exact match to the camera target reuses its ground height', () => {
  const out = new Vector3()
  const samples = []
  const sample = (x, z) => {
    samples.push([x, z])
    return 2
  }
  for (const [x, z, y] of [[1, 0, 0], [1 + Number.EPSILON, 0, 2], [1, 0.00001, 2], [1, 0, 0]]) {
    const position = Object.freeze({ x, z })
    assert.equal(actorDestination(out, position, {}, 1, 0, 0, sample), out)
    assert.deepEqual(out.toArray(), [x, y, z])
  }
  assert.deepEqual(samples, [[1 + Number.EPSILON, 0], [1, 0.00001]])
})

test('water floors, underground actors and wind lift stay independent of the camera', () => {
  const out = new Vector3()
  for (const [actor, x, y] of [
    [{}, 0, -0.73],
    [{ kind: 'wraith' }, 0, -0.43],
    [{}, CASTLES[0].cx, -2],
    [{ kind: 'knight' }, CASTLES[0].cx, -2],
    [{ gust: -3 }, 0, -0.73 + 22],
    [{ gust: 3 }, 0, -0.73 + 22],
    [{ leap: 5, hp: 100 }, 0, -0.73],
  ]) {
    actorDestination(out, { x, z: 5 }, actor, x, 5, -2)
    assert.deepEqual(out.toArray(), [x, y, 5])
  }
})

test('actual terrain and smoothed actor transforms match the original placement calculation', () => {
  const out = new Vector3()
  const here = new Vector3(), expected = new Vector3()
  for (const [x, z] of [[0, 0], [river(32), 32], [-24.2, 9.35], [CASTLES[0].cx, -8]]) {
    for (const actor of [{}, { kind: 'knight' }, { gust: 2 }]) {
      const base = height(x, z)
      const floor = interiorAt(x) < 0 ? Math.max(actor.kind ? -0.43 : -0.73, base) : base
      const prior = new Vector3(x, floor + airLift(actor), z)
      for (const cx of [x, x - 0.025]) {
        actorDestination(out, { x, z }, actor, cx, z, height(cx, z))
        assert.deepEqual(out, prior)
        const weight = 1 - Math.exp(-21 / 60)
        here.lerp(out, weight)
        expected.lerp(prior, weight)
        assert.deepEqual(here, expected)
      }
    }
  }
})

test('foot ripples use raw ground depth and keep the original pulse interval and spacing', () => {
  const floor = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2).translate(0, -1, 0))
  const current = surfaceCurrent(null, { value: 0 }, { value: null }, {})
  current.mesh(floor)
  const water = floor.children[0]
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  water.material.onBeforeCompile(shader)
  const steps = shader.uniforms.wake.value
  const x = river(32)
  assert.ok(height(x, 32) < -0.4)
  current.disturb(x, 32, 1, 0)
  assert.ok(steps.every(v => v.z < 0))
  current.disturb(x, 32, 1, -0.4)
  current.disturb(x + 1, 32, 1.1, -1)
  current.disturb(x + 0.1, 32, 1.3, -1)
  assert.deepEqual(steps[1].toArray(), [x, 32, 1])
  assert.equal(steps[2].z, -10)
  current.disturb(x + 1, 32, 1.4, -1)
  assert.deepEqual(steps[2].toArray(), [x + 1, 32, 1.4])
  current.disturb(x, 32, 2)
  assert.deepEqual(steps[3].toArray(), [x, 32, 2])
  for (const mesh of [water, floor]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
