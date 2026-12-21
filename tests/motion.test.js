import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor, dungeonColor } from '../src/render/actors/actors.js'
import { locomotion } from '../src/render/motion/motion.js'

function mesh(actor) {
  return actor.root.children.find((child) => child.isSkinnedMesh)
}

function validateRig(actor) {
  const { geometry, skeleton } = mesh(actor)
  const { position, normal, skinIndex, skinWeight } = geometry.attributes
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(normal.array.every(Number.isFinite))
  assert.ok(skinIndex.array.every((id) => id < skeleton.bones.length))
  assert.ok(skinWeight.array.every((w) => w >= -1e-6 && w <= 1 + 1e-6))
  for (let i = 0; i < skinWeight.count; i++) {
    const total = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
    assert.ok(Math.abs(total - 1) < 1e-5)
  }
}

test('mage embroidery and all six dungeon guardian suits bind to their own skeletons', () => {
  const actor = createActor('mage')
  for (let i = 0; i < 8; i++) {
    actor.animate(1, 0.05, { weapon: i, armor: i })
    validateRig(actor)
  }
  actor.dispose()
  const shapes = new Set()
  for (const dungeon of [0, 1])
    for (const wing of [0, 1, undefined]) {
      const boss = createActor('warden', undefined, dungeonColor(dungeon, wing), dungeon, wing)
      validateRig(boss)
      shapes.add(mesh(boss).geometry)
      boss.dispose()
    }
  assert.equal(shapes.size, 6)
})

test('turns, casts, falls and revives keep all bones finite at mixed frame rates', () => {
  const actor = createActor('mage')
  let time = 0
  for (let i = 0; i < 250; i++) {
    const dt = [0, 0.001, 1 / 60, 0.035, 0.1][i % 5]
    time += dt
    actor.root.rotation.y = Math.sin(i * 0.35) * Math.PI
    actor.animate(time, dt, {
      moving: i < 155,
      velocity: i % 13,
      spell: Math.floor(i / 30) % 5,
      cast: 1 - (i % 30) / 30,
      dead: i >= 156 && i < 195,
    })
    actor.root.updateMatrixWorld()
    for (const bone of mesh(actor).skeleton.bones)
      assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
  }
  const skeleton = mesh(actor).skeleton
  assert.notDeepEqual(
    skeleton.getBoneByName('tail1').rotation.toArray(),
    skeleton.getBoneByName('tail-1').rotation.toArray(),
  )
  assert.ok(actor.tip.getWorldPosition(new Vector3()).y > 1.3)
  actor.dispose()
})

test('tempest raises the staff above a frost nova even with different idle phases', () => {
  function peak(spell) {
    const actor = createActor('mage')
    let highest = 0
    for (let i = 0; i < 16; i++) {
      actor.animate(i / 60, 1 / 60, { spell, cast: 1 - i / 30 })
      highest = Math.max(highest, actor.tip.getWorldPosition(new Vector3()).y)
    }
    actor.dispose()
    return highest
  }
  assert.ok(peak(4) > peak(2) + 0.55)
})

test('gait settles to the same pace across frame rates and eases to a stop', () => {
  function stride(dt) {
    const advance = locomotion(0, 1, false)
    for (let i = 0; i < 2 / dt; i++) advance(true, 5.8, dt)
    const start = advance(true, 5.8, dt)
    let end
    for (let i = 0; i < 1 / dt; i++) end = advance(true, 5.8, dt)
    assert.ok(advance(false, 0, 0.1).speed < start.speed)
    return end.stride - start.stride
  }
  assert.ok(Math.abs(stride(0.1) - stride(1 / 60)) < 0.001)
})
