import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { walkable, height } from '../src/world/land.js'
import { lensClearance } from '../src/render/lens-clearance.js'
import { masonryKit } from '../src/render/world/masonry.js'
import {
  AVARA,
  GAOL,
  BASILICA,
  avaraCenters,
  lines,
  alarmBounds,
  windAt,
} from '../src/expeditions/avara/avara-plan.js'
import { avaraFight, createAvara, avaraHazard } from '../src/expeditions/avara/avara.js'
import { avaraLots, avaraWidth, wrecks } from '../src/expeditions/avara/avara-obstacles.js'
import { steppeGeometry, steppe } from '../src/expeditions/avara/avara-steppe.js'
import { grade, gaolY } from '../src/expeditions/avara/avara-terrain.js'
import { pennants, riders } from '../src/expeditions/avara/avara-sails.js'
import { cities } from '../src/expeditions/avara/avara-cities.js'
import { halls } from '../src/expeditions/avara/avara-halls.js'

test('The road, protected bridge, lever pads, kites and returning guards have continuous ground', () => {
  for (let z = -700; z <= 700; z += 0.25) {
    assert.ok(walkable(AVARA, z), 'Obstruction at z=' + z)
    assert.equal(height(AVARA, z), grade(z))
    assert.ok(Math.abs(grade(z) - grade(z + 0.25)) < 0.08)
    if (z >= -84 && z <= 44) assert.equal(grade(z), grade(0))
  }
  for (const p of lines) {
    assert.ok(walkable(p.x, p.z), p.name)
    assert.ok(Number.isFinite(height(p.x, p.z)), p.name)
  }
  for (const [zone, cx] of avaraCenters.entries()) {
    for (const z of zone ? [0] : [466, 120, -174, -484])
      for (const x of [cx - 4, cx + 4]) assert.ok(walkable(x, z))
  }
  for (let z = -64; z <= 27; z += 0.25) {
    for (const x of [GAOL, BASILICA]) {
      for (const d of [-4, 0, 4]) assert.ok(walkable(x + d, z))
    }
    assert.equal(height(GAOL, z), gaolY(z))
  }
  assert.ok(height(BASILICA, -42) > height(BASILICA + 2, -42))
})

test('All guildhalls, shipwrecks and stations respect their collision and camera footprints', () => {
  const lens = lensClearance()
  for (const [x, z, w, d] of avaraLots) {
    assert.ok(!walkable(AVARA + x, z))
    for (const side of [-1, 1]) {
      const wall = AVARA + x + (side * w) / 2
      assert.ok(lens(wall + side * 2, z, -side * 5, 0, 1.3) < 0.5)
      for (let edge = z - d / 2; edge <= z + d / 2; edge += 0.5) {
        assert.ok(Math.abs(wall - AVARA) < avaraWidth(0, edge))
        assert.ok(Math.abs(height(wall, edge) - grade(z)) < 0.01)
      }
    }
  }
  for (const [x, z] of wrecks) assert.ok(!walkable(AVARA + x, z))
  for (const z of [44, -84]) assert.equal(lens(AVARA, z, 0, 7, 0), 1)
})

test('The mesa tiles join at their edges and agree with movement over the playable surface', () => {
  let tail
  for (let z = -700; z < 700; z += 70) {
    const g = steppeGeometry(z, z + 70)
    const p = g.attributes.position
    const stride = p.count / 36
    if (tail) assert.deepEqual(p.array.slice(0, 3 * stride), tail)
    tail = p.array.slice(-3 * stride)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        v = p.getZ(i)
      if (Math.abs(x) > avaraWidth(0, v)) continue
      assert.ok(Math.abs(p.getY(i) - height(AVARA + x, v)) < 0.0001)
      if (Math.abs(x) <= 5) assert.ok(g.attributes.normal.getY(i) > 0.91)
    }
  }
})

