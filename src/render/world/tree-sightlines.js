import { DynamicDrawUsage, InstancedBufferAttribute, MathUtils } from 'three'

// Distance to a finite sightline, including the endpoints when the camera
// enters the canopy. No mesh raycasts or per-frame geometry changes.
function clearance(x, y, z, dx, dy, dz, inverse, radius) {
  const t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) * inverse))
  const d2 = (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2
  return MathUtils.smoothstep(d2, radius ** 2, (radius + 0.95) ** 2)
}

// Approximate the rooted trunk and tiers of branches by overlapping spheres.
// Use the same anchors for both meshes, independently of wind and detail tier.
export function treeVisibility(eye, target, x, y, z, scale, pine) {
  const dx = eye.x - target.x, dy = eye.y - target.y, dz = eye.z - target.z
  x -= target.x
  y -= target.y
  z -= target.z
  const pad = 3.3 * scale + 1
  if (x < Math.min(0, dx) - pad || x > Math.max(0, dx) + pad ||
      z < Math.min(0, dz) - pad || z > Math.max(0, dz) + pad) return 1
  const inverse = 1 / Math.max(1e-6, dx * dx + dy * dy + dz * dz)
  const trunk = clearance(x, y + 1.35 * scale, z, dx, dy, dz, inverse, 0.55 + 0.47 * scale)
  if (!trunk) return 0
  const lower = clearance(x, y + 3.65 * scale, z, dx, dy, dz, inverse, 0.42 + 1.36 * scale)
  const upper = clearance(x, y + 5.65 * scale, z, dx, dy, dz, inverse, 0.38 + (pine ? 1.24 : 1.87) * scale)
  const tip = pine ? clearance(x, y + 7.65 * scale, z, dx, dy, dz, inverse, 1.12 * scale) : 1
  return Math.min(trunk, lower, upper, tip)
}

// Limit the horizontal segment to the part that runs below the outcrop's
// summit. Pebbles stay put, even at the lowest landscape pitch.
export function rockVisibility(eye, target, x, y, z, height, width) {
  const top = y + height - target.y
  if (top < -0.3 || height < 0.72) return 1
  const dx = eye.x - target.x, dz = eye.z - target.z
  const rise = eye.y - target.y
  const limit = rise <= 0 ? 1 : MathUtils.clamp((top + 0.48) / rise, 0, 1)
  x -= target.x
  z -= target.z
  const t = MathUtils.clamp((x * dx + z * dz) / Math.max(1e-6, dx * dx + dz * dz), 0, limit)
  const d2 = (x - dx * t) ** 2 + (z - dz * t) ** 2
  const radius = 0.84 * width + 0.31
  const obstruction = 1 - MathUtils.smoothstep(d2, radius ** 2, (radius + 0.82) ** 2)
  return 1 - obstruction * MathUtils.smoothstep(top, -0.3, 0.36)
}

export function instanceCover(mesh, pine, alternates = []) {
  const data = new Uint8Array(mesh.instanceMatrix.count).fill(255)
  const cover = new InstancedBufferAttribute(data, 1, true).setUsage(DynamicDrawUsage)
  const rock = pine === undefined
  const visible = rock ? rockVisibility : treeVisibility
  for (const geometry of [mesh.geometry, ...alternates]) geometry.setAttribute('instanceCover', cover)
  return (eye, hero, hunt) => {
    const m = mesh.instanceMatrix.array
    let changed = false
    for (let i = 0; i < mesh.count; i++) {
      const o = 16 * i
      const x = m[o + 12], y = m[o + 13], z = m[o + 14], scale = m[o + 5]
      if (rock && scale < 0.72 && data[i] === 255) continue
      const shape = rock ? Math.sqrt(m[o] ** 2 + m[o + 2] ** 2) : pine
      let alpha = visible(eye, hero, x, y, z, scale, shape)
      if (hunt.w > 0) {
        const other = visible(eye, hunt, x, y, z, scale, shape)
        alpha = Math.min(alpha, 1 - hunt.w * (1 - other))
      }
      const next = Math.round(255 * alpha)
      if (next === data[i]) continue
      data[i] = next
      changed = true
    }
    if (changed) cover.needsUpdate = true
  }
}
