import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { coverRuins, ruinSections, ruinVisibility } from '../src/render/world/ruin-sightlines.js'

const eye = { x: 0, y: 1.6, z: 9 }
const hero = { x: 0, y: 1.08, z: 0 }
const bounds = (x, z = 4) => new Box3(new Vector3(x - .65, 0, z - .65), new Vector3(x + .65, 2.4, z + .65))

test('An open arch, a ray over a brazier and objects beyond the subject stay visible', () => {
  const opening = [bounds(-2), bounds(2), new Box3(new Vector3(-2, 3, 3.35), new Vector3(2, 5, 4.65))]
  for (const box of opening) assert.equal(ruinVisibility(eye, hero, box), 1)
  assert.equal(ruinVisibility({ ...eye, y: 11 }, hero, bounds(0)), 1)
  for (const z of [-3, 12]) assert.equal(ruinVisibility(eye, hero, bounds(0, z)), 1)
  assert.equal(ruinVisibility(eye, hero, bounds(0)), 0)
  assert.equal(ruinVisibility({ ...eye, x: 9 }, hero, bounds(4)), 0)
})

test('A bounded fade shares the merged vertices and submits only the two connected pieces', () => {
  const chunks = Array.from({ length: 4 }, () => new BoxGeometry())
  const merged = mergeGeometries(chunks)
  const item = new Mesh(merged, new MeshStandardMaterial())
  const section = { alpha: 1, bounds: [bounds(1)], runs: [] }
  const owners = new WeakMap([[chunks[1], section], [chunks[2], section]])
  const compact = new WeakMap(chunks.map(chunk => [chunk, chunk.index.array.subarray(0, 6)]))
  const low = Uint16Array.from(chunks.flatMap((chunk, i) =>
    Array.from(compact.get(chunk), n => n + i * chunk.attributes.position.count)))
  ruinSections(item, chunks, owners, low, compact)
  assert.equal(item.children.length, 1)
  const [fade] = item.children
  assert.ok(!fade.visible)
  coverRuins([section], eye, hero, false)
  assert.ok(fade.visible && fade.material.transparent && !fade.material.depthWrite)
  assert.ok(fade.material.opacity > 0 && fade.material.opacity < 1)
  assert.equal(fade.geometry.attributes.position, merged.attributes.position)
  assert.equal(fade.geometry.index, merged.index)
  assert.deepEqual(fade.geometry.drawRange, { start: 36, count: 72 })
  const mask = merged.attributes.hiddenSection
  const states = () => chunks.map((g, i) => mask.getX(i * g.attributes.position.count))
  assert.deepEqual(states(), [0, 1, 1, 0])
  const version = mask.version
  coverRuins([section], eye, hero, true)
  assert.equal(fade.geometry.index.array, low)
  assert.deepEqual(fade.geometry.drawRange, { start: 6, count: 12 })
  assert.equal(mask.version, version)
  section.bounds = [bounds(0)]
  coverRuins([section], eye, hero, true)
  assert.ok(!fade.visible)
  assert.deepEqual(states(), [0, 1, 1, 0])
  section.bounds = [bounds(3)]
  coverRuins([section], eye, hero, false)
  assert.ok(!fade.visible)
  assert.deepEqual(states(), [0, 0, 0, 0])
})

test('a close column remains recognizable and a distant column still clears the lens', () => {
  const section = { alpha: 1, bounds: [bounds(0, .95)], runs: [] }
  coverRuins([section], eye, hero, false)
  assert.ok(section.alpha >= .1 && section.alpha <= .4)
  coverRuins([section], { ...eye, z: -9 }, hero, false)
  assert.equal(section.alpha, 1)
  section.bounds = [bounds(0, 4)]
  coverRuins([section], eye, hero, false)
  assert.equal(section.alpha, 0)
})
