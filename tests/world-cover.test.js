import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cataracts } from '../src/render/world/cascade.js'
import { waystones } from '../src/render/world/waystones.js'
import { fauna } from '../src/render/world/fauna.js'
import { basins } from '../src/world/fallbanks.js'
import { plinths } from '../src/world/ranges.js'
import { height } from '../src/world/land.js'

const sprite = () => new T.Sprite(new T.SpriteMaterial())
const surface = () => new T.Texture()

test('A waystone and its gem recede together, leaving its arrival circle and other materials alone', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const build = waystones(scene, surface, sprite, sprite, camera)
  let step = build.next()
  while (!step.done) step = build.next()
  const { x, z } = plinths[0]
  const [stone, seal, neighbour] = scene.children
  const [pillar, crown, gem, glow] = stone.children
  const solid = pillar.material
  function orbit(dx) {
    camera.position.set(x + dx, height(x, z) + 1.5, z + 3)
    step.value(x, z - 3, 0)
  }
  orbit(0)
  assert.ok(!stone.visible && seal.visible)
  orbit(2.4)
  assert.ok(stone.visible && pillar.material.opacity > 0 && pillar.material.opacity < 1)
  assert.equal(pillar.material.opacity, crown.material.opacity)
  assert.equal(pillar.material.opacity, gem.material.opacity)
  assert.ok(glow.material.opacity < pillar.material.opacity)
  assert.equal(pillar.material.map, solid.map)
  assert.equal(neighbour.children[0].material, solid)
  orbit(9)
  assert.equal(pillar.material, solid)
  assert.equal(stone.children.length, 4)
})

test('The same skinned deer can cross the lens, hide and return without a second animal draw', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const tick = fauna(scene, camera)
  const hero = { x: 2, z: -9 }
  const sample = () => tick(hero, { time: 1, players: { hero } }, 1, -1, { kind: 'storm' })
  camera.position.set(2, 1.6, -13)
  sample()
  const deer = scene.children.find(o => o.isSkinnedMesh && o.visible)
  const solid = deer.material
  const { x, y, z } = deer.position
  camera.position.set(2 * x - hero.x, 2 * y - height(hero.x, hero.z) + 1.08, 2 * z - hero.z)
  sample()
  assert.equal(deer.material.visible, false)
  camera.position.set(2, 1.6, -13)
  sample()
  assert.equal(deer.material, solid)
  assert.equal(scene.children.filter(o => o.isSkinnedMesh && o.visible).length, 1)
})

test('Both waterfall banks limit soft transitions to the affected parts and reuse textures and vertices', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const update = cataracts(scene, surface, sprite, sprite, { value: 0 }, { value: null }, null, camera)
  for (const { x, z } of basins) {
    const visit = dx => {
      camera.position.set(x + dx, 2.8, z - 5)
      update(x + 8, z + 2, 1)
    }
    visit(6)
    const rock = scene.children[0].children.find(o => o.material?.map && o.isMesh)
    const mask = rock.geometry.getAttribute('ledgeOpacity')
    assert.ok(mask && mask.array.includes(0) && mask.array.includes(255))
    const [fade] = rock.children
    assert.ok(fade.visible && fade.geometry.drawRange.count < mask.count)
    assert.equal(fade.geometry.attributes.position, rock.geometry.attributes.position)
    assert.equal(fade.material.map, rock.material.map)
    const version = mask.version
    visit(6)
    assert.equal(mask.version, version)
    camera.position.set(x + 8, 2.8, z + 20)
    update(x + 8, z + 13, 1)
    assert.ok(!fade.visible && mask.array.every(n => n === 255))
  }
})

test('Waterfalls prepare real materials without allocating ledges or drawing during normal travel', () => {
  const scene = new T.Scene(), batches = []
  const update = cataracts(scene, surface, sprite, sprite, { value: 0 }, { value: null }, root => {
    assert.ok(root.children.length <= 2)
    for (const mesh of root.children) {
      assert.equal(mesh.geometry.getAttribute('position').count, 0)
      assert.equal(mesh.geometry.hasAttribute('normal'), !!mesh.isMesh)
    }
    batches.push(root.children.map(m => m.material))
  })
  for (let frame = 0; frame < 24; frame++) update(0, 0, frame / 60)
  assert.equal(batches.length, 0)
  for (let frame = 24; frame < 160; frame++) update(0, 0, frame / 60)
  assert.equal(scene.children.length, 0)
  const prepared = batches.flat()
  assert.equal(new Set(prepared).size, 10)
  // A changed lighting setup needs the same ten materials with new shader
  // bindings, even while the actual banks are detached.
  const again = [...update.lightingSamples()].flatMap(root => root.children.map(m => m.material))
  assert.deepEqual(again, prepared)
  assert.equal(scene.children.length, 0)
  const { x, z } = basins[0]
  update(x, z, 3)
  const live = new Set()
  scene.traverse(node => live.add(node.material))
  for (const material of prepared) assert.ok(live.has(material))
  for (let frame = 0; frame < 160; frame++) update(0, 0, 4 + frame / 60)
  assert.equal(batches.flat().length, prepared.length)
})

test('A direct arrival keeps every water sheet without regenerating the same grid, frond or face normals', t => {
  const { setIndex, computeVertexNormals } = T.BufferGeometry.prototype
  let grids, octahedra, slabs
  t.mock.method(T.BufferGeometry.prototype, 'setIndex', function (index) {
    if (this.type === 'PlaneGeometry' && this.parameters.widthSegments === 16) grids++
    return setIndex.call(this, index)
  })
  t.mock.method(T.BufferGeometry.prototype, 'computeVertexNormals', function () {
    if (this instanceof T.OctahedronGeometry) octahedra++
    if (!this.index && this.type === 'BufferGeometry' && this.attributes.position.count === 240) slabs++
    return computeVertexNormals.call(this)
  })
  const scene = new T.Scene()
  const update = cataracts(scene, surface, sprite, sprite, { value: 0 }, { value: null })
  for (const [i, { x, z }] of basins.entries()) {
    grids = octahedra = slabs = 0
    update(x, z, 0)
    const { geometry } = scene.children[0].children.find(mesh => mesh.geometry?.attributes.flow)
    const sheets = i === 0 ? 23 : 25
    assert.equal(geometry.attributes.position.count, sheets * 17 * 25)
    assert.equal(geometry.index.count, sheets * 16 * 24 * 6)
    assert.ok(geometry.index.array instanceof Uint16Array)
    assert.ok(grids <= 1, 'Expected one source plane per waterfall, saw ' + grids)
    // The arch has 15 glowing stones and 18 crystal pairs. The southern
    // bank adds two fern shapes which repeat along the lengths of 111 stems.
    assert.ok(octahedra <= 15 + 18 * 2 + i * 2, 'Unexpected octahedra ' + octahedra)
    assert.equal(slabs, 0, 'No extra generic normal pass over expanded rock triangles')
    const bank = scene.children[0].children.find(mesh => mesh.material?.map && mesh.isMesh)
    // Blocks in the entry arch keep their own normals. Only check the
    // first complete slab, expanded from 80 flat triangles.
    const sample = new T.BufferGeometry()
    const { position, normal } = bank.geometry.attributes
    sample.setAttribute('position', new T.BufferAttribute(position.array.subarray(0, 80 * 9), 3))
    computeVertexNormals.call(sample)
    assert.deepEqual(normal.array.subarray(0, 80 * 9), sample.attributes.normal.array)
  }
})
