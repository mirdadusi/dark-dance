import test from 'node:test'
import assert from 'node:assert/strict'
import { Line3, Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { castDuration } from '../src/core/spell-duration.js'
import { BESTIARY } from '../src/core/sim.js'
import { mageStudy } from '../src/client/codex/field-codex.js'

const joint = (a, name) => a.root.getObjectByName(name)
const point = (a, name) => joint(a, name).getWorldPosition(new Vector3())
const tip = (a) => a.tip.getWorldPosition(new Vector3())
const rates = [30, 60, 120]

function clip(a, kind, hz, params = {}) {
  const duration = kind === 'mage' ? castDuration(params.spell) : BESTIARY[kind].delay
  let frame = -hz
  return (fraction) => {
    const target = Math.round(fraction * duration * hz)
    for (; frame <= target; frame++) {
      const elapsed = frame / hz
      const cast = elapsed < 0 ? 0 : Math.max(0, 1 - elapsed / duration)
      a.animate(1 + elapsed, 1 / hz, { ...params, alert: true, cast })
    }
  }
}

test('fireball transfers weight from the rear boot before the staff and guiding fingertips extend', (t) => {
  for (const hz of rates) {
    const a = createActor('mage')
    t.after(() => a.dispose())
    const advance = clip(a, 'mage', hz, { spell: 1 })
    advance(0)
    const guard = point(a, 'hand-1')
    advance(0.13)
    const loaded = point(a, 'hips')
    assert.ok(loaded.z < -0.035)
    assert.ok(joint(a, 'forefinger').rotation.z > 0.53)
    advance(0.3)
    const half = tip(a)
    assert.ok(point(a, 'hips').z - loaded.z > 0.16)
    advance(0.44)
    const strike = tip(a)
    assert.ok(strike.z > 1.7 && Math.abs(strike.x) < 0.21)
    assert.ok(strike.z - half.z > 0.35)
    assert.ok(point(a, 'hand-1').z - guard.z > 0.22)
    assert.ok(joint(a, 'forefinger').rotation.z < -0.13)
    advance(0.61)
    assert.ok(tip(a).y < strike.y - 0.075)
    advance(2.4)
    // Breathing still moves the relaxed hand, independently of the cast.
    assert.ok(point(a, 'hand-1').z < 0.61)
    assert.ok(Math.abs(joint(a, 'forefinger').rotation.z - 0.39) < 0.001)
  }
})

test('the casting arm follows each arc without elbow flips or passing the staff through the face', (t) => {
  const a = createActor('mage')
  t.after(() => a.dispose())
  const joints = ['arm1', 'elbow1', 'hand1', 'arm-1', 'elbow-1', 'hand-1'].map((name) => joint(a, name))
  const previous = joints.map((j) => j.quaternion.clone())
  for (const [form, spell] of [
    [{}, 0],
    [{ dwarf: true }, 1],
    [{ darkElf: true }, 2],
    [{}, 3],
    [{ appearance: 'woman', darkElf: true }, 4],
  ]) {
    const duration = castDuration(spell)
    for (let i = -60; i < 135; i++) {
      const cast = i < 0 ? 0 : Math.max(0, 1 - i / (120 * duration))
      a.animate(1 + i / 120, 1 / 120, { ...form, spell, cast, alert: true })
      for (const [j, bone] of joints.entries()) {
        if (i >= 0)
          assert.ok(bone.quaternion.angleTo(previous[j]) < 0.54, bone.name + ' jumped in spell ' + spell)
        previous[j].copy(bone.quaternion)
      }
      const top = tip(a)
      const bottom = point(a, 'hand1').lerp(top, -1)
      const head = joint(a, 'head').localToWorld(new Vector3(0, 0.14, 0.08))
      const shaft = new Line3(bottom, top)
      assert.ok(shaft.closestPointToPoint(head, true, new Vector3()).distanceTo(head) > 0.26)
    }
  }
})

test('alternating high cuts load on opposite diagonals and meet on the target at the combat tick', (t) => {
  for (const hz of rates) {
    const a = createActor('knight')
    t.after(() => a.dispose())
    const draw = []
    for (let i = 0; i < 2; i++) {
      const advance = clip(a, 'knight', hz)
      advance(0.5)
      draw.push(tip(a).x)
      const loaded = point(a, 'hips')
      advance(1)
      assert.ok(point(a, 'hips').z - loaded.z > 0.25)
      assert.ok(tip(a).z > 2.12 && Math.abs(tip(a).x) < 0.48)
      advance(2)
    }
    assert.ok(draw[0] * draw[1] < -0.42)
  }
})

test('a wraith pulls back, then dives with a wing stroke and keeps its target in sight', (t) => {
  for (const hz of rates) {
    const a = createActor('wraith')
    t.after(() => a.dispose())
    const advance = clip(a, 'wraith', hz)
    advance(0.5)
    const wing = joint(a, 'fin1').rotation.x
    const loaded = point(a, 'hips')
    advance(1)
    assert.ok(wing - joint(a, 'fin1').rotation.x > 0.42)
    assert.ok(point(a, 'hips').z - loaded.z > 0.28)
    assert.ok(joint(a, 'head').getWorldDirection(new Vector3()).z > 0.75)
  }
})

test('bow recoil follows the loose and a draw cancelled by frost never launches the arrow', (t) => {
  for (const interrupted of [false, true]) {
    const a = createActor('archer')
    t.after(() => a.dispose())
    const advance = clip(a, 'archer', 60)
    advance(0.9)
    const anchor = point(a, 'hips')
    assert.ok(anchor.z < -0.05)
    if (!interrupted) {
      advance(1.15)
      assert.ok(point(a, 'hips').z - anchor.z > 0.13)
      assert.ok(joint(a, 'arrow').scale.z < 0.01)
    } else {
      const nock = point(a, 'arrow')
      for (let i = 0; i < 12; i++) {
        a.animate(1.55 + i / 60, 1 / 60, { frozen: true })
        assert.ok(point(a, 'arrow').distanceTo(nock) < 0.00001)
      }
      for (let i = 0; i < 24; i++) {
        a.animate(1.75 + i / 60, 1 / 60, {})
        assert.ok(joint(a, 'arrow').scale.z > 0.99)
        assert.ok(point(a, 'hips').z < 0.01)
      }
    }
  }
})

test('the same Codex cast keeps its handedness when replayed at half speed on a shared rig', (t) => {
  const a = createActor('mage')
  t.after(() => a.dispose())
  function sample(rate, preview) {
    const play = mageStudy({ darkElf: true, appearance: 'woman', armor: 3, weapon: 2 }, 0)
    play.rate = rate
    for (let frame = 0; frame < 20 / rate; frame++) {
      const pose = play(0, 1 / 30)
      if (!preview) delete pose.study
      a.animate(play.time, rate / 30, pose)
    }
    return joint(a, 'digits-1').rotation.x
  }
  const normal = sample(1, true)
  assert.ok(Math.abs(normal) > 0.1)
  assert.ok(Math.abs(normal - sample(0.5, true)) < 1e-6)
  assert.ok(sample(1, false) * sample(1, false) < 0)
})
