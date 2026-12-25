import { Box3, BufferAttribute, DynamicDrawUsage, Frustum, Matrix4, Object3D, Vector3 } from 'three'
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

// A single merged building index serves the eye, its blended facade and
// the directional light. If the light volume is unknown, fail open.
export function buildingFrustum(camera, settings) {
  const frustum = new Frustum()
  const matrix = new Matrix4(), previous = new Matrix4()
  let light
  const eye = { revision: 0, intersectsBox: box => frustum.intersectsBox(box) }
  const both = { eye, intersectsBox: box => eye.intersectsBox(box) || light.intersectsBox(box) }
  return (shadow) => {
    if (!camera || !settings) return null
    light = shadow
    const shadows = shadowSize(settings.quality, settings.mobile, settings.shadow)
    if (shadows && !light) return null
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!eye.revision || !previous.equals(matrix)) {
      frustum.setFromProjectionMatrix(matrix)
      previous.copy(matrix)
      eye.revision++
    }
    return shadows ? both : eye
  }
}

// Keep each run on a triangle boundary. Static, unrotated root meshes
// alone can use world-space boxes baked once during sliced preparation.
function* stageRuns(position, offset, source, stride) {
  const point = new Vector3()
  const runs = []
  for (let start = 0; start < source.length; start += stride) {
    if (runs.length && runs.length % 8 === 0) yield
    const end = Math.min(start + stride, source.length)
    const box = new Box3()
    for (let i = start; i < end; i++)
      box.expandByPoint(point.fromBufferAttribute(position, source[i]))
    runs.push(box.translate(offset).expandByScalar(0.1))
  }
  return runs
}

// A full-detail street can contain tens of thousands of triangles per
// material. Keep a single contiguous window so a turn never uploads it.
// Interior gaps are safe to draw. Scan only to the first hit at each end.
function trim(geometry, runs, stride, frustum) {
  const length = geometry.index.count
  if (!frustum) return geometry.setDrawRange(0, length)
  let first = 0, last = runs.length - 1
  while (first <= last && !frustum.intersectsBox(runs[first])) first++
  if (first > last) return geometry.setDrawRange(0, 0)
  while (last > first && !frustum.intersectsBox(runs[last])) last--
  const start = first * stride
  geometry.setDrawRange(start, Math.min(length, (last + 1) * stride) - start)
}

export function* stageVisibility(geometry, offset, compact, owner) {
  const index = geometry.index
  const masonry = !!geometry.attributes.plot
  const position = geometry.attributes.position
  const stride = (masonry ? 24 : 128) * 3
  const source = compact ?? index.array
  const runs = yield* stageRuns(position, offset, source, stride)
  // Ruin fades share the original index, so only masonry gets a second
  // set of bounds when its columns have a compact alternative.
  const detailed = masonry && compact ? yield* stageRuns(position, offset, index.array, stride) : runs
  index.setUsage(DynamicDrawUsage)
  const order = new Uint32Array(runs.length)
  const slots = new Uint32Array(runs.length)
  let full, packed = false, reducedLast = false, compactPass = false
  let lastView, lastRevision
  // Three calls both hooks around renderBufferDirect. Only the single
  // owner of an unmodified full-detail buffer may separate these passes.
  // The moon receives the full geometry, then the facade inherits the
  // eye range again. Compact or shared geometry uses the union instead.
  const separate = masonry && owner?.castShadow && owner.geometry === geometry &&
    owner.onBeforeShadow === Object3D.prototype.onBeforeShadow &&
    owner.onAfterShadow === Object3D.prototype.onAfterShadow
  if (separate) {
    let start, count
    owner.onBeforeShadow = () => {
      start = geometry.drawRange.start
      count = geometry.drawRange.count
      if (!compactPass) geometry.setDrawRange(0, index.count)
    }
    owner.onAfterShadow = () => geometry.setDrawRange(start, count)
  }
  function upload(start, end) {
    // When Three skips a hidden mesh it may still owe a prior transfer.
    const pending = index.updateRanges[0]
    if (pending) {
      end = Math.max(end, pending.start + pending.count)
      pending.start = Math.min(start, pending.start)
      pending.count = end - pending.start
    } else index.addUpdateRange(start, end - start)
    index.needsUpdate = true
  }
  return (frustum, reduced = Boolean(frustum)) => {
    // Reuse an exact projection only. The union with a moving light
    // deliberately has no revision, even if the camera is stationary.
    const view = !reduced && separate ? frustum?.eye ?? frustum : frustum
    if (view?.revision && lastView === view && lastRevision === view.revision && compactPass === reduced)
      return
    lastView = view
    lastRevision = view?.revision
    // An empty compact view leaves the uploaded topology unchanged.
    // Only the current pass decides whether to reopen a full shadow range.
    compactPass = reduced
    if (!reduced) {
      if (full) {
        index.array.set(full)
        upload(0, index.count)
        full = null
      }
      packed = reducedLast = false
      return trim(geometry, detailed, stride, masonry ? view : null)
    }
    const length = source.length
    let size = 0
    if (frustum) {
      for (let i = 0; i < runs.length; ++i)
        if (frustum.intersectsBox(runs[i])) order[size++] = i
      if (!size) return geometry.setDrawRange(0, 0)
    }
    const first = frustum ? order[0] : 0
    const last = frustum ? order[size - 1] : runs.length - 1
    if (!frustum || last - first + 1 === size) {
      if (packed || (compact && !reducedLast)) {
        full ??= index.array.slice()
        index.array.set(compact ?? full)
        upload(0, length)
      }
      packed = false
      reducedLast = true
      const start = first * stride
      return geometry.setDrawRange(start, Math.min(length, (last + 1) * stride) - start)
    }
    // A compact room often contains several disjoint runs. Match each
    // output slot to its source run and rewrite only moved slots.
    full ??= index.array.slice()
    const original = compact ?? full
    let dirty = length, end = 0
    for (let slot = 0; slot < size; slot++) {
      const row = order[slot]
      if (packed && slots[slot] === row + 1) continue
      slots[slot] = row + 1
      const out = slot * stride
      // Copy each changed contiguous span with a single native transfer.
      // A subarray shares the original bytes. Never clone the index here.
      while (slot + 1 < size && order[slot + 1] === order[slot] + 1 &&
          (!packed || slots[slot + 1] !== order[slot + 1] + 1)) {
        slot++
        slots[slot] = order[slot] + 1
      }
      const start = row * stride
      const stop = Math.min((order[slot] + 1) * stride, length)
      dirty = Math.min(dirty, out)
      end = out + stop - start
      index.array.set(original.subarray(start, stop), out)
    }
    if (!packed) slots.fill(0, size)
    packed = reducedLast = true
    if (end) upload(dirty, end)
    geometry.setDrawRange(0, (size - 1) * stride + Math.min(stride, length - last * stride))
  }
}
