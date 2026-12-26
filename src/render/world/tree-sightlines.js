import { BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MathUtils } from 'three'
import { contactWeight } from './contact.js'
import { graniteRadius, trunkRadius } from '../../world/grove.js'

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

// Keep the opaque geometry, shadows and art buffers. A second draw is
// needed only for a batch containing a partly obscuring object. The thin
// views below share the actual vertex and index data across both passes.
function transition(mesh, alternates) {
  const capacity = mesh.instanceMatrix.count
  const alpha = new InstancedBufferAttribute(new Uint8Array(capacity), 1, true).setUsage(DynamicDrawUsage)
  const views = new Map()
  for (const source of [mesh.geometry, ...alternates]) {
    const view = new BufferGeometry()
    view.index = source.index
    view.attributes = { ...source.attributes, instanceCover: alpha }
    view.drawRange = source.drawRange
    views.set(source, view)
  }
  const material = mesh.material.clone()
  material.transparent = true
  material.depthWrite = false
  material.forceSinglePass = true
  material.onBeforeCompile = mesh.material.onBeforeCompile
  material.customProgramCacheKey = () => mesh.material.customProgramCacheKey() + '-blend'
  const fade = new InstancedMesh(views.get(mesh.geometry), material, capacity)
  fade.name = mesh.name + ' transition'
  fade.count = 0
  fade.visible = false
  fade.frustumCulled = false
  fade.receiveShadow = mesh.receiveShadow
  fade.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.add(fade)
  function append(offset, opacity) {
    const src = mesh.instanceMatrix.array, dst = fade.instanceMatrix.array
    const base = 16 * fade.count
    for (let j = 0; j < 16; ++j) dst[base + j] = src[offset + j]
    alpha.array[fade.count++] = opacity
  }
  function finish() {
    fade.visible = fade.count > 0
    if (!fade.visible) return
    fade.geometry = views.get(mesh.geometry)
    for (const attribute of [alpha, fade.instanceMatrix]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, fade.count * attribute.itemSize)
      attribute.needsUpdate = true
    }
  }
  return { fade, append, finish }
}

export function instanceCover(mesh, pine, alternates = [], ridge = false) {
  const data = new Uint8Array(mesh.instanceMatrix.count).fill(255)
  const cover = new InstancedBufferAttribute(data, 1, true).setUsage(DynamicDrawUsage)
  const rock = pine === undefined
  const leaves = mesh.material.alphaTest > 0
  const visible = rock ? rockVisibility : treeVisibility
  for (const geometry of [mesh.geometry, ...alternates]) geometry.setAttribute('instanceCover', cover)
  const { fade, append, finish } = transition(mesh, alternates)
  return (eye, hero, hunt) => {
    fade.count = 0
    const m = mesh.instanceMatrix.array
    const dx = eye.x - hero.x, dz = eye.z - hero.z
    const length = Math.max(.001, Math.hypot(dx, eye.y - hero.y, dz))
    let changed = false
    for (let i = 0; i < mesh.count; i++) {
      const o = 16 * i
      const x = m[o + 12], y = m[o + 13], z = m[o + 14], scale = m[o + 5]
      if (rock && scale < 0.72 && data[i] === 255) continue
      const shape = rock ? Math.sqrt(m[o] ** 2 + m[o + 2] ** 2) : pine
      let alpha = visible(eye, hero, x, y, z, scale, shape)
      let contact = 0
      if (alpha < 1 || hunt.w > 0) {
        const rx = x - hero.x, rz = z - hero.z
        // Match the radii in grove.js. A sphere around the endpoint can
        // overlap a trunk that is actually beyond the mage. Restore it
        // as the camera passes the side, without a sudden switch overhead.
        const radius = rock ? graniteRadius(shape, ridge) : trunkRadius(scale)
        const distance = Math.sqrt(rx * rx + rz * rz)
        contact = contactWeight(distance - radius)
        if (alpha < 1) {
          const away = -(rx * dx + rz * dz) / (length * Math.max(distance, .001))
          const restore = MathUtils.smoothstep(away, -.38, .14)
          // Branches can reach past the trunk and over the mage's head.
          // Keep the high canopy in the blend pass near a solid trunk.
          alpha = Math.max(alpha, leaves ? .7 * contact * restore : restore)
        }
      }
      if (hunt.w > 0) {
        const other = visible(eye, hunt, x, y, z, scale, shape)
        alpha = Math.min(alpha, 1 - hunt.w * (1 - other))
      }
      // Only solid parts need a footing. A dense canopy can still clear
      // the lens completely, and a nearby boss cannot hide a solid root.
      if (!leaves) alpha = Math.max(alpha, .16 * contact)
      const opacity = Math.round(255 * alpha)
      if (opacity > 0 && opacity < 255) append(o, opacity)
      const next = opacity === 255 ? 255 : 0
      if (next === data[i]) continue
      data[i] = next
      changed = true
    }
    finish()
    if (changed) cover.needsUpdate = true
  }
}
