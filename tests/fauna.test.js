import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { fauna, deerRuns } from '../src/render/world/fauna.js'
import { height, walkable } from '../src/world/land.js'

test('All deer trails clear obstructions and stay above the riverbed', () => {
  for (const [a, b, c, d] of deerRuns) {
    for (let i = 0; i <= 70; i++) {
      const x = a + ((c - a) * i) / 70,
        z = b + ((d - b) * i) / 70
      assert.ok(walkable(x, z))
      assert.ok(height(x, z) > -0.16)
    }
  }
})

test('The mountain herd follows realm time with planted hooves, while ravens shelter from storms', () => {
  const area = new Scene()
  const tick = fauna(area)
  const p = { x: -59, z: -138 }
  const world = { time: 1, players: { me: p } }
  const pose = (t, room = -1, kind = 'snow') => {
    world.time = t
    tick(p, world, t, room, { kind })
    area.updateMatrixWorld(true)
    return area.children.filter((m) => m.visible)
  }
  const creatures = pose(1)
  assert.equal(creatures.length, 5)
  const herd = pose(1, -1, 'storm')
  assert.equal(herd.length, 2)
  const positions = herd.map((d) => d.position.toArray())
  for (let i = 0; i < 420; i++) {
    for (const d of pose(i * 0.1, -1, 'storm')) {
      const joints = d.skeleton.bones
      for (const joint of joints) assert.ok(joint.matrixWorld.elements.every(Number.isFinite))
      const hooves = joints.filter((b) => b.name === 'Hoof')
      assert.equal(hooves.length, 4)
      for (const foot of hooves) {
        const [x, y, z] = foot.matrixWorld.elements.slice(12, 15)
        assert.ok(y - height(x, z) >= -0.04 && y - height(x, z) < 0.31)
      }
    }
  }
  assert.notDeepEqual(
    herd.map((d) => d.position.toArray()),
    positions,
  )
  assert.deepEqual(
    pose(1, -1, 'storm').map((d) => d.position.toArray()),
    positions,
  )
  assert.equal(pose(2, 10).length, 0)
})
