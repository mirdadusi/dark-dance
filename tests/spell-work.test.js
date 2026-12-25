import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { signature } from './spell-work-steps.js'
import { lightning } from '../src/render/spells/sorcery.js'

function samePose(mesh, i, expected) {
  expected.updateMatrix()
  const actual = new T.Matrix4()
  mesh.getMatrixAt(i, actual)
  for (let j = 0; j < 16; j++) {
    assert.ok(Math.abs(actual.elements[j] - expected.matrix.elements[j]) < 1e-6)
  }
}

test('Winter Crown keeps all tilted spikes, timing and full-height bounds at every update rate', () => {
  const { effects, samples } = signature('ice')
  assert.equal(effects.length, 1)
  const [{ obj, life, animate }] = effects
  assert.equal(obj.count, 24)
  assert.equal(life, 1.78)
  assert.equal(obj.material.color.getHex(), 0x7be6ff)
  assert.equal(obj.material.blending, T.NormalBlending)
  assert.equal(obj.material.depthWrite, false)
  assert.equal(obj.material.toneMapped, false)
  assert.equal(obj.instanceMatrix.usage, T.DynamicDrawUsage)
  const expected = new T.Object3D()
  const tip = new T.Vector3()
  for (const rate of [15, 30, 60, 120]) {
    for (let frame = 0; frame < life * rate; frame++) {
      const f = frame / rate / life
      animate(obj, f)
      assert.equal(obj.material.opacity, 0.38 * (1 - f))
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12
        expected.position.copy(samples[i]).sub(obj.position)
        expected.rotation.set(Math.sin(a) * 0.48, 0.5, -Math.cos(a) * 0.48)
        expected.scale.set(0.38, Math.min(1, f * 7) * 2.1 * (1 - f * f), 0.32)
        samePose(obj, i, expected)
        for (const y of [-1, 1]) {
          tip.set(0, y, 0).applyMatrix4(expected.matrix)
          assert.ok(obj.boundingSphere.containsPoint(tip))
        }
      }
    }
  }
})

test('Winter Crown keeps a faceted cyan tint while two layers retain the mage underneath', () => {
  const [{ obj, animate }] = signature('ice').effects
  const { position, color } = obj.geometry.attributes
  assert.equal(color.count, position.count)
  const tips = new Set()
  for (let i = 0; i < color.count; i++) {
    const light = color.getX(i)
    assert.ok(light > 0 && light <= 1)
    assert.equal(light, color.getY(i))
    assert.equal(light, color.getZ(i))
    if (position.getY(i) === 1) tips.add(light)
  }
  assert.equal(tips.size, 4)
  for (const f of [0, 0.11, 0.5, 0.95, 1]) {
    animate(obj, f)
    assert.equal(obj.material.blending, T.NormalBlending)
    assert.ok((1 - obj.material.opacity) ** 2 >= 0.38)
  }
  assert.equal(obj.material.opacity, 0)
})

test('The time dial retains 24 fixed hands in one draw and an independently scaled ring', () => {
  const [{ obj, life, animate }] = signature('time').effects
  assert.equal(life, 3)
  assert.equal(obj.children.length, 2)
  const [ring, hands] = obj.children
  assert.equal(ring.scale.x, 5.5 * 0.74)
  assert.equal(hands.count, 24)
  const expected = new T.Object3D()
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12
    expected.rotation.y = a
    expected.position.set(Math.sin(a) * 5.5 * 0.66, 0, Math.cos(a) * 5.5 * 0.66)
    expected.scale.set(i % 2 ? 1 : 2.5, 1, i % 2 ? 1 : 1.75)
    samePose(hands, i, expected)
  }
  for (const f of [0, 0.1, 0.5, 0.99]) {
    animate(obj, f)
    assert.equal(obj.rotation.y, -f * 2.7)
    assert.equal(obj.scale.x, Math.min(1, f * 6))
    for (const child of obj.children) assert.equal(child.material.opacity, 1 - f * f)
  }
  assert.equal(hands.instanceMatrix.version, 0)
})

