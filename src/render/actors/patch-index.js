import { BufferAttribute, BufferGeometry } from 'three'

// Each patch is independent. A coarser index samples the original vertices,
// so positions, finish, normals, bone weights and fabric UVs remain aligned.
// Only a single index buffer is added when a mobile view needs it.
export const OPEN = 0, RING = 1, LOFT = 2, OVAL = 3, DRAPE = 4

// Keep both ends and the centre of symmetric panels. Use at least two
// intervals on a curve and preserve the original pitch of very small grids.
function samples(n, minimum) {
  if (n <= minimum) return n
  const target = Math.max(minimum, Math.ceil(n / 3))
  return target + (n % 2 === 0 && target % 2 === 1 ? 1 : 0)
}

function columns(n, shape) {
  // The mage's cape carries the school seal across 8.6 pleats. Keep
  // three samples per fold to keep the trim aligned with the fabric.
  if (shape === DRAPE) return samples(n, 26)
  return samples(n, shape === OPEN ? 2 : shape === LOFT ? 6 : 4)
}

// Loft rows are hand-authored profiles with cuffs, joint anchors and
// material boundaries. Their spacing is intentionally irregular.
function bands(n, shape) {
  if (shape === DRAPE) return samples(n, 10)
  return shape === LOFT ? n : samples(n, shape === OVAL ? 3 : 2)
}

export function compactSkin(source, patches) {
  const view = new BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) view.setAttribute(name, attribute)
  let count = 0
  for (let i = 0; i < patches.length; i += 3) {
    const cols = patches[i], rows = patches[i + 1], shape = patches[i + 2]
    // Both poles of an oval converge. Emit one fan triangle per segment.
    count += 6 * columns(cols, shape) * (bands(rows, shape) - (shape === OVAL ? 1 : 0))
  }
  const indices = new source.index.array.constructor(count)
  let start = 0, offset = 0, full = 0
  for (let i = 0; i < patches.length; i += 3) {
    const cols = patches[i], rows = patches[i + 1], shape = patches[i + 2]
    const loop = shape !== OPEN && shape !== DRAPE
    const pitch = loop ? cols : cols + 1
    const across = columns(cols, shape)
    const along = bands(rows, shape)
    if (full === source.userData.garmentIndices) view.userData.garmentIndices = offset
    let row = start
    for (let y = 1; y <= along; y++) {
      const next = start + Math.round(y * rows / along) * pitch
      let left = 0
      for (let x = 1; x <= across; x++) {
        const right = loop && x === across ? 0 : Math.round(x * cols / across)
        if (shape !== OVAL || y > 1) {
          indices[offset++] = row + left
          indices[offset++] = row + right
          indices[offset++] = next + left
        }
        if (shape !== OVAL || y < along) {
          indices[offset++] = next + left
          indices[offset++] = row + right
          indices[offset++] = next + right
        }
        left = right
      }
      row = next
    }
    start += pitch * (rows + 1)
    full += 6 * cols * rows
  }
  view.setIndex(new BufferAttribute(indices, 1))
  return view
}
