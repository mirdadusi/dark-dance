// Yaw is clockwise from map north. Both movement and the view use this basis.
const { sin, cos, atan2, max, min, hypot } = Math
const clamp = (n, low, high) => max(low, min(n, high))
export function relative(x, z, yaw) {
  return { x: x * cos(yaw) - z * sin(yaw), z: x * sin(yaw) + z * cos(yaw) }
}
const smooth = (fraction) => {
  const x = clamp(fraction, 0, 1)
  return x * x * (3 - 2 * x)
}
export function cameraRig(clearance) {
  let yaw = 0,
    pitch = 0,
    overhead = 0,
    retreat = 0,
    recenter = 0
  // Follow an upward drag in overhead view down to shoulder height.
  // Keep the explicit P view and its stored pitch independent.
  const landscapeMix = (mode) => mode + (1 - mode) * smooth((-overhead - 0.26) / 0.38)
  return {
    landscapeMix,
    get yaw() {
      return yaw
    },
    orbit(dx, dy, landscape) {
      yaw = atan2(sin(yaw + dx), cos(yaw + dx))
      if (landscape) pitch = clamp(pitch + dy, -1.5, 1.1)
      else overhead = clamp(overhead + dy, -2.19, 0.66)
    },
    reset() {
      yaw = pitch = overhead = retreat = recenter = 0
    },
    // Orbit a point a little above the shoulders. Keep the mage's feet
    // above the spell bar even at the closest zoom. Shorten the boom at
    // walls and use the cutaway only when there isn't space behind us.
    pose(x, y, z, q, aspect, mode, panX, panZ, ground, indoor, dt = 1, jumped = false, water = -Infinity) {
      const low = landscapeMix(mode)
      const mix = (a, b) => a + (b - a) * low
      const desired = clamp(7.65 * q, 4.45, 10.8)
      const tactical = max(-1.5, atan2(14 * q - 0.56, 17 * q) + overhead)
      const look = tactical + mode * (pitch - tactical + (indoor ? 0.088 : 0))
      // Stop lowering the physical boom near eye height. The lens can
      // continue pitching up, even when terrain or a wall arrests the boom.
      const aim = look < 0 ? look / (1 - look * 8) : look
      const offset = min(0.167, aspect * 0.118)
      if (clearance && low > 0) {
        const depth = cos(aim) * desired
        const rise = sin(aim) * desired
        const wide = relative(desired * offset, depth, yaw)
        const center = relative(0, depth, yaw)
        const shoulderRoom = clearance(x, z, wide.x, wide.z, rise)
        const centerRoom = clearance(x, z, center.x, center.z, rise)
        // Ease in more quickly than we pull back. Probe the *requested*
        // length each frame or a wall causes a never-ending zoom oscillation.
        const damp = (a, b) => (jumped ? b : b + (a - b) * Math.exp(-dt * (b > a ? 16 : 5)))
        recenter = damp(recenter, clamp(2.4 * (1 - shoulderRoom), 0, 1))
        const available = max(shoulderRoom, centerRoom)
        const target = available < 1 ? max(4.35, available * desired - 0.49) : desired
        retreat = damp(retreat, desired - target)
      } else {
        retreat = recenter = 0
      }
      const range = max(4.35, desired - retreat)
      const dist = mix(hypot(17 * q, 14 * q - 0.56), range)
      const shoulder = low * range * offset * (1 - recenter)
      const side = relative(shoulder, 0, yaw)
      const fx = x + side.x + panX * (1 - low)
      const fz = z + side.z + panZ * (1 - low)
      const fy = y + mix(0.56, max(1.05, range * (0.281 - max(0, aim) * 0.145)))
      const behind = relative(0, cos(aim) * dist, yaw)
      const eyeX = fx + behind.x,
        eyeZ = fz + behind.z
      let eyeY = fy + dist * sin(aim)
      if (low > 0) {
        if (indoor) {
          // Looking down a staircase, clearing the head alone leaves the
          // feet hidden by the landing. Sample across the player so the
          // view inclines smoothly before reaching the first stair.
          const dx = ((eyeX - x) * 1.6) / dist
          const dz = ((eyeZ - z) * 1.6) / dist
          const grade = (ground(x + dx, z + dz) - ground(x - dx, z - dz)) / 3.2
          eyeY = max(eyeY, y + 0.65 + low * grade * dist * 1.26)
        }
        const original = eyeY
        // Keep the 0.25 m near plane and the lens above Selka's wave crests.
        eyeY = max(eyeY, water + 0.34)
        for (let i = 1; i <= 9; i++) {
          const u = i / 9
          const h = ground(x + (eyeX - x) * u, z + (eyeZ - z) * u) + 0.52
          eyeY = max(eyeY, fy + (h - fy) / u)
          // Also check the line to the boots. A ridge can hide the lower
          // half of a mage even with a clear view of the head.
          if (!indoor && i >= 2 && h > y + 0.8) eyeY = max(eyeY, y + 0.24 + (low * (h - 0.52 - y - 0.1)) / u)
        }
        // Normally keep the player in frame when forced up by terrain.
        // Ease the framing correction away as the player looks skyward.
        const lift = min(0.065 * dist, (eyeY - original) * 0.65)
        if (look < 0) {
          const depth = cos(aim) * dist
          const correction = atan2(eyeY - fy - lift, depth) - aim
          const tilt = look + correction * (1 - smooth(-look / 0.55))
          return { eyeX, eyeY, eyeZ, fx, fy: eyeY - depth * Math.tan(tilt), fz }
        }
        return { eyeX, eyeY, eyeZ, fx, fy: fy + lift, fz }
      }
      return { eyeX, eyeY, eyeZ, fx, fy, fz }
    },
  }
}

