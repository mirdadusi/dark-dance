import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { reeds, SELKA, selkaCenters, flooded, waterLevel } from '../src/expeditions/selka/selka-plan.js'
import { bankHeight, selkaHeight } from '../src/expeditions/selka/selka-terrain.js'
import { insideSelka, selkaObstacles } from '../src/expeditions/selka/selka-obstacles.js'
import { floodMesh, sprayCurtain } from '../src/expeditions/selka/selka-water.js'
import { alarmBounds } from '../src/expeditions/selka/selka-halls.js'

test('Selka has a dry path connecting both tiers at peak flood and a submerged ford', () => {
  for (let z = 164; z >= -160; z -= 0.25) {
    assert.ok(insideSelka(0, SELKA, z))
    assert.ok(bankHeight(0, z) > waterLevel(105) + 0.25, 'dry boardwalk z=' + z)
    assert.ok(Math.abs(bankHeight(0, z) - bankHeight(0, z - 0.25)) < 0.1)
  }
  for (const s of [-1, 1]) {
    const p = { x: SELKA + 9 * s, z: 0 }
    assert.equal(flooded(p, 60), false)
    assert.equal(flooded(p, 105), true)
  }
})
test('No architectural footprint seals a station or a guard spawn', () => {
  const points = [...reeds]
  for (const sign of [-1, 1])
    for (const [zone, z] of [
      [0, 78],
      [0, -25],
      [1, 0],
      [2, 0],
    ])
      points.push({ x: selkaCenters[zone] + sign * 4, z, zone })
  for (const { x, z, zone } of points) {
    assert.ok(insideSelka(zone, x, z), x + ',' + z)
    assert.ok(Number.isFinite(selkaHeight(x, z)))
    for (const o of selkaObstacles) {
      const u = Math.max(Math.abs(x - o.x) - (o.halfX || 0), 0),
        v = Math.max(Math.abs(z - o.z) - (o.halfZ || 0), 0)
      assert.ok(Math.hypot(u, v) > o.r + 0.4, x + ',' + z + ' blocked')
    }
  }
})
test('Lapping edge interpolates the terrain mesh and does not upload dry triangles', () => {
  const ground = new T.PlaneGeometry(52, 36, 52, 36).rotateX(-Math.PI / 2)
  const p = ground.attributes.position
  for (let k = 0; k < p.count; k++) p.setY(k, bankHeight(p.getX(k), p.getZ(k)))
  const mesh = floodMesh(ground)
  assert.ok(mesh.index.count > 0 && mesh.index.count < ground.index.count)
  for (const i of mesh.index.array) {
    assert.equal(mesh.attributes.bed.getX(i), p.getY(i))
  }
  const waterfall = sprayCurtain([[4, 17, -6, 9, 3.8, 0]])
  assert.ok(waterfall.index.count > 0)
  for (const prop of Object.values(waterfall.attributes)) assert.ok(prop.array.every(Number.isFinite))
})
test('Wheel surge and cedar sweep warn complementary strips on the same arena floor', () => {
  assert.deepEqual(alarmBounds(1), [[0, 10]])
  assert.deepEqual(alarmBounds(2), [
    [-14.5, 19],
    [14.5, 19],
  ])
})
