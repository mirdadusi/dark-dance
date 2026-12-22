import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Matrix4, Line3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { duelEffects } from '../src/render/spells/duel-effects.js'
import { castDuration } from '../src/core/spell-duration.js'

const joint = (a, id) => a.root.getObjectByName(id)
const point = (a, id) => joint(a, id).getWorldPosition(new Vector3())
function cast(a, at, hz, spell, options = {}) {
  a.animate(1 + at, 1 / hz, { ...options, spell, cast: Math.max(0, 1 - at / castDuration(spell)) })
}

test('Frost widens the stance, Blink rolls off the rear toe and the feet return to rest', (t) => {
  for (const hz of [30, 60, 120]) {
    for (const spell of [2, 3, 4]) {
      const a = createActor('mage')
      t.after(() => a.dispose())
      const front = point(a, 'foot-1'),
        rear = point(a, 'foot1')
      const peak = Math.round(hz * castDuration(spell) * 0.37)
      for (let i = 0; i <= peak; i++) cast(a, i / hz, hz, spell)
      if (spell === 2) {
        assert.ok(front.x - point(a, 'foot-1').x > 0.11)
        assert.ok(point(a, 'foot1').distanceTo(rear) < 0.007)
      } else {
        const rise = point(a, 'foot1').y - rear.y
        assert.ok(rise > (spell === 3 ? 0.048 : 0.023))
      }
      for (let i = peak + 1; i <= hz; i++) cast(a, i / hz, hz, spell)
      assert.ok(point(a, 'foot-1').distanceTo(front) < 0.004)
      assert.ok(point(a, 'foot1').distanceTo(rear) < 0.004)
    }
  }
})

test('the parry absorbs from the incoming direction, then the counter drives into a balanced release', (t) => {
  for (const hz of [30, 60, 120]) {
    const a = createActor('mage')
    t.after(() => a.dispose())
    for (let i = 0; i <= hz; i++) a.animate(i / hz, 1 / hz)
    const hip = point(a, 'hips')
    a.duelBeat('parry', Math.PI / 4)
    const contact = Math.round(0.1 * hz)
    for (let i = 1; i <= contact; i++) a.animate(1 + i / hz, 1 / hz)
    const caught = point(a, 'hips')
    assert.ok(caught.z < hip.z - 0.071)
    assert.ok(caught.x < hip.x - 0.045)
    assert.ok(caught.y < hip.y - 0.03)
    a.duelBeat('riposte', 0)
    for (let i = 1; i <= hz; i++) {
      a.animate(1 + (contact + i) / hz, 1 / hz, { spell: 0, cast: Math.max(0, 1 - i / hz / castDuration(0)) })
      if (i === Math.round(0.13 * hz)) assert.ok(point(a, 'hips').z > 0.134)
    }
    assert.ok(Math.abs(point(a, 'hips').z - hip.z) < 0.009)
  }
})

test('interrupting a ward with a parry and immediate counter keeps the staff clear of all three lineages', (t) => {
  const a = createActor('mage')
  t.after(() => a.dispose())
  let frame = 0
  for (const form of [{}, { dwarf: true }, { darkElf: true, appearance: 'woman' }]) {
    for (let i = -48; i < 120; i++) {
      if (i === 0) a.duelBeat('ward', 0)
      if (i === 31) a.duelBeat('parry', -0.85)
      if (i === 38) a.duelBeat('riposte', 0)
      const spell = i < 38 ? 2 : 0
      const elapsed = (spell === 2 ? i : i - 38) / 120
      a.animate(++frame / 120, 1 / 120, {
        ...form,
        spell,
        cast: i < 0 ? 0 : Math.max(0, 1 - elapsed / castDuration(spell)),
      })
      const top = a.tip.getWorldPosition(new Vector3())
      const shaft = new Line3(point(a, 'hand1').lerp(top, -1), top)
      const head = joint(a, 'head').localToWorld(new Vector3(0, 0.14, 0.08))
      assert.ok(shaft.closestPointToPoint(head, true, new Vector3()).distanceTo(head) > 0.24)
    }
  }
})

test('a parry breaks its own moving ward, with one instanced draw per cue at both quality levels', (t) => {
  for (const quality of [0.5, 1]) {
    const draws = []
    const actor = createActor('mage')
    t.after(() => actor.dispose())
    const play = duelEffects(
      (mesh, where, life, animate) => {
        mesh.position.copy(where)
        draws.push({ mesh, life, sample: (f) => animate(mesh, f) })
        t.after(() => {
          mesh.material.dispose()
          mesh.dispose()
        })
      },
      { quality },
    )
    const at = new Vector3(0, 1, 0),
      yaw = Math.PI / 2
    play('ward', actor, at, yaw)
    const [ward] = draws
    actor.root.position.set(1, 2, 3)
    ward.sample(0.3)
    assert.equal(ward.life, 0.5)
    assert.deepEqual(ward.mesh.position.toArray(), [1, 3.05, 3])
    play('parry', actor, at, yaw)
    ward.sample(0.5)
    assert.equal(ward.mesh.visible, false)
    play('riposte', actor, at, yaw)
    assert.equal(draws.length, 3)
    for (const draw of draws) {
      draw.sample(0.7)
      assert.ok(draw.mesh.isInstancedMesh)
      assert.equal(draw.mesh.count, quality === 1 ? 16 : 8)
      assert.equal(draw.mesh.geometry, ward.mesh.geometry)
      assert.ok(draw.mesh.instanceMatrix.array.every(Number.isFinite))
    }
    const matrix = new Matrix4()
    draws[2].mesh.getMatrixAt(0, matrix)
    assert.ok(matrix.elements[12] > 2.5)
    assert.ok(Math.abs(matrix.elements[14]) < 0.001)
  }
})
