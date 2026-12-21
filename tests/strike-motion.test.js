import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { footfall, locomotion } from '../src/render/motion/motion.js'

const joint = (a, name) => a.root.children[0].skeleton.getBoneByName(name)
const point = (a, name) => joint(a, name).getWorldPosition(new Vector3())
const tip = (a) => a.tip.getWorldPosition(new Vector3())

test('hunter limbs bend under draw while the string holds the same length at both nocks', () => {
  const a = createActor('archer')
  const tips = [-1, 1].map((side) => joint(a, 'fin' + side))
  const bow = joint(a, 'hand-1')
  for (const end of tips) assert.equal(end.parent === bow, true)
  const ends = () => tips.map((end, i) => end.localToWorld(new Vector3(0, i ? 0.586 : -0.586, -0.327)))
  const string = () => ends().map((end) => end.distanceTo(point(a, 'arrow')))
  const rest = string()
  for (let i = 0; i < 66; i++) {
    a.animate(i / 60, 1 / 60, { cast: Math.max(0, 1 - i / 35) })
    for (const [j, l] of string().entries()) assert.ok(Math.abs(l - rest[j]) < 0.009)
    if (i === 35) {
      assert.ok(tips[0].rotation.x > 0.11)
      assert.ok(tips[1].rotation.x < -0.11)
    }
  }
  for (const end of tips) assert.ok(Math.abs(end.rotation.x) < 0.001)
  a.dispose()
})

test('a spell queued during Tempest blends from the existing staff arc', () => {
  const a = createActor('mage')
  for (let i = 0; i < 12; i++) a.animate(i / 60, 1 / 60, { cast: 0.77, spell: 4 })
  const staff = tip(a)
  a.animate(12 / 60, 1 / 60, { cast: 1, spell: 2 })
  assert.ok(tip(a).distanceTo(staff) < 0.37)
  for (let i = 13; i <= 24; i++) a.animate(i / 60, 1 / 60, { cast: 0.7, spell: 2 })
  assert.ok(tip(a).y < staff.y - 0.55)
  a.dispose()
})

test('freeze preserves a telegraphed pose, then the cancelled strike eases to guard', () => {
  const a = createActor('knight')
  for (let i = 0; i <= 26; i++) a.animate(i / 60, 1 / 60, { cast: 1 - i / 48 })
  const staff = tip(a)
  for (let i = 27; i < 48; i++) {
    a.animate(i / 60, 1 / 60, { cast: 0, frozen: true })
    assert.ok(tip(a).distanceTo(staff) < 0.00001)
  }
  a.animate(48 / 60, 1 / 60, {})
  assert.ok(tip(a).distanceTo(staff) < 0.4)
  for (let i = 49; i < 90; i++) a.animate(i / 60, 1 / 60, {})
  assert.ok(tip(a).y > 1.92 && tip(a).z < 1.1)
  a.dispose()
})

test('knight changes its follow-through on successive sword cuts and still connects on time', () => {
  const a = createActor('knight')
  const cuts = []
  for (let cycle = 0; cycle < 2; cycle++) {
    for (let i = 0; i < 90; i++) {
      a.animate((i + cycle * 90) / 60, 1 / 60, { cast: Math.max(0, 1 - i / 48) })
      if (i === 48) assert.ok(tip(a).z > 2.1 && Math.abs(tip(a).x) < 0.6)
      if (i === 55) cuts.push(tip(a).x)
    }
  }
  assert.ok(Math.abs(cuts[0] - cuts[1]) > 0.83)
  a.dispose()
})

test('a lethal hit carries the raised weapon into the fall without snapping to rest', () => {
  const a = createActor('knight')
  for (let i = 0; i < 26; i++) a.animate(i / 60, 1 / 60, { cast: 1 - i / 48 })
  const start = tip(a)
  a.animate(26 / 60, 1 / 60, { dead: true, hitAngle: 1.55 })
  assert.ok(tip(a).distanceTo(start) < 0.33)
  for (let i = 27; i < 72; i++) a.animate(i / 60, 1 / 60, { dead: true, hitAngle: 1.55 })
  assert.ok(point(a, 'hips').y < 0.32)
  assert.ok(point(a, 'hips').x < -0.07)
  a.dispose()
})

