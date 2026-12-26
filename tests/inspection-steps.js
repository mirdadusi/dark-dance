import assert from 'node:assert/strict'
import { Bone, PlaneGeometry, Ray, Vector3 } from 'three'
import { createActor, riggedMesh } from '../src/render/actors/actors.js'
import { cuirass } from '../src/render/actors/cuirass.js'
import { compactSkin } from '../src/render/actors/patch-index.js'
import { finishNow } from '../src/render/slices.js'
import { patternCache } from '../src/render/actors/pattern-cache.js'
import { inspectionGeometry } from '../src/render/inspection.js'

// Read linear vertex pigment before lighting, glare and exposure. Sample
// the two eyes separately so a healthy eye cannot hide a missing band.
function irisBands({ position, color, finish }, side) {
  const sums = [0, 0, 0, 0, 0, 0]
  const n = [0, 0, 0, 0, 0, 0]
  for (let i = 0; i < finish.count; i++) {
    if (side * position.getX(i) <= 0 || finish.getY(i) !== -6) continue
    const radius = finish.getW(i)
    if (radius > 0.85 && radius < 0.98) continue
    const band = radius <= 0.25 ? 0 : radius <= 0.45 ? 1 : radius <= 0.85 ? 2 : 3
    const light = 0.21 * color.getX(i) + 0.72 * color.getY(i) + 0.07 * color.getZ(i)
    sums[band] += light
    n[band]++
    if (band === 2) {
      const row = position.getY(i) > 1.98548 ? 4 : 5
      sums[row] += light
      n[row]++
    }
  }
  return sums.map((sum, i) => sum / n[i])
}

// Cast radially out through the actual triangles. Sampling only the
// analytical profile misses the flatter chord between compact vertices.
function clearances({ index, attributes }, sections) {
  const points = Array.from({ length: attributes.position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(attributes.position, i))
  const used = new Set(index.array)
  const distances = []
  for (const { first, end, details } of sections) {
    const faces = []
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i)
      if (a >= first && a < end)
        faces.push([points[a], points[index.getX(i + 1)], points[index.getX(i + 2)]])
    }
    const hit = new Vector3()
    for (const i of details) {
      if (!used.has(i)) continue
      const p = points[i]
      const ray = new Ray(new Vector3(0, p.y, 0), new Vector3(p.x, 0, p.z).normalize())
      assert.ok(faces.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit)), 'trim outside plate')
      distances.push(1000 * (p.dot(ray.direction) - hit.dot(ray.direction)))
    }
  }
  return distances
}

export const inspectionSteps = {
  'the six existing mage faces in portrait and play'(c) {
    c.faces = []
    const mage = createActor('mage')
    try {
      const head = mage.root.getObjectByName('mageHead')
      for (const appearance of ['woman', 'man']) for (const lineage of [{}, { darkElf: true }, { dwarf: true }]) {
        for (const portrait of [true, false]) {
          mage.animate(1, 1 / 30, { appearance, portrait, ...lineage })
          const { finish, skinIndex } = head.geometry.attributes
          const pupils = head.skeleton.bones.findIndex(b => b.name === 'pupils')
          for (let i = 0; i < skinIndex.count; i++) {
            if (skinIndex.getX(i) === pupils)
              assert.equal(finish.getY(i), -6, 'leave corneal reflections to the lights')
          }
          c.faces.push(head.geometry.attributes)
        }
      }
    } finally { mage.dispose() }
  },
  'I measure the pigment from each pupil to its outer ring'(c) {
    c.bands = c.faces.flatMap(face => [-1, 1].map(side => irisBands(face, side)))
  },
  'an inner iris band separates the dark pupil from the dark rim on both meshes'({ bands }) {
    assert.equal(bands.length, 24)
    for (const [pupil, inner, outer, rim, upper, lower] of bands) {
      assert.ok(inner > 4 * pupil && inner < outer, JSON.stringify({ pupil, inner, outer }))
      assert.ok(outer > 3 * rim)
      assert.ok(upper < 0.7 * lower, 'the upper lid must shade the iris')
    }
  },
  'a mage wearing three overlapping decorated plates'(c) {
    const panel = [0xffe6d9, 0.51], trim = [0xffcd6c, 0.53]
    c.sections = []
    c.mesh = riggedMesh({ spine: new Bone() }, g => {
      // Tag vertices while the builder emits each plate. The 8 by 2
      // rings surround rivets. The 9 and 13 column patches form leaves.
      const grid = g.grid.bind(g)
      g.grid = (material, columns, rows, ...args) => {
        const first = g.vertexCount
        grid(material, columns, rows, ...args)
        if (material === panel) c.sections.push({ first, end: g.vertexCount, details: [] })
        else if ((columns === 8 && rows === 2) || columns === 9 || columns === 13) {
          for (let i = first; i < g.vertexCount; i++) c.sections.at(-1).details.push(i)
        }
      }
      finishNow(cuirass(g, 1, panel, trim))
      c.patches = g.patches
    })
  },
  'the mesh changes from the full to the compact index'(c) {
    const full = c.mesh.geometry
    const compact = compactSkin(full, c.patches)
    c.measures = [full, compact].map(geometry => clearances(geometry, c.sections))
    assert.ok(full.index.count <= 8480 * 3 && compact.index.count <= 2752 * 3)
    c.mesh.skeleton.dispose()
    full.dispose()
  },
  'the rivet surrounds and braided leaves clear their own plate on both meshes'({ measures }) {
    assert.deepEqual(measures.map(d => d.length), [3360, 1440])
    // Allow room for the curve approximated by a 16-sided ring, while
    // rejecting intersections and detached ornaments in either mesh.
    for (const [i, d] of measures.entries()) {
      const min = Math.min(...d), max = Math.max(...d)
      assert.ok(min > 0.3 && max < (i ? 9.5 : 7), JSON.stringify({ min, max }))
    }
  },
  'an inspected robe shared by the mirror and a mage in the world'(c) {
    // A one-byte idle budget forces deterministic eviction on the last release.
    c.cache = patternCache(1)
    c.robe = new PlaneGeometry(1, 1)
    c.robe.userData.garmentIndices = 3
    c.cache.set('robe', c.robe)
    c.mirror = {}
    c.mage = {}
    c.cache.attach(c.mirror, c.robe)
    c.cache.attach(c.mage, c.robe)
    c.close = inspectionGeometry(c.mirror.geometry, 'armor')
    c.retired = 0
    c.close.addEventListener('dispose', () => c.retired++)
  },
  'the mirror changes outfits and the last wearer leaves the cache over budget'(c) {
    c.cache.release(c.mirror)
    c.afterChange = c.retired
    c.secondView = inspectionGeometry(c.mage.geometry, 'face')
    c.cache.release(c.mage)
  },
  'the close-up survives the mirror change and retires once with its robe'(c) {
    assert.equal(c.afterChange, 0)
    assert.equal(c.secondView, c.close)
    assert.equal(c.cache.has('robe'), false)
    assert.equal(c.retired, 1)
    c.robe.dispose()
    assert.equal(c.retired, 1)
    assert.notEqual(inspectionGeometry(c.robe, 'armor'), c.close)
    c.robe.dispose()
  },
}
