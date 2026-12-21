import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { walkable, height } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { lensClearance } from '../src/render/lens-clearance.js'
import { masonryKit } from '../src/render/world/masonry.js'
import {
  MIRETH,
  GROVE,
  NURSERY,
  roots,
  mirethCenters,
  rooted,
  beds,
} from '../src/expeditions/mireth/mireth-plan.js'
import { createMireth } from '../src/expeditions/mireth/mireth.js'
import { cityPiers, mirethLots, cityCuts } from '../src/expeditions/mireth/mireth-obstacles.js'
import { grade, spans } from '../src/expeditions/mireth/mireth-terrain.js'
import { bridgePanels, cityPanels, decking, canals } from '../src/expeditions/mireth/mireth-canals.js'
import { submergedForest } from '../src/expeditions/mireth/mireth-cypress.js'
import { cities } from '../src/expeditions/mireth/mireth-cities.js'
import { halls, reflectionTrail } from '../src/expeditions/mireth/mireth-halls.js'

test('Mireth route stations, the centre causeway, guards and both alternatives remain accessible', () => {
  for (const r of roots) {
    assert.ok(walkable(r.x, r.z), r.name)
    if (!r.zone) assert.ok(pathTo(roots[0], r, 1.52), r.name)
  }
  for (let z = -680; z <= 680; z += 0.25) {
    assert.ok(walkable(MIRETH, z), 'causeway ' + z)
    assert.equal(height(MIRETH, z), grade(z))
  }
  for (const [zone, x] of mirethCenters.entries()) {
    for (const z of zone ? [0] : [433, 72, -419])
      for (const offset of [-4, 4]) assert.ok(walkable(x + offset, z))
  }
  for (const [a, b] of spans) {
    for (const dx of [-12, 12])
      for (let z = b; z <= a; z += 0.5) {
        const x = MIRETH + dx
        assert.ok(walkable(x, z))
        assert.ok(Math.abs(height(x, z) - height(x, z + 0.5)) < 0.32)
      }
    const mid = (a + b) * 0.5
    assert.ok(height(MIRETH + 12, mid) > height(MIRETH - 12, mid) + 6)
    assert.equal(walkable(MIRETH + 7, mid), false)
    for (const z of [a, b]) assert.equal(walkable(MIRETH + 7, z), true)
  }
})
test('Moored barges sit in water cuts and the camera clears every tower', () => {
  const lens = lensClearance()
  for (const [x, z] of cityCuts) assert.equal(walkable(MIRETH + x, z), false)
  for (const [u, z, w] of mirethLots) {
    assert.equal(walkable(MIRETH + u, z), false)
    const wall = MIRETH + u - Math.sign(u) * w * 0.5
    assert.ok(lens(wall - 2 * Math.sign(u), z, 5 * Math.sign(u), 0, 1.3) < 0.53)
  }
})
test('Canopy and city panels have finite area, share borders and never bridge a flooded street', () => {
  for (const panels of [...cityPiers.map((p) => cityPanels(...p)), ...spans.map((p) => bridgePanels(...p))]) {
    assert.ok(panels.every(([, w, a, b]) => w > 0 && b > a))
    for (const [u, z] of cityCuts)
      assert.ok(!panels.some(([x, w, a, b]) => Math.abs(u - x) < w / 2 && z > a && z < b))
    const g = decking(panels)
    const p = g.attributes.position
    assert.ok(p.array.every(Number.isFinite))
    for (let i = 1; i < p.count; i += 6)
      assert.ok(Math.abs(height(MIRETH + p.getX(i), p.getZ(i)) - p.getY(i)) < 0.001)
    g.dispose()
  }
})

const surface = () => null
function fixture(zone = 0) {
  const kit = masonryKit(surface, () => new T.Group())
  const root = new T.Group()
  function piece(draw, x = 0, z = 0) {
    const b = kit.region(mirethCenters[zone] + x, z, !!zone)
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
    const g = o.geometry
    if (!g) return
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
    if (g.index) assert.ok(g.index.array.every((v) => v < g.attributes.position.count))
    if (o.instanceMatrix) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  })
}
test('Both city districts, the drowned streets and instanced cypresses have finite bounds', () => {
  const { root, piece } = fixture()
  const towns = cities(root, piece),
    river = canals(root, piece, surface, {}),
    woods = submergedForest(root, surface, null)
  for (const t of [0, 96, 124, 151]) {
    const hero = { x: MIRETH, z: 640, mirethQuest: 1, lamps: t % 4 }
    towns.tick({}, hero, t)
    woods.tick(t, hero)
    river.flow(t)
  }
  check(root)
})
test('Both underground gardens show the exact shelter shapes only during warning', () => {
  for (const zone of [1, 2]) {
    const { root, piece } = fixture(zone)
    const draw = halls(zone, root, piece, surface, null)
    const w = { mireth: createMireth(), enemies: [] }
    const f = zone === 1 ? w.mireth.grove : w.mireth.nursery
    const mask = root.children.find((c) => c.renderOrder === 3)
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    mask.material.onBeforeCompile(shader)
    assert.deepEqual(shader.uniforms.ring.value.toArray(), [rooted.u, rooted.z, rooted.r])
    assert.deepEqual(shader.uniforms.bed.value.toArray(), [
      beds[1].u,
      beds[1].z,
      beds[1].halfX,
      beds[1].halfZ,
    ])
    for (const phase of ['idle', 'warning', 'strike']) {
      f.phase = phase
      draw(w, { x: mirethCenters[zone], z: -30 }, 22, 0.05)
      assert.equal(mask.visible, phase === 'warning')
    }
    check(root)
  }
  assert.ok(height(NURSERY + 5, -30) > height(NURSERY, -30))
})
test('Liora’s mirror trail uses recorded world samples rather than the next hero position', () => {
  const root = new T.Group(),
    draw = reflectionTrail(root)
  const e = {
    mirethBoss: 1,
    hp: 1,
    mirrorTrace: {
      trail: [
        { x: GROVE - 4, z: -32 },
        { x: GROVE - 4.5, z: -33 },
      ],
    },
  }
  const w = { enemies: [e] }
  draw(w)
  const dots = root.children[0]
  assert.equal(dots.count, 2)
  const m = new T.Matrix4()
  dots.getMatrixAt(1, m)
  assert.equal(m.elements[12], -4.5)
  assert.equal(m.elements[14], -33)
  e.hp = 0
  draw(w)
  assert.equal(dots.count, 0)
})
