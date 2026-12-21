import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor, npcEyes } from '../src/render/actors/actors.js'
import { weightShift, expression } from '../src/render/motion/motion.js'

function inspect(actor) {
  const mesh = actor.root.children.find((child) => child.isSkinnedMesh)
  const { geometry, skeleton } = mesh
  const { position, skinWeight, skinIndex } = geometry.attributes
  assert.ok(position.count < 33000)
  for (const a of Object.values(geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(geometry.index.array.every((i) => i < position.count))
  assert.ok(skinIndex.array.every((j) => j < skeleton.bones.length))
  for (let i = 0; i < position.count; i++) {
    const total = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
    assert.ok(Math.abs(total - 1) < 1e-5)
  }
  return mesh
}

test('elder portraits track their own face, eyes and jaw during a conversation', () => {
  const geometry = new Set()
  for (const id of ['elderTide', 'elderCoal']) {
    const actor = createActor(id)
    const mesh = inspect(actor)
    geometry.add(mesh.geometry)
    let speech = 0,
      blink = 1
    for (let i = 0; i < 360; i++) {
      actor.animate(i / 60, 1 / 60, { talking: true, gaze: -0.105 })
      const bone = (id) => mesh.skeleton.getBoneByName(id)
      const eyes = bone('pupils').getWorldPosition(new Vector3())
      assert.ok(Math.abs(eyes.y - npcEyes(id)) < 0.08)
      speech = Math.max(speech, bone('jaw').rotation.x)
      blink = Math.min(blink, bone('lids').scale.y)
    }
    assert.ok(speech > 0.07 && blink < 0.35)
    actor.dispose()
  }
  assert.equal(geometry.size, 2)
})

test('cave court models share meshes within each species and cave and keep independent poses', () => {
  const geometry = new Set()
  for (const kind of ['warden', 'archer', 'knight', 'wraith']) {
    for (const cave of [0, 1]) {
      const make = () => createActor(kind, undefined, undefined, undefined, undefined, cave)
      const actor = make(),
        second = make()
      const mesh = inspect(actor)
      assert.equal(mesh.geometry, second.root.children[0].geometry)
      assert.notEqual(mesh.skeleton, second.root.children[0].skeleton)
      geometry.add(mesh.geometry)
      let spread = 0,
        retract = 0,
        snarl = 0
      for (let i = 0; i < 120; i++) {
        const dt = [1 / 60, 0.1, 0.025, 0][i % 4]
        actor.animate(i * 0.04, dt, {
          moving: i < 75,
          velocity: 2.6,
          cast: 1 - (i % 28) / 28,
          hit: i % 35 === 0 ? 1 : 0,
          dead: i >= 80,
        })
        actor.root.updateMatrixWorld()
        for (const b of mesh.skeleton.bones) assert.ok(b.matrixWorld.elements.every(Number.isFinite))
        const wing = mesh.skeleton.getBoneByName('fin1')
        spread = Math.max(spread, wing.rotation.z)
        retract = Math.min(retract, wing.rotation.z)
        snarl = Math.max(snarl, mesh.skeleton.getBoneByName('jaw').rotation.x)
      }
      if (kind === 'warden') assert.ok(spread > 0.1 && retract < -0.38 && snarl > 0.37)
      actor.dispose()
      second.dispose()
    }
  }
  assert.equal(geometry.size, 8)
})

test('foot contact dampens the hips and the torso returns to neutral', () => {
  const shift = weightShift()
  let displacement = 0
  for (let i = 0; i < 90; i++)
    displacement = Math.max(displacement, shift(i * 0.2, 1, 1, 0, 0, 1 / 60).impact)
  assert.ok(displacement > 0.009 && displacement < 0.031)
  let settled
  for (let i = 0; i < 120; i++) settled = shift(0, 0, 0, 0, 0, 1 / 60)
  for (const x of Object.values(settled)) assert.ok(Math.abs(x) < 0.001)
})

test('the first phrase starts on a breath regardless of the idle animation phase', () => {
  for (let i = 0; i < 80; i++) {
    const pose = expression((Math.PI * i) / 40)
    let speech = 0
    for (let j = 0; j < 90; j++) {
      const state = pose(j / 60 + i, 1 / 60, j >= 30)
      if (j < 30) assert.equal(state.jaw, 0)
      speech = Math.max(speech, state.jaw)
    }
    assert.ok(speech > 0.69)
  }
})
