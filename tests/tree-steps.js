import { masonryKit } from '../src/render/world/masonry.js'
import { ruinVisibility } from '../src/render/world/ruin-sightlines.js'
import assert from 'node:assert/strict'
import { InstancedMesh, BoxGeometry, MeshLambertMaterial, Matrix4, Vector4 } from 'three'
import { treeVisibility, rockVisibility, instanceCover } from '../src/render/world/tree-sightlines.js'

const focus = { x: 0, y: 1.08, z: 0 }
export const treeSteps = {
  'a low camera following a mage past a fir'(c) {
    c.eye = { x: 0, y: 1.6, z: 9 }
  },
  'the line of sight moves from the trunk to open ground'(c) {
    c.values = Array.from({ length: 41 }, (_, i) => treeVisibility(c.eye, focus, i / 10, 0, 4, 1, true))
  },
  'the whole fir fades back progressively and the tree behind the mage stays solid'({ values, eye }) {
    assert.equal(values[0], 0)
    assert.equal(values.at(-1), 1)
    assert.ok(values.every((v, i) => !i || (v >= values[i - 1] && v - values[i - 1] < 0.25)))
    assert.equal(treeVisibility(eye, focus, 0, 0, -2, 1, true), 1)
    assert.equal(treeVisibility(eye, focus, 0, 0, 12, 1, true), 1)
  },
  'a steep camera above an ash'(c) {
    c.eye = { x: 0, y: 11, z: 6 }
  },
  'the sightline crosses the crown above the mage'(c) {
    c.pair = [0, 5].map(x => treeVisibility(c.eye, focus, x, 0, 2.5, 1, false))
  },
  'the obscuring ash clears while a neighbouring tree remains'({ pair }) {
    assert.deepEqual(pair, [0, 1])
  },
  'the same route passes granite of different heights'(c) {
    c.rock = [[0, 0.6], [0, 4], [6, 4]].map(([x, h]) => rockVisibility(c.eye, focus, x, 0, 4, h, 1.5))
  },
  'only a tall outcrop across the sightline recedes'({ rock }) {
    assert.deepEqual(rock, [1, 0, 1])
  },
  'one of three trunks is partway through its fade'(c) {
    const mesh = c.mesh = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial(), 3)
    const matrix = new Matrix4()
    for (const [i, x] of [0, 1.5, 6].entries()) mesh.setMatrixAt(i, matrix.makeTranslation(x, 0, 4))
    c.update = instanceCover(mesh, true)
    c.update(c.eye, focus, new Vector4(0, 0, 0, 0))
  },
  'only that trunk blends with the background and the extra draw stops when clear'({ mesh, update }) {
    const fade = mesh.children[0]
    assert.ok(fade?.material.transparent)
    assert.equal(fade.material.depthWrite, false)
    assert.equal(fade.castShadow, false)
    assert.equal(fade.count, 1)
    assert.equal(fade.instanceMatrix.array[12], 1.5)
    assert.equal(mesh.material.transparent, false)
    assert.deepEqual([...mesh.geometry.attributes.instanceCover.array], [0, 0, 255])
    update({ x: 0, y: 1.6, z: -9 }, focus, new Vector4(0, 0, 0, 0))
    assert.equal(fade.count, 0)
    assert.equal(fade.visible, false)
    assert.deepEqual([...mesh.geometry.attributes.instanceCover.array], [255, 255, 255])
  },
  'a stone section passes from the sightline to the edge of the view'(c) {
    c.stones = [0, 1, 3.95].map(x => ruinVisibility(c.eye, focus, {
      min: { x: x - .65, y: 0, z: 3.35 }, max: { x: x + .65, y: 2.4, z: 4.65 },
    }))
  },
  'the section moves from hidden through a smooth fade to fully solid'({ stones }) {
    assert.equal(stones[0], 0)
    assert.ok(stones[1] > 0 && stones[1] < 1)
    assert.equal(stones[2], 1)
  },
  'two facades in the same masonry batch'(c) {
    const kit = c.kit = masonryKit(() => null, () => null)
    kit.focus.value.copy(focus)
    const b = kit.region(0, 0)
    for (const x of [1.165, 6]) {
      b.footprint(x, 4, 2, 1)
      b.box('stone', 0x9ca8bc, x, 1.5, 4, 2, 3, 1)
    }
    c.wall = b.finish().group.children[0]
  },
  'the camera moves past the first house'(c) {
    c.street = [.8, 0, -.8].map(x => {
      c.kit.sightline({ x, y: 1.6, z: 8 })
      return [...c.kit.opacities.value.slice(1, 3), c.wall.children[0]?.visible]
    })
  },
  'only that house fades and the blend pass stops at the clear end'({ wall, street }) {
    assert.deepEqual(street, [[0, 1, false], [.5, 1, true], [1, 1, false]])
    const [fade] = wall.children
    assert.equal(fade.geometry, wall.geometry)
    assert.equal(fade.material.transparent, true)
    assert.equal(fade.material.depthWrite, false)
    assert.equal(fade.castShadow, false)
    assert.equal(wall.castShadow, true)
  },
}
