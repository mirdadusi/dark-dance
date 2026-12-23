import { Box3, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three'
import { shadowSize } from '../frame-budget.js'

export function lightScenery(settings) {
  return settings?.mobile && settings.quality <= 0.75
}

// A custom shadow map can see casters outside the player's camera. In that
// case, or on a live quality increase, restore all the original indices.
export function sceneryFrustum(camera, settings) {
  const frustum = new Frustum()
  const matrix = new Matrix4()
  return () => {
    if (!camera || !lightScenery(settings) || shadowSize(settings.quality, true, settings.shadow)) return null
    return frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  }
}

// A single merged material can span a whole dungeon. Keep its one draw call
// and all its vertices, but submit only the runs that touch the camera. The
// builders append nearby parts together, so no spatial sort is necessary.
// Only static, unrotated batches use this. Bounds are in world coordinates.
export function* stageVisibility(geometry, offset) {
  const index = geometry.index
  const position = geometry.attributes.position
  const point = new Vector3()
  const runs = []
  const stride = 128 * 3
  for (let start = 0; start < index.count; start += stride) {
    if (runs.length && runs.length % 8 === 0) yield
    const end = Math.min(start + stride, index.count)
    const box = new Box3()
    for (let i = start; i < end; i++) {
      box.expandByPoint(point.fromBufferAttribute(position, index.array[i]))
    }
    box.translate(offset).expandByScalar(0.1)
    runs.push({ box, visible: true })
  }
  index.setUsage(DynamicDrawUsage)
  let original
  function upload(count) {
    index.clearUpdateRanges()
    index.addUpdateRange(0, count)
    index.needsUpdate = true
  }
  return (frustum) => {
    if (!frustum && geometry.drawRange.count >= index.count) return
    let changed = false, first = -1, last = -1, split = false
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
    // Terrain rows and many facades typically occupy one contiguous
    // range. Moving its endpoints needs no copying or GPU uploads.
    if (first < 0) return geometry.setDrawRange(0, 0)
    if (!split) {
      if (original) {
        index.array.set(original)
        original = null
        upload(index.count)
      }
      const start = first * stride
      return geometry.setDrawRange(start, Math.min(index.count, (last + 1) * stride) - start)
    }
    original ??= index.array.slice()
    let count = 0
    for (let i = first; i <= last; i++) {
      if (!runs[i].visible) continue
      const start = i * stride
      while (runs[i + 1]?.visible) i++
      const end = Math.min((i + 1) * stride, index.count)
      index.array.set(original.subarray(start, end), count)
      count += end - start
    }
    geometry.setDrawRange(0, count)
    upload(count)
  }
}
