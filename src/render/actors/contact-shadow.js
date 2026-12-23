import { Uint8BufferAttribute } from 'three'
import { finishNow } from '../slices.js'

// Bake once per shared outfit. A voxel counts as solid once, however many
// overlapping triangles land there. This keeps fine lashes and engraving
// from blotting out the face or cuirass. The grid never leaves the CPU.
const spare = new Map()

function boxFilter(from, into, stride, count) {
  // The four-cell empty border also prevents contributions wrapping to
  // adjacent rows or planes. After three passes the range is 0..27.
  for (let i = stride; i < count - stride; i++) {
    into[i] = from[i - stride] + from[i] + from[i + stride]
  }
}

export function bakeShelter(geometry) {
  return finishNow(shelterSteps(geometry))
}

export function* shelterSteps(geometry, reduced = false) {
  // The three filter passes scale with volume. Half the linear resolution
  // for low-detail outfits keeps the bake and scratch memory bounded.
  const resolution = reduced ? 44 : 88
  const capacity = (resolution + 10) ** 3
  const { position, normal } = geometry.attributes
  const shade = new Uint8BufferAttribute(position.count, 1, true)
  geometry.setAttribute('shelter', shade)
  if (position.count < 1500) return

  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const scale = resolution / Math.max(max.x - min.x, max.y - min.y, max.z - min.z)
  if (!Number.isFinite(scale)) return
  const width = Math.ceil((max.x - min.x) * scale) + 9
  const plane = width * (Math.ceil((max.y - min.y) * scale) + 9)
  const count = plane * (Math.ceil((max.z - min.z) * scale) + 9)
  // Lease both grids until this bake finishes. A portrait or another
  // resident may be built between slices, so the grids cannot be global.
  const grids = spare.get(capacity) ?? [new Uint8Array(capacity), new Uint8Array(capacity)]
  spare.delete(capacity)
  const [occupancy, work] = grids
  occupancy.fill(0, 0, count)
  work.fill(0, 0, count)
  const ox = 4 - min.x * scale,
    oy = 4 - min.y * scale,
    oz = 4 - min.z * scale
  const p = position.array
  const n = normal.array
  function cell(x, y, z) {
    return (
      Math.floor(x * scale + ox) + Math.floor(y * scale + oy) * width + Math.floor(z * scale + oz) * plane
    )
  }
  for (let i = 0; i < p.length; i += 3) occupancy[cell(p[i], p[i + 1], p[i + 2])] = 1
  const index = geometry.index?.array
  if (index) {
    for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i],
        b = 3 * index[i + 1],
        c = 3 * index[i + 2]
      occupancy[
        cell(
          (p[a] + p[b] + p[c]) / 3,
          (p[a + 1] + p[b + 1] + p[c + 1]) / 3,
          (p[a + 2] + p[b + 2] + p[c + 2]) / 3,
        )
      ] = 1
    }
  }
  yield
  boxFilter(occupancy, work, 1, count)
  boxFilter(work, occupancy, width, count)
  boxFilter(occupancy, work, plane, count)
  yield

  // Trilinear reconstruction keeps smoothly shaded surfaces free of
  // staircase artefacts when the grid cuts across a rolled edge.
  function sample(x, y, z) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z)
    const i = ix + iy * width + iz * plane
    const u = x - ix,
      v = y - iy,
      w = z - iz
    return (
      (1 - w) *
        ((1 - v) * ((1 - u) * work[i] + u * work[i + 1]) +
          v * ((1 - u) * work[i + width] + u * work[i + width + 1])) +
      w *
        ((1 - v) * ((1 - u) * work[i + plane] + u * work[i + plane + 1]) +
          v * ((1 - u) * work[i + plane + width] + u * work[i + plane + width + 1]))
    )
  }
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] * scale + ox - 0.5,
      y = p[i + 1] * scale + oy - 0.5,
      z = p[i + 2] * scale + oz - 0.5
    const dx = 1.94 * n[i],
      dy = 1.94 * n[i + 1],
      dz = 1.94 * n[i + 2]
    // Shells are double sided. Probe both hemispheres, giving a nearby
    // wall less weight than a crevice with blockers on both sides.
    const a = sample(x + dx, y + dy, z + dz)
    const b = sample(x - dx, y - dy, z - dz)
    const blocked = Math.min(a, b) + 0.49 * Math.max(a, b)
    shade.array[i / 3] = 255 * Math.min(1, Math.max(0, (blocked - 4.1) / 23))
  }
  spare.set(capacity, grids)
}
