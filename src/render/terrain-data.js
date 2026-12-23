import { terrainHeight, trail, clear, river } from '../world/terrain.js'
import { caveTrail } from '../world/fallbanks.js'

// Fixed topology shared by every 24 m patch and its full-detail normals.
const side = 43, count = side * side
const grid = new Uint16Array((side - 1) ** 2 * 6)
for (let row = 0, k = 0; row < side - 1; row++) {
  for (let col = 0; col < side - 1; col++) {
    const a = row * side + col, b = a + side
    grid[k++] = a
    grid[k++] = b
    grid[k++] = a + 1
    grid[k++] = b
    grid[k++] = b + 1
    grid[k++] = a + 1
  }
}
export const terrainIndices = () => grid.slice()

// Draw a subset of the original samples. Retain the fine grid at the
// waterline and on sharp relief. The four edges of a patch always retain
// every sample, even if a neighbour streams in at another detail level.
export function terrainDetail(position, step) {
  if (step !== 2 && step !== 3) throw new RangeError('Terrain step must be 2 or 3')
  const width = (side - 1) / step
  const fine = new Uint8Array(width * width)
  const y = (index) => position[3 * index + 1]
  for (let row = 0; row < width; row++) {
    for (let col = 0; col < width; col++) {
      const start = (row * side + col) * step
      const base = y(start)
      const dx = (y(start + step) - base) / step
      const dz = (y(start + step * side) - base) / step
      const bend = (y(start + (side + 1) * step) - base) / step - dx - dz
      let min = base, max = base, deviation = 0
      for (let z = 0; z <= step; z++) {
        for (let x = 0; x <= step; x++) {
          const h = y(start + z * side + x)
          min = Math.min(min, h)
          max = Math.max(max, h)
          // Interpolate the two prospective triangles on either side of
          // their shared diagonal, including the distant corner's slope.
          const plane = base + dx * x + dz * z + bend * Math.max(0, x + z - step)
          deviation = Math.max(deviation, Math.abs(h - plane))
        }
      }
      if ((min <= -0.37 && max >= -0.51) || deviation > step * 0.055) fine[row * width + col] = 1
    }
  }
  const index = []
  for (let row = 0; row < width; row++) {
    for (let col = 0; col < width; col++) {
      const a = (row * side + col) * step
      const cell = row * width + col
      if (fine[cell]) {
        for (let z = 0; z < step; z++) {
          for (let x = 0; x < step; x++) {
            const p = a + z * side + x
            index.push(p, p + side, p + 1, p + side, p + side + 1, p + 1)
          }
        }
        continue
      }
      const b = a + step * side, c = b + step, d = a + step
      const left = col === 0 || fine[cell - 1], right = col === width - 1 || fine[cell + 1]
      const top = row === 0 || fine[cell - width], bottom = row === width - 1 || fine[cell + width]
      if (!left && !right && !top && !bottom) {
        index.push(a, b, d, b, c, d)
        continue
      }
      // Fan from an existing interior sample to match each adjacent edge.
      // Never leave an unpaired T-junction along an uneven shoreline.
      const center = a + Math.floor(step / 2) * (side + 1)
      edge(center, a, b, left)
      edge(center, b, c, bottom)
      edge(center, c, d, right)
      edge(center, d, a, top)
    }
  }
  function edge(center, start, end, detailed) {
    if (!detailed) return index.push(center, start, end)
    const stride = (end - start) / step
    for (let p = start; p !== end; p += stride) index.push(center, p, p + stride)
  }
  return index
}

// Sum the unnormalized face normals in index order for area-weighted
// smoothing. Match Float32 attribute writes at each shared vertex.
function normals(p) {
  const n = new Float32Array(p.length)
  for (let i = 0; i < grid.length; i += 3) {
    const a = grid[i] * 3, b = grid[i + 1] * 3, c = grid[i + 2] * 3
    const u = p[c] - p[b], v = p[c + 1] - p[b + 1], w = p[c + 2] - p[b + 2]
    const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]
    for (let j = i; j < i + 3; j++) {
      const t = grid[j] * 3
      n[t] += v * z - w * y
      n[t + 1] += w * x - u * z
      n[t + 2] += u * y - v * x
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] *= scale
    n[i + 1] *= scale
    n[i + 2] *= scale
  }
  return n
}

// Preserve the original plane's float precision before translating into
// world space. This keeps road edges and water sampling identical on seams.
const coord = (tile, k) => Math.fround(Math.fround(k * (24 / (side - 1)) - 12) + (24 * tile + 12))
export function* terrainData(i, j, withDetail = true) {
  const position = new Float32Array(count * 3)
  const terrain = new Float32Array(count * 4)
  const uv = new Float32Array(count * 2)
  for (let k = 0; k < count; k++) {
    if (k && k % 645 === 0) yield
    const x = coord(i, k % side), z = coord(j, Math.floor(k / side))
    const d = trail(x, z), clearance = clear(x, z)
    const y = terrainHeight(x, z, d, clearance)
    const blend = Math.min(1, Math.max(0, (clearance + 0.5) / (2.4 + 0.5)))
    position[3 * k] = x
    position[3 * k + 1] = y
    position[3 * k + 2] = z
    terrain[4 * k] = Math.min(d - 1.6, clearance + 2.35, caveTrail(x, z) - 0.63)
    terrain[4 * k + 1] = blend * blend * (3 - 2 * blend)
    terrain[4 * k + 2] = Math.abs(x - river(z))
    terrain[4 * k + 3] = y
    uv[2 * k] = x / 5
    uv[2 * k + 1] = -z / 5
  }
  const data = { position, terrain, uv, normal: normals(position) }
  if (withDetail) {
    // Transfer only the compact indices alongside the worker's vertex data.
    // On a cache miss the renderer can still yield between these two jobs.
    yield
    data.low = new Uint16Array(terrainDetail(position, 2))
    yield
    data.light = new Uint16Array(terrainDetail(position, 3))
  }
  return data
}
