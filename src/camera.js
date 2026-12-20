// Yaw is clockwise from map north. Both movement and the view use this basis.
const { sin, cos, atan2, max, min, hypot } = Math
const clamp = (n, low, high) => max(low, min(n, high))
export function relative(x, z, yaw) {
  return { x: x * cos(yaw) - z * sin(yaw), z: x * sin(yaw) + z * cos(yaw) }
}
export function cameraRig() {
  let yaw = 0,
    pitch = 0,
    overhead = 0
  return {
    get yaw() {
      return yaw
    },
    orbit(dx, dy, landscape) {
      yaw = atan2(sin(yaw + dx), cos(yaw + dx))
      if (landscape) pitch = clamp(pitch + dy, -0.31, 1.1)
      else overhead = clamp(overhead + dy, -0.31, 0.66)
    },
    reset() {
      yaw = pitch = overhead = 0
    },
    // Orbit a point a little above the shoulders. Keep the mage's feet
    // above the spell bar even at the closest zoom. The cutaway shaders
    // handle trees and buildings. Lift the eye over real ground on slopes.
    pose(x, y, z, q, aspect, low, panX, panZ, ground, indoor) {
      const mix = (a, b) => a + (b - a) * low
      const range = clamp(7.65 * q, 4.45, 10.8)
      const dist = mix(hypot(17 * q, 14 * q - 0.56), range)
      const aim = mix(atan2(14 * q - 0.56, 17 * q) + overhead, pitch + (indoor ? 0.088 : 0))
      const shoulder = low * range * min(0.167, aspect * 0.118)
      const side = relative(shoulder, 0, yaw)
      const fx = x + side.x + panX * (1 - low)
      const fz = z + side.z + panZ * (1 - low)
      const fy = y + mix(0.56, range * (0.281 - max(0, aim) * 0.145))
      const behind = relative(0, cos(aim) * dist, yaw)
      const eyeX = fx + behind.x,
        eyeZ = fz + behind.z
      let eyeY = fy + dist * sin(aim)
      if (low > 0) {
        const original = eyeY
        for (let i = 1; i <= 9; i++) {
          const u = i / 9
          const h = ground(x + (eyeX - x) * u, z + (eyeZ - z) * u) + 0.52
          eyeY = max(eyeY, fy + (h - fy) / u)
        }
        // Preserve some upward look when the eye hits the ground.
        const lift = min(0.065 * dist, (eyeY - original) * 0.65)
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

// First crossing, including hills between the camera and a distant target.
// Sky clicks resolve along the projected bearing at the weapon's far limit.
export function terrainAim({ origin: o, direction: v }, height) {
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
  return { x: o.x + v.x * far, z: o.z + v.z * far }
}
