import test from 'node:test'
import assert from 'node:assert/strict'
import { streetPeople } from '../src/world/streets.js'
import { Vector3 } from 'three'
import { createActor, npcEyes } from '../src/render/actors/actors.js'
import { followThrough } from '../src/render/motion/motion.js'

const villagers = ['sister', 'astronomer', 'innkeeper', 'chronicler', 'weaver', 'armorer']
const model = (actor) => actor.root.children.find((child) => child.isSkinnedMesh)

function inspect(actor) {
  const { geometry, skeleton } = model(actor)
  const { position, skinWeight, skinIndex } = geometry.attributes
  for (const a of Object.values(geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(geometry.index.array.every((i) => i < position.count))
  assert.ok(skinIndex.array.every((j) => j < skeleton.bones.length))
  assert.ok(skinWeight.array.every((w) => w >= -1e-6 && w <= 1 + 1e-6))
  for (let i = 0; i < position.count; i++) {
    const total = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
    assert.ok(Math.abs(total - 1) < 1e-5)
    assert.ok(Math.abs(position.getX(i)) < 1.6 && Math.abs(position.getZ(i)) < 1.6)
  }
  assert.ok(position.count < 33000)
}

test('six trades have distinct, reusable suits and independent facial rigs', () => {
  const geometry = new Set()
  for (const id of villagers) {
    const actor = createActor(id),
      other = createActor(id)
    inspect(actor)
    geometry.add(model(actor).geometry)
    assert.equal(model(actor).geometry, model(other).geometry)
    const bone = (name) => model(actor).skeleton.getBoneByName(name)
    assert.notEqual(bone('jaw'), model(other).skeleton.getBoneByName('jaw'))
    assert.ok(Math.abs(bone('pupils').getWorldPosition(new Vector3()).y - npcEyes(id)) < 0.055)
    let speech = 0,
      blink = 1,
      curl = 1
    for (let i = 0; i < 330; i++) {
      actor.animate(i / 60, 1 / 60, { talking: true, gaze: 0.33 })
      speech = Math.max(speech, bone('jaw').rotation.x)
      blink = Math.min(blink, bone('lids').scale.y)
      curl = Math.min(curl, bone('digits-1').rotation.z)
    }
    assert.ok(speech > 0.074 && blink < 0.31 && curl < 0.22)
    assert.ok(bone('head').rotation.y > 0.14)
    assert.equal(model(other).skeleton.getBoneByName('jaw').rotation.x, 0)
    for (let i = 0; i < 120; i++) actor.animate(6 + i / 60, 1 / 60)
    assert.ok(bone('jaw').rotation.x < 0.0001)
    actor.dispose()
    other.dispose()
  }
  assert.equal(geometry.size, villagers.length)
})

test('undead mandibles track attacks, and a wraith opens its claws', () => {
  for (const id of ['wraith', 'archer']) {
    const actor = createActor(id)
    inspect(actor)
    const { skeleton } = model(actor)
    for (let i = 0; i < 16; i++) actor.animate(i / 60, 1 / 60, { cast: 0.68 })
    assert.ok(skeleton.getBoneByName('jaw').rotation.x > 0.28)
    const claw = skeleton.getBoneByName('digits1')
    const extension = claw.rotation.z
    for (let i = 0; i < 60; i++) actor.animate(1 + i / 60, 1 / 60)
    assert.ok(skeleton.getBoneByName('jaw').rotation.x < 0.1)
    if (id === 'wraith') assert.ok(claw.rotation.z < extension - 0.05)
    actor.dispose()
  }
})

test('a heavy weapon lags the shoulder on wind-up, reverses on release and settles', () => {
  const slow = followThrough(true),
    fast = followThrough(false)
  for (let i = 0; i < 4; i++) assert.ok(slow(0.6, 1 / 60) > fast(0.6, 1 / 60))
  for (let i = 0; i < 24; i++) slow(1, 1 / 60)
  assert.ok(slow(0, 1 / 60) < -0.5)
  for (let i = 0; i < 80; i++) slow(0, 1 / 60)
  assert.ok(Math.abs(slow(0, 1 / 60)) < 0.0001)
})

test('street conversations use the walking villager’s own face, clothes and props', () => {
  const geometry = new Set()
  for (const { kind } of streetPeople) {
    const actor = createActor(kind)
    inspect(actor)
    geometry.add(model(actor).geometry)
    let speech = 0
    for (let i = 0; i < 120; i++) {
      actor.animate(i / 60, 1 / 60, { talking: true })
      speech = Math.max(speech, model(actor).skeleton.getBoneByName('jaw').rotation.x)
    }
    assert.ok(speech > 0.07, kind)
    actor.dispose()
  }
  assert.ok(streetPeople.length >= 21)
  assert.equal(geometry.size, streetPeople.length)
})
