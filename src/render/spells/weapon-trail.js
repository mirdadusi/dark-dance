import * as T from 'three'

// Luminous after-image sampled from the live wrist and weapon tip.
// Pairs of vertices form a short ribbon that follows the actual swing.
export function weaponTrail(effect, actor, paintMaterial, duration) {
  const n = 10
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(6 * n), 3)
  pos.setUsage(T.DynamicDrawUsage)
  const paint = [],
    index = []
  for (let i = 0; i < n; ++i) {
    const k = i * 2
    const light = 1.16 * (1 - i / (n - 1)) ** 2
    paint.push(light, light, light, 0, 0, 0)
    if (i) index.push(k - 2, k - 1, k, k - 1, k + 1, k)
  }
  geo.setIndex(index)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  const strip = new T.Mesh(geo, paintMaterial)
  strip.userData.ownGeometry = true
  strip.frustumCulled = false
  const tip = new T.Vector3(),
    wrist = new T.Vector3(),
    previous = new T.Vector3()
  // The ten pairs cover the last 150 ms, regardless of how many frames
  // were drawn. Keep room for raw samples up to a 240 Hz display. Walk
  // the history once, interpolating both edges at 60 Hz behind the tip.
  const limit = 40
  const times = new Float64Array(limit)
  const history = new Float32Array(6 * limit)
  let count = 0, head = 0
  effect(strip, new T.Vector3(), duration, (object, f) => {
    if (!actor.root.parent || actor.died != null || actor.frozen.visible) {
      object.visible = false
      count = 0
      return
    }
    const now = duration * f
    actor.tip.getWorldPosition(tip)
    // getWorldPosition has already updated the whole parent chain.
    wrist.setFromMatrixPosition(actor.tip.parent.matrixWorld).lerp(tip, actor.kind ? 0.36 : 0.66)
    if (count && (now - times[head] > 0.15 || tip.distanceToSquared(previous) > 16)) count = 0
    previous.copy(tip)
    if (!count || now > times[head]) {
      head = (head + 1) % limit
      count = Math.min(count + 1, limit)
    }
    times[head] = now
    tip.toArray(history, head * 6)
    wrist.toArray(history, head * 6 + 3)
    pos.setXYZ(0, tip.x, tip.y, tip.z)
    pos.setXYZ(1, wrist.x, wrist.y, wrist.z)
    let pair = 1, newer = head
    for (let i = 1; i < count && pair < n; i++) {
      const older = (newer + limit - 1) % limit
      while (pair < n && now - pair / 60 >= times[older] - 1e-8) {
        const t = (times[newer] - now + pair / 60) / (times[newer] - times[older])
        for (let j = 0; j < 6; j++) {
          const start = history[newer * 6 + j]
          pos.array[6 * pair + j] = start + (history[older * 6 + j] - start) * t
        }
        pair++
      }
      newer = older
    }
    object.visible = pair > 1
    pos.needsUpdate = true
    geo.setDrawRange(0, 6 * (pair - 1))
    strip.material.opacity = 0.61 * (1 - f ** 3)
  })
}