function fixture(zone = 0) {
  const root = new T.Group()
  const kit = masonryKit(
    () => null,
    () => new T.Group(),
  )
  const piece = (draw, x = 0, z = 0) => {
    const b = kit.region(avaraCenters[zone] + x, z, !!zone)
    draw(b)
    const { group } = b.finish()
    group.position.set(x, 0, z)
    root.add(group)
    return group
  }
  return { root, piece }
}
function check(root) {
  root.updateMatrixWorld()
  root.traverse((o) => {
    if (!o.geometry) return
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    const n = o.geometry.attributes.position.count
    for (const a of Object.values(o.geometry.attributes)) {
      assert.equal(a.count, n)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(o.geometry.index.array.every((v) => v < n))
  })
}
test('Both cities, the meadow and directional pennants share one wind cycle', () => {
  const { root, piece } = fixture()
  const fields = steppe(root, () => null, null)
  const anchors = []
  const town = cities(piece, anchors)
  const flags = pennants(root, anchors)
  const signal = root.getObjectByName('Signal pennants')
  const hero = { z: 44, avaraQuest: 0 }
  for (const t of [50, 83, 100, 121]) {
    const wind = windAt(t)
    fields.update(t, hero, wind.gust ? 1 : 0)
    town.update({ time: t }, hero, t, wind.gust ? 1 : 0)
    flags(t, wind)
    const white = wind.warning || wind.gust
    assert.equal(signal.material.color.getHex() === 0xffffff, white)
    for (const [index, [x, , z]] of anchors.entries()) {
      if (![44, -84].includes(z)) continue
      const pos = signal.geometry.attributes.position
      const tip = ((index + 1) * pos.count) / anchors.length - 1
      const dx = pos.getX(tip) - x,
        dz = pos.getZ(tip) - z
      if (white) assert.ok(Math.abs(dz) > Math.abs(dx) && Math.sign(dz) === -Math.sign(z))
      else assert.ok(dx > Math.abs(dz))
    }
  }
  check(root)
})

test('A wing follows each interpolated mage rather than lagging behind the network position', () => {
  const { root, piece } = fixture()
  const fly = riders(root, piece, (p) => p.rendered)
  const a = { gust: 3, x: AVARA, z: -20 },
    b = { gust: -1.5, x: AVARA, z: 12 }
  const w = { players: { a, b } }
  fly(w, 10)
  a.rendered = { x: AVARA, y: 30, z: -19 }
  root.updateMatrixWorld()
  const [north, south] = root.children
  assert.equal(north.position.z, -19)
  assert.equal(north.position.y, 32.52)
  assert.equal(south.position.z, 12)
  assert.equal(south.rotation.y, Math.PI)
  a.gust = b.gust = 0
  fly(w, 11)
  assert.ok(!north.visible && !south.visible)
  check(root)
})

test('Each striped floor mask agrees with server damage and disappears before the strike', () => {
  for (const zone of [1, 2]) {
    const { root, piece } = fixture(zone)
    const draw = halls(zone, root, piece)
    const w = { time: 80, avara: createAvara() }
    const state = avaraFight(w, zone)
    const strip = root.children.find((o) => o.renderOrder === 2)
    draw(w)
    assert.ok(!strip.visible)
    Object.assign(state, { phase: 'warning', remaining: 1 })
    draw(w)
    assert.ok(strip.visible)
    const pos = strip.geometry.attributes.position
    const intervals = alarmBounds(zone)
    assert.equal(pos.count, 4 * intervals.length)
    for (const [index, [x, width]] of intervals.entries()) {
      assert.equal(pos.getX(index * 4), x - width / 2)
      assert.equal(pos.getX(index * 4 + 3), x + width / 2)
      assert.equal(pos.getZ(index * 4), -64)
      assert.equal(pos.getZ(index * 4 + 3), -20)
    }
    for (let x = -23.75; x < 24; x += 0.25)
      assert.equal(
        intervals.some(([u, w]) => Math.abs(x - u) < w / 2),
        avaraHazard({ x: avaraCenters[zone] + x, z: -42 }, zone),
      )
    state.phase = 'strike'
    draw(w)
    assert.ok(!strip.visible)
    const camera = new T.PerspectiveCamera()
    camera.rotation.x = -0.83
    camera.updateMatrixWorld()
    draw(w, null, 0, 0, camera)
    for (const obj of root.children.filter((o) => o.position.y > 4)) assert.ok(!obj.visible)
    check(root)
  }
})
