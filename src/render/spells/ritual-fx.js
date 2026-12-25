import * as T from 'three'
import { glowMaterial } from './crystal.js'
import { rites } from '../../core/disciplines.js'
// School-specific animated geometry, using the same terrain height and lifetime
// management as the other spell effects.
const shard = new T.OctahedronGeometry(1)
const clock = new T.RingGeometry(0.978, 1, 80).rotateX(-Math.PI / 2)
const ticks = new T.BoxGeometry(0.04, 0.04, 0.62)

// Keep the same vertex-colour shader for both rituals. A neutral tint
// lets the clock glow uniformly. Give the crown a darker base and four
// distinct facets facing the light without introducing another light pass.
const clockTint = new Float32Array(3 * ticks.attributes.position.count).fill(1)
ticks.setAttribute('color', new T.BufferAttribute(clockTint, 3))
const { position, normal } = shard.attributes
const facets = new T.BufferAttribute(new Float32Array(3 * position.count), 3)
for (let i = 0; i < position.count; i++) {
  const light = 0.53 + 0.22 * normal.getX(i) + 0.16 * normal.getY(i) + 0.1 * normal.getZ(i) + 0.17 * position.getY(i)
  facets.setXYZ(i, light, light, light)
}
shard.setAttribute('color', facets)

const iceOpacity = 0.38
const pose = new T.Object3D()
function winterCrown(effect, at, ground, area, color) {
  const ice = new T.InstancedMesh(shard, glowMaterial(color), 24)
  // Bright water and overlapping shards used to clip to white. Blend
  // translucent faces over the water, keeping the shared depth untouched.
  ice.material.blending = T.NormalBlending
  ice.material.opacity = iceOpacity
  ice.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const axes = new Float64Array(ice.count * 3)
  for (let i = 0; i < ice.count; i++) {
    const angle = (i * Math.PI) / 12
    const radius = area * (0.49 + Math.random() * 0.44)
    const point = at(ground.x + Math.cos(angle) * radius, ground.z + Math.sin(angle) * radius, 0.45)
    pose.position.subVectors(point, ground)
    pose.rotation.set(Math.sin(angle) * 0.48, 0.5, -Math.cos(angle) * 0.48)
    pose.scale.set(0.38, 2.1, 0.32)
    pose.updateMatrix()
    ice.setMatrixAt(i, pose.matrix)
    // Only the tilted local Y basis changes during growth. Save the full
    // height in double precision before writing the animated Float32 values.
    for (let j = 0; j < 3; j++) axes[3 * i + j] = pose.matrix.elements[4 + j]
  }
  // The first rendered pose has zero height. Use the maximum extent for
  // culling instead of letting Three infer a permanent first-frame bound.
  ice.computeBoundingSphere()
  effect(ice, ground, 1.78, (obj, f) => {
    const growth = Math.min(1, f * 7) * (1 - f * f)
    const matrices = obj.instanceMatrix.array
    for (let i = 0; i < obj.count; i++) {
      const k = 16 * i + 4
      matrices[k] = axes[3 * i] * growth
      matrices[k + 1] = axes[3 * i + 1] * growth
      matrices[k + 2] = axes[3 * i + 2] * growth
    }
    obj.instanceMatrix.needsUpdate = true
    obj.material.opacity = iceOpacity * (1 - f)
  })
}

function clockHands(area, color) {
  const hands = new T.InstancedMesh(ticks, glowMaterial(color), 24)
  for (let i = 0; i < hands.count; i++) {
    const angle = (i * Math.PI) / 12
    pose.rotation.set(0, angle, 0)
    pose.position.set(Math.sin(angle) * area * 0.66, 0, Math.cos(angle) * area * 0.66)
    pose.scale.set(i % 2 ? 1 : 2.5, 1, i % 2 ? 1 : 1.75)
    pose.updateMatrix()
    hands.setMatrixAt(i, pose.matrix)
  }
  return hands
}

