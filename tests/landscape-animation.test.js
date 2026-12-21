import test from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { locomotion, reaction } from '../src/render/motion/motion.js'
import { lightning, shockwave, stream } from '../src/render/spells/sorcery.js'

test('footwork follows lateral and backward movement independently of facing', () => {
  const walk = locomotion(0, 1, false)
  let step
  for (const bearing of [Math.PI / 2, Math.PI, -Math.PI / 2, 0]) {
    for (let i = 0; i < 30; i++) step = walk(true, 5.8, 1 / 60, bearing)
    assert.ok(Math.abs(step.across - Math.sin(bearing)) < 0.001)
    assert.ok(Math.abs(step.ahead - Math.cos(bearing)) < 0.001)
  }
  for (let i = 0; i < 30; i++) step = walk(false, 0, 1 / 60)
  assert.ok(step.speed < 0.002)
})

test('hit recoil reaches the neck after the shoulders and settles after a flurry', () => {
  const respond = reaction()
  const first = respond(1, 1 / 60)
  assert.ok(first.stagger > first.flinch)
  let pose
  for (let i = 0; i < 180; i++) {
    pose = respond(i < 70 && i % 5 === 0 ? 1 : 0, [0, 1 / 60, 0.034, 0.1][i % 4])
    for (const angle of [pose.stagger, pose.flinch]) assert.ok(Math.abs(angle) < 1.5)
  }
  assert.ok(Math.abs(pose.flinch) < 0.001 && Math.abs(pose.stagger) < 0.001)
})

test('city residents and enemies share suits while retaining independent poses', () => {
  const suits = new Set()
  for (const kind of ['brewer', 'scribe', 'archer', 'knight', 'wraith', 'mage']) {
    const actor = createActor(kind),
      other = createActor(kind)
    const [mesh] = actor.root.children
    assert.equal(mesh.geometry, other.root.children[0].geometry)
    assert.notEqual(mesh.skeleton, other.root.children[0].skeleton)
    suits.add(mesh.geometry)
    for (const { array } of Object.values(mesh.geometry.attributes)) assert.ok(array.every(Number.isFinite))
    for (let i = 0; i < 48; i++) {
      actor.animate(i / 30, 1 / 30, {
        moving: i < 28,
        velocity: 4.7,
        yaw: Math.PI - 0.04,
        movingAngle: -Math.PI + i / 15,
        hit: i === 9 ? 1 : 0,
        cast: Math.max(0, 1 - i / 18),
        spell: 4,
        dead: i >= 34,
      })
      actor.root.updateMatrixWorld()
      for (const bone of mesh.skeleton.bones) assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
    }
    actor.dispose()
    other.dispose()
  }
  assert.equal(suits.size, 6)
})

test('branching storm and smoke reduce detail in low quality and dispose safely', () => {
  const color = 0xbc74ff
  const strikes = [false, true].map((detail) => lightning(4.5, color, detail))
  const clouds = [false, true].map((detail) => shockwave(color, 4.5, false, detail))
  assert.ok(strikes[0].geometry.index.count < strikes[1].geometry.index.count)
  assert.ok(clouds[0].count < clouds[1].count)
  for (const strike of strikes) {
    assert.equal(strike.userData.ownGeometry, true)
    const geometry = strike.geometry
    for (const { array } of Object.values(geometry.attributes)) assert.ok(array.every(Number.isFinite))
    assert.ok(geometry.index.array.every((i) => i < geometry.attributes.position.count))
    geometry.dispose()
    strike.material.dispose()
  }
  const fire = stream(color, 'fire'),
    blink = stream(color, 'blink')
  assert.equal(fire.geometry, blink.geometry)
  assert.notEqual(fire.material.uniforms.age, blink.material.uniforms.age)
  for (const obj of [...clouds, fire, blink]) {
    assert.ok(!obj.userData.ownGeometry)
    obj.material.dispose()
    if (obj.isInstancedMesh) obj.dispose()
  }
})

test('a companion crossing the camera does not change nearby mages or their equipment', () => {
  const a = createActor('mage'),
    b = createActor('mage')
  const model = (actor) => actor.root.children.find((child) => child.isSkinnedMesh)
  const pose = { remote: true, weapon: 5, armor: 4 }
  b.animate(0, 0.01, pose)
  a.animate(0, 0.01, { ...pose, fade: 5 })
  assert.equal(model(a).geometry, model(b).geometry)
  assert.ok(model(a).material.opacity < 0.1)
  assert.equal(model(b).material.opacity, 1)
  a.animate(0.03, 0.03, pose)
  assert.equal(model(a).material, model(b).material)
  a.dispose()
  b.dispose()
})
