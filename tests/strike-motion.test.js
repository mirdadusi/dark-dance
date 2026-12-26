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

function beast(variant) {
  return createActor(variant === 'hound' ? 'wraith' : 'warden', null, null, null, null, null, null, null, 0, variant)
}

test('the same trot leads with the same paws at 15 through 120 Hz and settles without a late slide', (t) => {
  t.mock.method(Math, 'random', () => 0.38)
  const paws = ['forePaw-1', 'forePaw1', 'hindPaw-1', 'hindPaw1']
  for (const variant of ['hound', 'hadrun']) {
    let reference
    for (const hz of [15, 30, 60, 120]) {
      const a = beast(variant)
      const rest = paws.map(name => point(a, name))
      for (let frame = 1; frame <= hz; frame++) {
        a.animate(frame / hz, 1 / hz, { moving: true, velocity: 3.5 })
      }
      reference ??= paws.map(name => point(a, name))
      for (const [i, name] of paws.entries()) {
        const drift = point(a, name).distanceTo(reference[i])
        assert.ok(drift < 0.005, variant + ' ' + hz + ' Hz gait difference ' + drift)
      }
      for (let frame = 1; frame <= hz * 0.4; frame++) a.animate(1 + frame / hz, 1 / hz)
      for (const [i, name] of paws.entries()) {
        const drift = point(a, name).distanceTo(rest[i])
        assert.ok(drift < 0.008, variant + ' ' + hz + ' Hz stop difference ' + drift)
      }
      a.dispose()
    }
  }
})

test('nearby paws reuse stationary terrain and skip distant, frozen, diving and fallen samples', () => {
  const a = beast('hadrun')
  let samples = 0
  const ground = () => { samples++; return 0.03 }
  for (let i = 0; i < 10; i++) a.animate(i / 30, 1 / 30, { ground })
  assert.equal(samples, 4)
  a.root.position.z += 0.3
  a.animate(0.4, 1 / 30, { ground })
  assert.equal(samples, 8)
  a.root.position.z += 0.3
  a.animate(0.5, 1 / 30)
  a.animate(0.6, 1 / 30, { ground, frozen: true })
  a.animate(0.7, 1 / 30, { ground, north: { meridian: { phase: 'dive', remaining: 0.24 } } })
  a.animate(0.8, 1 / 30, { ground, dead: true })
  assert.equal(samples, 8)
  a.dispose()
})

test('an interrupted bite carries into a fall and another strike can still land after thaw', () => {
  for (const variant of ['hound', 'hadrun']) {
    const a = beast(variant)
    const rest = point(a, 'hips')
    const dt = 1 / 60
    let time = 0
    const draw = params => a.animate(time += dt, dt, params)
    for (let cycle = 0; cycle < 2; cycle++) {
      for (let i = 0; i < 24; i++) draw({ cast: 1 - i / 48 })
      const before = tip(a)
      draw({ frozen: true })
      const dead = cycle === 1
      draw({ dead })
      assert.ok(tip(a).distanceTo(before) < 0.05)
      for (let i = 0; i < 60; i++) draw({ dead })
      if (dead) assert.ok(point(a, 'hips').y < rest.y - 0.5)
      else {
        for (let i = 0; i <= 48; i++) draw({ cast: 1 - i / 48 })
        assert.ok(point(a, 'hips').z > rest.z + 0.25)
        for (let i = 0; i < 30; i++) draw({})
      }
    }
    a.dispose()
  }
})

test('both boots hold their support points when retreating diagonally or strafing left', (t) => {
  const a = createActor('mage')
  t.after(() => a.dispose())
  const { skeleton, scale } = a.root.children[0]
  const bones = Object.fromEntries(skeleton.bones.map(b => [b.name, b]))
  for (const bearing of [-Math.PI / 2, Math.PI * 0.75]) {
    for (const hz of [30, 60, 120]) {
      const dt = 1 / hz
      const gait = locomotion(0, scale.y, false)
      const solve = footfall(bones, a.root, scale)
      const first = [], measured = [0, 0]
      for (let frame = 0; frame < hz * 4; frame++) {
        const { stride, distance, speed, across, ahead } = gait(true, 5.8, dt, bearing)
        a.root.position.x += 5.8 * dt * Math.sin(bearing)
        a.root.position.z += 5.8 * dt * Math.cos(bearing)
        bones.hips.position.set(0, 0.965, 0)
        solve(stride, speed, 0, distance, 0, across, ahead, 0, null, dt)
        if (frame < hz) continue
        for (const [j, side] of [-1, 1].entries()) {
          const foot = point(a, 'foot' + side)
          assert.ok((foot.x - a.root.position.x) * side > 0.05)
          if (Math.abs(foot.y / scale.y - 0.134) > 0.003) first[j] = null
          else if (!first[j]) first[j] = foot
          else {
            measured[j]++
            assert.ok(foot.distanceTo(first[j]) < 0.035)
          }
        }
      }
      assert.ok(measured.every(n => n >= 4))
    }
  }
})