export function ritualFX({ effect, flashLine, flat, pulse, spray, at, halo }) {
  const tint = Object.fromEntries(rites.map((r) => [r.key, r.color]))
  return (e, a, t) => {
    const { school, x, z, type } = e,
      col = tint[school],
      ground = at(x, z, 0.14),
      mid = at(x, z, 1.18)
    if (type === 'chain') {
      const from = at(e.fromX, e.fromZ, 1.54)
      if (e.side) {
        const shade = new T.Group()
        const face = flat(new T.SphereGeometry(0.23, 12, 10), col)
        face.userData.ownGeometry = true
        shade.add(face)
        for (const side of [-1, 1]) {
          const wing = flat(shard, col)
          wing.position.set(0.32 * side, -0.21, 0)
          wing.rotation.z = 0.39 * side
          wing.scale.set(0.12, 0.48, 0.16)
          shade.add(wing)
        }
        const veil = flat(shard, col)
        veil.scale.set(0.38, 0.88, 0.25)
        veil.position.y = -0.63
        shade.add(veil)
        effect(shade, from, 1.22, (g, f) => {
          g.rotation.y = 1.2 * f * e.side
          g.position.y = from.y + 0.35 * Math.sin(f * 4)
          g.children.forEach((o) => (o.material.opacity = 0.6 * Math.sin(f * Math.PI)))
        })
      }
      if (from.distanceToSquared(mid) < 0.04) return
      for (let b = 0; b < 2; b++) {
        const path = Array.from({ length: 17 }, (_, j) => {
          const f = j / 16,
            v = from.clone().lerp(mid, f),
            r = Math.sin(f * Math.PI)
          v.y += r * (school === 'storm' ? Math.random() * 1.4 : b ? 1.4 : -0.65)
          v.x += r * (school === 'storm' ? Math.random() - 0.5 : 0.44 * Math.sin(j * 0.55 + b * 3))
          v.z += r * Math.cos(j * 0.5 + b * 3) * 0.52
          return v.sub(from)
        })
        effect(flashLine(path, col, b ? 0.025 : 0.063), from, 0.54, (o, f) => {
          o.material.opacity = (1 - f) ** 2
        })
      }
      spray(mid, col, 16, 2)
      return
    }
    if (type === 'meteor') {
      const delta = new T.Vector3(-3.1, 10.5, 2)
      for (let i = 0; i < 6; i++)
        effect(halo(i ? '#ff8b21' : '#fff498', i ? 2.45 : 3.1), ground, 0.4 + i * 0.025, (o, f) => {
          o.position.copy(ground).addScaledVector(delta, 1 - f * f)
          o.material.opacity = 1 - f ** 6
        })
      const stone = flat(shard, col)
      effect(stone, ground, 0.46, (o, f) => {
        o.position.copy(ground).addScaledVector(delta, 1 - f * f)
        o.scale.setScalar(0.68)
        o.rotation.set(9 * f, 2 * f, 5 * f)
      })
      pulse(ground, col, e.radius)
      spray(ground, col, 56, 4.2, 1.08)
      return
    }
    if (a) {
      a.cast = t
      a.windup = 0.78
      a.spell = 4
      a.facing = a.root.rotation.y
    }
    const area = school === 'fire' || school === 'death' || school === 'storm' ? 2.45 : e.radius
    pulse(ground, col, area)
    spray(mid, col, 48, 3, 1.11)
    if (school === 'ice') winterCrown(effect, at, ground, area, col)
    if (school === 'time') {
      const dial = new T.Group()
      const ring = flat(clock, col)
      ring.scale.setScalar(area * 0.74)
      const hands = clockHands(area, col)
      dial.add(ring, hands)
      effect(dial, ground, 3, (o, f) => {
        o.rotation.y = -f * 2.7
        o.scale.setScalar(Math.min(1, f * 6))
        ring.material.opacity = hands.material.opacity = 1 - f * f
      })
    }
  }
}
