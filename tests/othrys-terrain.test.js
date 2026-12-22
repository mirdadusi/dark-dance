import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { walkable, height } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { lensClearance } from '../src/render/lens-clearance.js'
import { masonryKit } from '../src/render/world/masonry.js'
import {
  OTHRYS,
  othrysCenters,
  stations,
  ribs,
  gap,
  impactsAt,
} from '../src/expeditions/othrys/othrys-plan.js'
import { othrysLots, galleries } from '../src/expeditions/othrys/othrys-obstacles.js'
import { createOthrys } from '../src/expeditions/othrys/othrys.js'
import { highlands, highland } from '../src/expeditions/othrys/othrys-highlands.js'
import { cities } from '../src/expeditions/othrys/othrys-cities.js'
import { starfall } from '../src/expeditions/othrys/othrys-starfall.js'
import { chambers } from '../src/expeditions/othrys/othrys-halls.js'

test('Othrys paths run continuously between the rail, towns, dungeon gates and covered gallery', () => {
  for (const r of stations) {
    if (r.zone < 0) continue
    assert.ok(walkable(r.x, r.z), r.name)
    const path = pathTo(stations[[0, 4, 11][r.zone]], r, 1.56)
    assert.ok(path, r.name)
  }
  for (let z = -750; z <= 750; z += 0.25) {
    for (const u of [-12.24, -12, -11.76, 0]) {
      assert.ok(walkable(OTHRYS + u, z), 'blocked at ' + u + ',' + z)
      assert.equal(height(OTHRYS + u, z), highland(u, z))
    }
  }
  for (const span of galleries) {
    for (const z of span) {
      assert.ok(!walkable(OTHRYS - 8.5, z))
      assert.ok(!walkable(OTHRYS - 15.5, z))
    }
  }
})
test('The lens contracts in front of every highland house and both markets leave a clear lane', () => {
  const clearance = lensClearance()
  for (const [x, z, w] of othrysLots) {
    assert.ok(!walkable(OTHRYS + x, z))
    const s = Math.sign(x)
    const edge = OTHRYS + x - (s * w) / 2
    const stop = clearance(edge - 2 * s, z, 5 * s, 0, 1.6)
    assert.ok(stop > 0 && stop < 0.4)
  }
})

function fixture(zone = 0) {
  const surface = () => null
  const kit = masonryKit(surface, () => new T.Group())
  const root = new T.Group()
  function piece(draw, x = 0, z = 0) {
    const b = kit.region(othrysCenters[zone] + x, z, !!zone)
    draw(b)
    const { group } = b.finish()
    group.position.set(x, 0, z)
    root.add(group)
    return group
  }
  return { root, piece, surface }
}
function verify(root) {
  root.updateMatrixWorld()
  root.traverse((o) => {
    if (!o.geometry) return
    const g = o.geometry
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    if (g.index) assert.ok(g.index.array.every((v) => v < g.attributes.position.count))
    if (o.instanceMatrix) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
  })
}
test('Highland strata join without cracks and terrain follows the deck over all 1,500 metres', () => {
  const { root, surface } = fixture()
  const { groups } = highlands(root, surface, null)
  let seam
  for (const tile of groups) {
    const g = tile.children[0].geometry,
      p = g.attributes.position
    const stride = Array.from({ length: p.count }, (_, i) => i).find((i) => p.getZ(i) !== p.getZ(0))
    if (seam) assert.deepEqual(p.array.slice(0, 3 * stride), seam)
    seam = p.array.slice(-3 * stride)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      if (Math.abs(x) > 16 || Math.abs(z) > 750) continue
      assert.ok(Math.abs(height(OTHRYS + x, z) - p.getY(i)) < 0.001)
      assert.ok(g.attributes.normal.getY(i) > 0)
    }
  }
  verify(root)
})
test('Both districts and animated clocks keep finite transforms', () => {
  const { root, piece } = fixture()
  const towns = cities(root, piece)
  for (const q of [0, 5]) {
    towns.tick({ time: 18 }, { othrysQuest: q })
    verify(root)
  }
})
test('A meteor keeps its impact radius, shrinks the timer and follows the height of the chalk', () => {
  const { root, surface } = fixture(),
    paint = starfall(root, surface)
  const time = 145.15,
    m = impactsAt(time).find((row) => Math.abs(row.z) < 20)
  paint({ time }, m)
  const warning = root.children.find((c) => c.visible && c.position.z === m.z)
  assert.ok(warning)
  const [rim, timer] = warning.children
  const radius = timer.scale.x
  assert.equal(rim.scale.x, m.r)
  assert.equal(radius, (m.r * m.remaining) / 3)
  const points = rim.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const y = height(m.x + m.r * points.getX(i), m.z + m.r * points.getZ(i))
    assert.ok(Math.abs(y + 0.126 - warning.position.y - points.getY(i)) < 0.001)
  }
  paint({ time: time + 0.3 }, m)
  assert.ok(timer.scale.x < radius)
  assert.equal(rim.scale.x, m.r)
  paint({ time: 181 }, m)
  assert.equal(warning.visible, false)
  verify(root)
})
test('Warning overlays follow the exact rib footprints and the central gap, then fade on recovery', () => {
  for (const zone of [1, 2]) {
    const { root, piece } = fixture(zone)
    const draw = chambers(zone, root, piece)
    const w = { time: 16, othrys: createOthrys(), enemies: [] }
    const fight = zone === 1 ? w.othrys.forge : w.othrys.axis
    const safe = root.children.filter((c) => c.renderOrder === 2)
    const alarm = root.children.find((c) => c.renderOrder === 1)
    assert.equal(safe.length, zone === 1 ? 2 : 1)
    fight.phase = 'warning'
    draw(w)
    assert.ok(alarm.visible)
    for (const [i, tile] of safe.entries()) {
      assert.ok(tile.visible)
      const shelter = zone === 1 ? ribs[i] : gap
      assert.equal(tile.position.x, shelter.u)
      assert.equal(tile.position.z, shelter.z)
      const size = tile.geometry.parameters
      if (zone === 1) assert.deepEqual([size.width, size.height], [2 * shelter.halfX, 2 * shelter.halfZ])
      else assert.equal(size.radius, gap.r)
    }
    fight.phase = 'rest'
    w.time += 2
    draw(w)
    assert.ok(!alarm.visible && safe.every((m) => !m.visible))
    verify(root)
  }
})