test('a walking foot stays at its world-space support point until toe-off', () => {
  for (const velocity of [1.75, 2.55, 3.8, 5.8]) {
    const actor = createActor('knight')
    const b = Object.fromEntries(actor.root.children[0].skeleton.bones.map((bone) => [bone.name, bone]))
    const scale = actor.root.children[0].scale
    const gait = locomotion(0, scale.y, false)
    const solve = footfall(b, actor.root, scale)
    const dt = 1 / 60
    let stance
    for (let i = 0; i < 180; i++) {
      actor.root.position.z += velocity * dt
      const { stride, distance, speed } = gait(true, velocity, dt)
      b.hips.position.set(0, 0.965, 0)
      solve(stride, speed, 0, distance, 0, 0, 1, 0, () => 0, dt)
      const phase = (stride / (Math.PI * 2)) % 1
      const support = 0.485 - 0.2 * speed
      if (phase < 0.03 || phase > support - 0.03 || i < 50) stance = null
      else {
        const ankle = point(actor, 'foot1')
        stance ??= ankle
        assert.ok(Math.abs(ankle.z - stance.z) < 0.034, velocity + ' m/s: ' + Math.abs(ankle.z - stance.z))
      }
    }
    actor.dispose()
  }
})

test('the front boot steps into a cast or sword cut while the other ankle braces', () => {
  for (const [kind, frames] of [
    ['mage', 27],
    ['knight', 48],
  ]) {
    const a = createActor(kind)
    const rear = point(a, 'foot1'),
      lead = point(a, 'foot-1')
    let rise = 0
    const contact = kind === 'mage' ? 13 : frames
    for (let i = 0; i < 90; i++) {
      a.animate(i / 60, 1 / 60, { cast: Math.max(0, 1 - i / frames), spell: 1 })
      assert.ok(Math.abs(point(a, 'foot1').z - rear.z) < 0.007)
      if (i < contact) rise = Math.max(rise, point(a, 'foot-1').y - lead.y)
      if (i === contact) {
        assert.ok(point(a, 'foot-1').z - lead.z > 0.135)
        assert.ok(Math.abs(point(a, 'foot-1').y - lead.y) < 0.008)
      }
    }
    assert.ok(rise > 0.041)
    assert.ok(point(a, 'foot-1').distanceTo(lead) < 0.005)
    a.dispose()
  }
})

test('the legs of an airborne wraith cannot accumulate rotation while dying', () => {
  const a = createActor('wraith')
  for (let i = 0; i < 60; i++) a.animate(i / 60, 1 / 60, { dead: true })
  assert.ok(Math.abs(joint(a, 'knee1').rotation.x) < 0.01)
  a.dispose()
})

test('off-axis spells face their target along the shortest arc, including through north', async () => {
  const { turnTowards } = await import('../src/render/motion/pose-transition.js')
  for (const hz of [20, 30, 60, 120]) {
    let heading = Math.PI - 0.3
    const target = -Math.PI + 0.3
    for (let i = 0; i < hz / 2; i++) {
      const next = turnTowards(heading, target, 1 / hz)
      assert.ok(next >= heading && next - heading <= 16 / hz + 1e-8)
      heading = next
    }
    assert.ok(Math.abs(heading - target - 2 * Math.PI) < 0.001)
    assert.ok(turnTowards(0, Math.PI, 1 / hz) <= 16 / hz)
  }
})

test('the impact rim preserves gear detail without altering another fighter’s material', () => {
  const a = createActor('knight'),
    b = createActor('knight')
  const [mesh] = a.root.children
  const rest = mesh.material
  a.animate(1, 0.03, { hit: 1 })
  assert.ok(mesh.material.emissive.r > 0.1 && mesh.material.emissive.r < 0.32)
  assert.ok(mesh.material.emissive.g < 0.12)
  assert.equal(b.root.children[0].material, rest)
  assert.equal(rest.emissive.r, 0)
  a.animate(1.2, 0.03, { hit: 0 })
  assert.equal(mesh.material, rest)
  a.dispose()
  b.dispose()
})
