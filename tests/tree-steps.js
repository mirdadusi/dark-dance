import assert from 'node:assert/strict'
import { treeVisibility, rockVisibility } from '../src/render/world/tree-sightlines.js'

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
}
