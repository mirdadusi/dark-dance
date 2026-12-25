import { Box3, BufferAttribute, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three'
import { sceneryQuality, shadowSize } from '../frame-budget.js'

export function lightScenery(settings) {
  return sceneryQuality(settings) <= 0.75
}

// Each sector contains Float32 transforms. Rebuilding the visible list is
// independent of uploading it. Keep the existing order for cover and shadows.
export function instanceBatch(mesh) {
  const attribute = mesh.instanceMatrix
  const out = attribute.array
  let first, end
  function begin() {
    mesh.count = end = 0
    first = out.length
  }
  function append(source, offset, scale = 1) {
    if (mesh.count === attribute.count) return
    const base = mesh.count++ * 16
    // Compare at the exact precision stored in the GPU buffer. Fading
    // changes only the basis vectors, never the translation in column four.
    const scaled = scale === 1 ? 0 : 12
    let j = 0
    for (; j < scaled; j++) if (!Object.is(out[base + j], Math.fround(source[offset + j] * scale))) break
    if (j === scaled) {
      for (; j < 16; j++) if (!Object.is(out[base + j], source[offset + j])) break
    }
    if (j === 16) return
    for (; j < scaled; j++) out[base + j] = source[offset + j] * scale
    for (; j < 16; j++) out[base + j] = source[offset + j]
    first = Math.min(first, base)
    end = base + 16
  }
  function commit() {
    if (!end) return
    // A hidden batch may still have an earlier transfer waiting. Three
    // clears these ranges after uploading. Keep one bounded interval.
    for (const range of attribute.updateRanges) {
      first = Math.min(first, range.start)
      end = Math.max(end, range.start + range.count)
    }
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(first, end - first)
    attribute.needsUpdate = true
  }
  return { begin, append, commit }
}

// Keep alternate topologies in the same index buffer. A live detail
// change only moves the draw range, without rebaking or uploading vertices.
export function detailRanges(geometry, low, light) {
  const full = geometry.index.array
  const index = new full.constructor(full.length + low.length + light.length)
  index.set(full)
  index.set(low, full.length)
  index.set(light, full.length + low.length)
  geometry.setIndex(new BufferAttribute(index, 1))
  const originalCount = full.length, lowCount = low.length, lightCount = light.length
  geometry.setDrawRange(0, originalCount)
  return (quality) => {
    if (quality < 0.75) geometry.setDrawRange(originalCount + lowCount, lightCount)
    else if (quality === 0.75) geometry.setDrawRange(originalCount, lowCount)
    else geometry.setDrawRange(0, originalCount)
  }
}

// Wall piers, pipes and column drums use a single-height Three.js
// cylinder. Keep the top, bottom and caps on the same angular samples,
// including the duplicate UV seam. Reuse each primitive's template.
const drums = new WeakMap()
export function compactDrum(geometry) {
  const { radiusTop, radiusBottom, radialSegments: n } = geometry.parameters
  if (n < 8) return geometry.index.array
  if (drums.has(geometry)) return drums.get(geometry)
  const index = []
  const count = Math.max(5, Math.ceil(n / 2))
  const row = n + 1
  const top = 2 * row
  const bottom = top + (radiusTop ? n + row : 0)
  for (let i = 0; i < count; ++i) {
    const a = Math.round(i * n / count), b = Math.round((i + 1) * n / count)
    if (radiusTop) index.push(a, row + a, b, top + n + a, top + n + b, top)
    if (radiusBottom) index.push(row + a, row + b, b, bottom + n + b, bottom + n + a, bottom)
  }
  drums.set(geometry, index)
  return index
}

// A custom shadow map can see casters outside the player's camera. In that
// case, or on a live quality increase, restore all the original indices.
export function sceneryFrustum(camera, settings) {
  const frustum = new Frustum()
  const matrix = new Matrix4()
  return () => {
    if (!camera || !lightScenery(settings) || shadowSize(settings.quality, settings.mobile, settings.shadow)) return null
    return frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  }
}

// A single merged material can span a whole dungeon. Keep its one draw call
// and all its vertices, but submit only the runs that touch the camera. The
// builders append nearby parts together, so no spatial sort is necessary.
// Only static, unrotated batches use this. Bounds are in world coordinates.
export function* stageVisibility(geometry, offset, compact) {
  const index = geometry.index
  const source = compact ?? index.array
  const length = source.length
  const position = geometry.attributes.position
  const point = new Vector3()
  const runs = []
  const stride = (geometry.attributes.plot ? 48 : 128) * 3
  for (let start = 0; start < length; start += stride) {
    if (runs.length && runs.length % 8 === 0) yield
    const end = Math.min(start + stride, length)
    const box = new Box3()
    for (let i = start; i < end; i++) {
      box.expandByPoint(point.fromBufferAttribute(position, source[i]))
    }
    box.translate(offset).expandByScalar(0.1)
    runs.push({ box, visible: true })
  }
  index.setUsage(DynamicDrawUsage)
  let original, full
  function upload(count) {
    index.clearUpdateRanges()
    index.addUpdateRange(0, count)
    index.needsUpdate = true
  }
  return (frustum, reduced = Boolean(frustum)) => {
    let changed = false, first = -1, last = -1, split = false
    // Keep the full topology on the CPU only while its GPU storage is
    // being reused for the smaller mesh. Shadow overrides still select
    // the smaller topology but need all of its off-camera casters.
    if (compact) {
      if (!reduced) {
        if (full) {
          index.array.set(full)
          geometry.setDrawRange(0, index.count)
          upload(index.count)
          full = null
        }
        return
      }
      if (!full) {
        full = index.array.slice()
        original = compact
        changed = true
      }
    } else if (!frustum && geometry.drawRange.count >= index.count) return
    for (let i = 0; i < runs.length; i++) {
      const run = runs[i]
      const visible = !frustum || frustum.intersectsBox(run.box)
      if (visible) {
        if (first < 0) first = i
        else if (i !== last + 1) split = true
        last = i
      }
      if (run.visible !== visible) {
        run.visible = visible
        changed = true
      }
    }
    if (!changed) return
    // Rooms and many facades typically occupy one contiguous
    // range. Moving its endpoints needs no copying or GPU uploads.
    if (first < 0) return geometry.setDrawRange(0, 0)
    if (!split) {
      if (original) {
        index.array.set(original)
        original = null
        upload(length)
      }
      const start = first * stride
      return geometry.setDrawRange(start, Math.min(length, (last + 1) * stride) - start)
    }
    original ??= compact ?? index.array.slice()
    let count = 0
    for (let i = first; i <= last; i++) {
      if (!runs[i].visible) continue
      const start = i * stride
      while (runs[i + 1]?.visible) i++
      const end = Math.min((i + 1) * stride, length)
      index.array.set(original.subarray(start, end), count)
      count += end - start
    }
    geometry.setDrawRange(0, count)
    upload(count)
  }
}