// Distance along and across the segment from the mage to the lens.
// Quantizing the fade lets the whole party share a small material cache.
export function companionFade(x, z, eye, actor) {
  const dx = eye.x - x,
    dz = eye.z - z
  const length = hypot(dx, dz)
  if (length < 1) return 0
  const ax = actor.x - x,
    az = actor.z - z
  const along = (ax * dx + az * dz) / length
  if (along <= 0.45 || along > length + 1) return 0
  const across = Math.abs(ax * dz - az * dx) / length
  return Math.round(5 * clamp((along - 0.45) / 1.04, 0, 1) * clamp((1.57 - across) / 0.67, 0, 1))
}

// Local street traffic follows server-time routes and can cross the exact
// position of a stationary player. Avoid drawing two overlapping bodies.
export function residentFade(x, z, eye, actor) {
  const overlap = Math.round(5 * clamp((1 - hypot(actor.x - x, actor.z - z)) / 0.5, 0, 1))
  const low = eye.y - (actor.y ?? 0) < 6
  return low ? max(overlap, companionFade(x, z, eye, actor)) : overlap
}

// First crossing, including hills between the camera and a distant target.
// Sky clicks resolve along the projected bearing at the weapon's far limit.
export function terrainAim({ origin: o, direction: v }, height, hero) {
  let near = 0,
    far = 50
  for (let d = 0.5; d <= 50; d += 0.5) {
    if (o.y + v.y * d <= height(o.x + v.x * d, o.z + v.z * d)) {
      far = d
      for (let i = 0; i < 7; i++) {
        const mid = (near + far) / 2
        if (o.y + v.y * mid > height(o.x + v.x * mid, o.z + v.z * mid)) near = mid
        else far = mid
      }
      break
    }
    near = d
  }
  if (hero && far === 50 && v.y > 0) {
    // At the zenith a ray can pass over the camera and point backwards.
    // Aim using its lateral deflection from the player's facing instead.
    const s = sin(hero.yaw),
      c = cos(hero.yaw)
    const side = v.x * c + v.z * s
    const front = max(0.5, v.x * s - v.z * c)
    const scale = 50 / hypot(side, front)
    return {
      x: hero.x + scale * (s * front + c * side),
      z: hero.z + scale * (s * side - c * front),
      sky: true,
    }
  }
  return { x: o.x + v.x * far, z: o.z + v.z * far }
}
