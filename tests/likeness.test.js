import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'

// Inspect the same rig that runs in the world. The iris has angular UVs
// around a radial grid. Sharing the seam vertex would interpolate all the
// way from 1 to 0 across a triangle, making a visible fan of stray fibres.
for (const lineage of ['human', 'darkElf', 'dwarf']) {
  test(`${lineage} corneas meet the lids and preserve their dimensions between portrait and battle`, () => {
    const actor = createActor('mage')
    try {
      const head = actor.root.getObjectByName('mageHead')
      for (const appearance of ['woman', 'man']) {
        let reference
        for (const portrait of [true, false]) {
          actor.animate(0.52, 0.03, { appearance, portrait, [lineage]: true })
          const { attributes, index } = head.geometry
          const { position, finish, skinIndex, skinWeight } = attributes
          const iris = (i) => finish.getY(i) === -6 && finish.getZ(i) >= 0
          const dimensions = []
          for (const s of [-1, 1]) {
            const rim = []
            const sclera = []
            const lids = []
            const pupil = []
            for (let i = 0; i < position.count; i++) {
              if (s * position.getX(i) <= 0) continue
              if (head.skeleton.bones[skinIndex.getX(i)].name === 'pupils')
                assert.ok(finish.getY(i) < 0.9, 'corneal reflection must stay clear of school dye')
              if (iris(i) && finish.getW(i) === 1) rim.push(i)
              if (finish.getY(i) === -5) sclera.push(i)
              // At the pupil centre both margins must sit in front of the
              // curved iris, even though its upper arc runs under the lid.
              if (Math.abs(s * position.getX(i) - 0.051) > 0.0005) continue
              if (iris(i)) pupil.push(i)
              if (
                Math.abs(finish.getY(i) + 2.14) < 0.001 &&
                skinWeight.getX(i) > 0.99 &&
                head.skeleton.bones[skinIndex.getX(i)].name === 'lids'
              )
                lids.push(i)
            }
            const x = (i) => s * position.getX(i)
            const y = (i) => position.getY(i)
            const span = (a) => Math.max(...a) - Math.min(...a)
            const diameter = span(rim.map(x))
            const aperture = span(lids.map(y))
            assert.ok(diameter > 0.021 && diameter < 0.026)
            assert.ok(aperture > 0.017 && aperture < diameter)
            assert.ok(span(sclera.map(x)) > 2.3 * diameter)
            assert.equal(lids.length, 2)
            for (const lid of lids) {
              const beneath = pupil.filter((i) => Math.abs(y(i) - y(lid)) < 0.0012)
              assert.ok(beneath.length > 0, 'uncovered iris edge')
              assert.ok(beneath.every((i) => position.getZ(i) < position.getZ(lid) - 0.0005))
            }
            dimensions.push(diameter, aperture)
          }
          if (reference) dimensions.forEach((v, i) => assert.ok(Math.abs(v - reference[i]) < 0.0007))
          reference = dimensions
          for (let i = 0; i < index.count; i += 3) {
            if (!iris(index.getX(i))) continue
            const u = [0, 1, 2].map((j) => finish.getZ(index.getX(i + j)))
            assert.ok(Math.max(...u) - Math.min(...u) < 0.06, 'iris seam crosses the angular texture')
          }
        }
      }
    } finally {
      actor.dispose()
    }
  })
}
