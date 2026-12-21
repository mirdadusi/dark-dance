import test from 'node:test'
import assert from 'node:assert/strict'
import { pathTo, followGuide, walkGuide } from '../src/world/paths.js'
import { voyageTarget } from '../src/expeditions/expedition-ui.js'
import { MIRETH, roots } from '../src/expeditions/mireth/mireth-plan.js'
import { walkable } from '../src/world/land.js'

test('The guide keeps its last turn until the mage is within reach of the bench', () => {
  const goal = roots[8],
    p = { ...roots[24], hp: 100 },
    guide = walkGuide(p, goal, 1.65, goal.name)
  // Reproduce a final position inside the corner tolerance but outside interaction range.
  guide.steps = [{ x: MIRETH + 5.5, z: -176.5 }]
  Object.assign(p, { x: MIRETH + 5.5, z: -176.3 })
  assert.ok(followGuide(p, guide, 1000)?.z < 0)
  p.z = -176.48
  assert.equal(followGuide(p, guide, 1050), null)
})

test('A selected bank remains the guide route between piers even on spans longer than the local path grid', () => {
  for (const marker of [24, 25]) {
    const lane = roots[marker].x
    for (const [from, to, check] of [
      [0, marker, 450],
      [marker, 8, 90],
      [marker, 10, -400],
      [10, marker, -340],
      [marker, 0, 490],
    ]) {
      const start = roots[from],
        goal = voyageTarget(start, 'root' + to)
      const path = pathTo(start, goal, goal.range)
      assert.ok(path?.length)
      let a = start,
        checked = false
      for (const b of path) {
        const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 5)
        for (let i = 1; i <= n; i++) {
          const x = a.x + ((b.x - a.x) * i) / n,
            z = a.z + ((b.z - a.z) * i) / n
          assert.ok(walkable(x, z), 'crosses water ' + x + ',' + z)
          if (Math.abs(z - check) < 0.2) {
            checked = true
            assert.ok(
              Math.abs(x - lane) < 1,
              'expected bank ' + (lane - MIRETH) + ' on ' + from + ' to ' + to + ', used ' + (x - MIRETH),
            )
          }
        }
        a = b
      }
      assert.ok(checked)
    }
  }
})
