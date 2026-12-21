import test from 'node:test'
import * as T from 'three'
import { masonryKit } from '../src/render/world/masonry.js'
import { cities } from '../src/expeditions/dhoram/dhoram-cities.js'
import { gorge, shelfGeometry, flutes } from '../src/expeditions/dhoram/dhoram-gorge.js'
import { dhoramWidth, dhoramLots, deckHalfLength } from '../src/expeditions/dhoram/dhoram-obstacles.js'
import { hall, alarmBounds } from '../src/expeditions/dhoram/dhoram-halls.js'
import { bridges } from '../src/expeditions/dhoram/dhoram-bridges.js'
import { createDhoram, dhoramHazard, dhoramFight } from '../src/expeditions/dhoram/dhoram.js'
import assert from 'node:assert/strict'
import {
  bells,
  cage,
  DHORAM,
  dhoramCenters,
  flashTimes,
  stormSpans,
  exposed,
} from '../src/expeditions/dhoram/dhoram-plan.js'
import { walkable, height } from '../src/world/land.js'
import { climate } from '../src/world/climate.js'
import { ridge } from '../src/expeditions/dhoram/dhoram-terrain.js'

test('Dhoram supports every landing, station, guard spawn and a continuous graded road', () => {
  const points = [...bells, cage]
  for (const s of [-1, 1])
    for (const [zone, z] of [
      [0, 205],
      [0, -96],
      [0, -219],
      [1, 0],
      [2, 0],
    ])
      points.push({ x: dhoramCenters[zone] + s * 4, z })
  for (const { x, z } of points) {
    assert.ok(walkable(x, z), 'Blocked position at ' + x + ',' + z)
    assert.ok(Number.isFinite(height(x, z)))
  }
  for (let z = -320; z <= 320; z += 0.5) {
    assert.ok(walkable(DHORAM, z), 'Road blocked at ' + z)
    assert.equal(height(DHORAM, z), ridge(0, z))
    assert.ok(Math.abs(ridge(0, z) - ridge(0, z + 0.5)) < 0.2)
  }
})
test('Covered walks avoid each strike, while lightning peaks at the authoritative instant', () => {
  for (const [i, span] of stormSpans.entries()) {
    for (let z = span - 18; z <= span + 18; z += 0.25)
      for (const x of [DHORAM - 6.75, DHORAM + 6.75]) {
        assert.ok(walkable(x, z), 'Covered walk blocked at ' + x + ',' + z)
        assert.ok(!exposed({ x, z }, i))
        assert.equal(height(x, z), height(DHORAM, span))
      }
    const p = { x: DHORAM, z: span }
    const time = flashTimes[i]
    assert.ok(exposed(p, i))
    assert.equal(climate({ time }, p).strike, 0)
    assert.ok(climate({ time }, p).flash > 0.75)
    assert.ok(climate({ time: time - 2 }, p).flash < 0.1)
  }
})

test('Dhoram city foundations sit entirely on the shelf and block movement', () => {
  for (const [x, v, w, d] of dhoramLots) {
    assert.ok(!walkable(x + DHORAM, v))
    for (let z = v - d / 2; z <= v + d / 2; z += 0.5) {
      const edge = Math.abs(x) + w / 2
      assert.ok(edge < dhoramWidth(0, z), 'Unsupported lot at ' + x + ',' + v)
      assert.ok(Math.abs(ridge(edge, z) - ridge(x, v)) < 0.1, 'Uneven lot at ' + x + ',' + v)
    }
  }
})

function checkGeometry(g) {
  const size = g.getAttribute('position').count
  assert.ok(size > 0)
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count, size)
    assert.ok(attr.array.every(Number.isFinite))
  }
  if (g.index) assert.ok(g.index.array.every((i) => i < size))
}

test('Dhoram procedural meshes have finite attributes, valid indices and upward-facing paving', () => {
  checkGeometry(flutes(3581, 0, 66))
  const z = stormSpans[0] + deckHalfLength
  const g = shelfGeometry(z, z + 66)
  checkGeometry(g)
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      v = position.getZ(i)
    if (Math.abs(x) > dhoramWidth(0, v) - 0.1) continue
    assert.ok(normal.getY(i) > 0.75)
    assert.ok(Math.abs(position.getY(i) - height(DHORAM + x, v)) < 0.001)
  }
})

// No browser or GPU needed. Exercise real material batching and transform
// updates with local placeholders for the image loader and flare sprite.
test('Bridge and dungeon warnings follow simulation time and match the actual danger zones', () => {
  const kit = masonryKit(
    () => null,
    () => new T.Group(),
  )
  const w = { dhoram: createDhoram(), time: 1 }
  for (const [zone, cx] of dhoramCenters.entries()) {
    const root = new T.Group()
    const piece = (draw, x = 0, z = 0) => {
      const b = kit.region(cx + x, z, !!zone)
      draw(b)
      const { group } = b.finish()
      group.position.x = x
      root.add(group)
      return group
    }
    if (!zone) {
      const flow = gorge(root, piece, () => null)
      flow(w.time)
      cities(piece)
      const shelves = root.children.filter((m) => m.name === 'Black basalt shelf')
      assert.equal(shelves.length, stormSpans.length + 1)
      for (const shelf of shelves) {
        const { position } = shelf.geometry.attributes
        const first = position.getZ(0)
        const last = position.getZ(position.count - 1)
        assert.ok(first < last)
        assert.ok(stormSpans.every((z) => first >= z + deckHalfLength || last <= z - deckHalfLength))
      }
    }
    const show = zone ? hall(zone, root, piece) : bridges(root, piece)
    const strips = root.children.filter((m) => m.renderOrder === 2)
    if (zone) {
      const f = dhoramFight(w, zone)
      show(w)
      assert.equal(strips[0].visible, false)
      Object.assign(f, { phase: 'warning', remaining: 1 })
      show(w)
      assert.equal(strips[0].visible, true)
      for (let x = -23.75; x < 24; x += 0.5) {
        assert.equal(
          alarmBounds(zone).some(([u, b]) => Math.abs(x - u) < b / 2),
          dhoramHazard({ x: cx + x, z: -42 }, zone),
        )
      }
    } else {
      for (const [index, t] of flashTimes.entries()) {
        show(t - 1)
        assert.deepEqual(
          strips.map((m) => m.visible),
          stormSpans.map((_, i) => i === index),
        )
        show(t)
        assert.ok(strips.every((m) => !m.visible))
      }
    }
    root.updateMatrixWorld()
    root.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      if (o.geometry) checkGeometry(o.geometry)
    })
  }
})
