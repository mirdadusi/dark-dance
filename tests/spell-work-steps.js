import assert from 'node:assert/strict'
import * as T from 'three'
import { ritualFX } from '../src/render/spells/ritual-fx.js'

export function signature(school, x = 25, z = -139, radius = 5.5) {
  const effects = [], samples = []
  const ritual = ritualFX({
    effect(obj, pos, life, animate) {
      obj.position.copy(pos)
      effects.push({ obj, life, animate })
    },
    flat: (g, color) => new T.Mesh(g, new T.MeshBasicMaterial({ color })),
    at(u, v, height) {
      const point = new T.Vector3(u, Math.sin(u) + v * 0.21 + height, v)
      if (height === 0.45) samples.push(point)
      return point
    },
    pulse() {},
    spray() {},
  })
  ritual({ type: 'signature', school, x, z, radius }, null, 0)
  return { effects, samples }
}

export const spellWorkSteps = {
  'a confirmed ice signature crossing uneven terrain'(c) {
    Object.assign(c, signature('ice'))
  },
  'its 24 spikes rise together'(c) {
    for (const { animate, obj } of c.effects) animate(obj, 0.25)
  },
  'overlapping ice blends with the scene and the time dial still adds light'(c) {
    const { material } = c.effects[0].obj
    assert.equal(material.blending, T.NormalBlending)
    assert.ok(material.transparent && !material.depthWrite)
    assert.ok(material.opacity > 0 && (1 - material.opacity) ** 2 >= 0.38)
    const dial = signature('time').effects[0].obj
    assert.equal(dial.children[1].material.blending, T.AdditiveBlending)
  },
  'one instanced draw keeps all 24 original ground heights and the same expiry'(c) {
    assert.equal(c.effects.length, 1)
    const [{ obj, life }] = c.effects
    assert.equal(life, 1.78)
    assert.equal(obj.isInstancedMesh, true)
    assert.equal(obj.count, 24)
    assert.equal(c.samples.length, 24)
    const m = new T.Matrix4(), position = new T.Vector3()
    for (const [i, sample] of c.samples.entries()) {
      obj.getMatrixAt(i, m)
      position.setFromMatrixPosition(m).add(obj.position)
      assert.ok(position.distanceTo(sample) < 1e-6)
    }
  },
}