test('Simultaneous ice and clock signatures own their instance data without retiring shared geometry', t => {
  for (const school of ['ice', 'time']) {
    const pick = group => school === 'time' ? group.children[1] : group
    const [{ obj, animate }] = signature(school).effects
    const a = pick(obj)
    const b = pick(signature(school, 80, 31, 4).effects[0].obj)
    assert.ok(a.isInstancedMesh && b.isInstancedMesh)
    assert.notEqual(a.instanceMatrix, b.instanceMatrix)
    assert.notEqual(a.material, b.material)
    assert.equal(a.geometry, b.geometry)
    assert.ok(a.material.vertexColors)
    if (school === 'time') assert.ok(a.geometry.attributes.color.array.every(value => value === 1))
    assert.ok(!a.userData.ownGeometry)
    const initial = b.instanceMatrix.array.slice()
    animate(obj, 0.54)
    let disposed = 0
    a.addEventListener('dispose', () => disposed++)
    a.material.addEventListener('dispose', () => disposed++)
    const shared = t.mock.method(a.geometry, 'dispose')
    obj.traverse(o => {
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
      if (o.userData.ownGeometry) o.geometry.dispose()
    })
    assert.equal(disposed, 2)
    assert.equal(shared.mock.callCount(), 0)
    assert.deepEqual(b.instanceMatrix.array, initial)
    assert.equal(b.material.opacity, school === 'ice' ? 0.38 : 1)
  }
})

test('Consecutive storm strikes preserve branch counts, use independent storage and avoid per-point vector clones', t => {
  const clone = t.mock.method(T.Vector3.prototype, 'clone')
  for (const detail of [false, true]) {
    const first = lightning(4.5, 0xbc74ff, detail)
    const count = detail ? 6 : 3
    assert.equal(first.geometry.attributes.position.count, 2 * count * (65 + count * 17))
    assert.equal(first.geometry.index.count, 6 * count * (64 + count * 16))
    const copy = first.geometry.attributes.position.array.slice()
    const second = lightning(7, 0x3866ff, detail)
    assert.notEqual(first.geometry, second.geometry)
    assert.deepEqual(first.geometry.attributes.position.array, copy)
    assert.equal(first.userData.ownGeometry, true)
  }
  // Every Three mesh clones its own up vector, independently of the strike.
  for (const call of clone.mock.calls) assert.equal(call.this, T.Object3D.DEFAULT_UP)
})

test('Packed sprays keep the original ballistic path, opacity and lifetime even across overlapping bursts', async () => {
  const { createSpray } = await import('../src/render/spells/spray.js')
  const map = new T.Texture(), active = []
  let index = 0
  const rand = () => (++index % 17) / 17
  const effect = (obj, where, life, animate) => active.push({ obj, where, life, animate })
  const spray = createSpray(effect, map, rand)
  const point = new T.Vector3(5, 1, 7)
  const radius = 4.2
  spray(point, 0x11aaff, 90, radius, 0.8)
  spray(point, 0x114422, 13, 0.91)
  const [{ obj, life, animate }, other] = active
  assert.equal(life, 0.8)
  assert.equal(other.life, 0.58)
  assert.equal(obj.material.map, map)
  assert.ok(obj.userData.ownGeometry)
  const pos = obj.geometry.attributes.position
  assert.equal(pos.usage, T.DynamicDrawUsage)
  for (const f of [0, 0.25, 0.5, 0.875, 0.99]) {
    animate(obj, f)
    index = 0
    const expected = new Float32Array(90 * 3)
    for (let j = 0; j < expected.length; j += 3) {
      const a = rand() * (2 * Math.PI)
      const d = 0.18 + rand() * 0.82
      expected[j] = Math.cos(a) * radius * d * f
      expected[j + 1] = (0.2 + rand() * radius) * f - 1.6 * f * f
      expected[j + 2] = Math.sin(a) * radius * d * f
    }
    assert.deepEqual(pos.array, expected)
    assert.equal(obj.material.opacity, 1 - f)
    assert.equal(other.obj.geometry.attributes.position.version, 0)
  }
})
