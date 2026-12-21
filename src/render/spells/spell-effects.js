import * as T from 'three'
import { lightning, shockwave, stream } from '../../core/sorcery.js'
import { halo } from '../realm.js'

const { sin, cos, PI, random } = Math
const tau = PI * 2
const up = new T.Vector3(0, 1, 0)
const pose = new T.Object3D()

// A pair of continuous tapered strands in one draw call. The same geometry
// is aligned to the missile axis, a Blink path or the vertical of a vortex.
function coilGeometry(funnel) {
  const pos = [],
    paint = [],
    index = []
  for (const sign of [-1, 1]) {
    const n = 64
    for (let j = 0; j <= n; j++) {
      const t = j / n
      const angle = (t - 1) * tau * (funnel ? 1.06 : 1.55)
      const radius = funnel ? 0.08 + 0.92 * t : 0.62 + 0.38 * t
      const x = sign * cos(angle),
        z = sign * sin(angle)
      const base = pos.length / 3
      for (const side of [-1, 0, 1]) {
        const r = radius + side * t * (funnel ? 0.034 : 0.118)
        pos.push(x * r, t + side * t * 0.018, z * r)
        const light = (0.29 + 0.71 * t) * (side === 0 ? 1.7 : 0.17)
        paint.push(light, light, light)
      }
      if (j < n) {
        for (let i = base; i < base + 2; i++) index.push(i, i + 1, i + 3, i + 1, i + 4, i + 3)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  geo.setIndex(index)
  return geo
}
const helix = coilGeometry(false),
  vortex = coilGeometry(true)
const crystal = new T.OctahedronGeometry(1)
const positions = crystal.attributes.position
const light = []
for (let i = 0; i < positions.count; i++) {
  const intensity =
    [1.54, 0.48, 1, 0.32, 0.82, 0.22, 1.38, 0.38][Math.floor(i / 3)] + Math.abs(positions.getY(i)) * 0.5
  light.push(intensity, intensity, intensity)
}
crystal.setAttribute('color', new T.Float32BufferAttribute(light, 3))
function material(color, side = T.FrontSide) {
  return new T.MeshBasicMaterial({
    color,
    side,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  })
}
function coil(color, funnel = false) {
  const mesh = new T.Mesh(funnel ? vortex : helix, material(color, T.DoubleSide))
  const group = new T.Group()
  group.add(mesh)
  for (const sign of [-1, 1]) {
    const tip = halo(color, 1.2)
    tip.position.set(sign, 1, 0)
    group.add(tip)
  }
  return group
}
function wind(group, angle, r, h, opacity = 1) {
  group.rotation.y = angle
  const [mesh, first, last] = group.children
  mesh.scale.set(r, h, r)
  mesh.material.opacity = opacity
  first.position.set(-r, h, 0)
  last.position.set(r, h, 0)
  first.material.opacity = last.material.opacity = opacity
}
function shards(color, n) {
  const mesh = new T.InstancedMesh(crystal, material(color), n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  return mesh
}
function stamp(mesh, i, x, y, z, width, height, angle, lean) {
  pose.position.set(x, y, z)
  pose.rotation.set(lean, angle, 0, 'YXZ')
  pose.scale.set(width, height, width)
  pose.updateMatrix()
  mesh.setMatrixAt(i, pose.matrix)
}
function align(obj, dir) {
  obj.quaternion.setFromUnitVectors(up, dir.clone().normalize())
}

const core = new T.SphereGeometry(1, 12, 8)
const shaft = new T.LatheGeometry(
  [
    new T.Vector2(0, -1.13),
    new T.Vector2(0.03, -1.13),
    new T.Vector2(0.015, -1),
    new T.Vector2(0.015, -0.17),
    new T.Vector2(0.092, -0.21),
    new T.Vector2(0, 0.15),
  ],
  5,
)
function bead(color, arrow = false) {
  return new T.Mesh(arrow ? shaft : core, new T.MeshBasicMaterial({ color, toneMapped: false }))
}

// The missile stores the chosen style for its whole lifetime. Changing the
// spellbook mid-flight never converts a projectile that is already in play.
export function styleMissile(obj, bolt, color) {
  const fire = bolt.kind === 'fire',
    arrow = bolt.kind === 'arrow'
  const size = fire ? 1 : arrow ? 0.51 : 0.77
  const direction = new T.Vector3(bolt.vx, 0, bolt.vz)
  align(obj, direction)
  const orb = bead(arrow ? 0x9e6643 : bolt.kind === 'shadow' ? 0x381626 : 0xfffce5, arrow)
  if (!arrow) orb.scale.set(0.18 * size, 0.29 * size, 0.18 * size)
  obj.add(orb, halo(color, (fire ? 3.7 : 3) * size))
  if (bolt.style === 1) {
    const trail = coil(color)
    trail.position.y = -3.3 * size
    obj.add(trail)
    obj.userData.animate = (t) => wind(trail, 19 * t, 0.58 * size, 3.3 * size)
  } else if (bolt.style === 2) {
    const trail = shards(color, 12)
    obj.add(trail)
    stamp(trail, 0, 0, 0, 0, 0.24 * size, 0.68 * size, 0, 0)
    for (let i = 1; i < trail.count; i++) {
      const a = i * 2.4,
        d = i / trail.count
      const r = (0.17 + 0.4 * d) * size
      stamp(
        trail,
        i,
        r * sin(a),
        -2.85 * d * size,
        r * cos(a),
        0.128 * (1 - d * 0.74) * size,
        (0.65 - 0.45 * d) * size,
        a,
        -0.36,
      )
    }
    obj.userData.animate = (t) => {
      trail.rotation.y = 5 * t
    }
  } else {
    const trail = stream(color, bolt.kind)
    trail.rotation.z = PI
    if (arrow) trail.position.y = -1.05
    const radius = arrow ? 0.065 : fire ? 0.48 : 0.29
    trail.scale.set(radius, (arrow ? 2.45 : 3.8) * size, radius)
    obj.add(trail)
    obj.userData.animate = (t) => {
      trail.material.uniforms.age.value = t
      trail.rotation.y = t * 4.3
      if (!arrow) orb.scale.y = size * (0.28 + sin(t * 19) * 0.046)
    }
  }
  if (bolt.kind === 'arcane') obj.userData.arc = { style: bolt.style, color }
}

export function spellEffects(effect, settings = { quality: 1 }) {
  // Luminous after-image sampled from the live wrist and weapon tip.
  // Pairs of vertices form a short ribbon that follows the actual swing.
  function sweep(actor, color, duration) {
    const n = 10
    const geo = new T.BufferGeometry()
    const pos = new T.BufferAttribute(new Float32Array(6 * n), 3)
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
    const strip = new T.Mesh(geo, material(color, T.DoubleSide))
    strip.userData.ownGeometry = true
    strip.frustumCulled = false
    const tip = new T.Vector3(),
      wrist = new T.Vector3(),
      previous = new T.Vector3()
    let count = 0
    effect(strip, new T.Vector3(), duration, (object, f) => {
      if (!actor.root.parent || actor.died != null || actor.frozen.visible) {
        object.visible = false
        return
      }
      pos.array.copyWithin(6, 0)
      actor.tip.getWorldPosition(tip)
      actor.tip.parent.getWorldPosition(wrist)
      if (count && tip.distanceTo(previous.fromBufferAttribute(pos, 2)) > 4) count = 0
      const reach = actor.kind ? 0.64 : 0.34
      wrist.lerp(tip, 1 - reach)
      pos.setXYZ(0, tip.x, tip.y, tip.z)
      pos.setXYZ(1, wrist.x, wrist.y, wrist.z)
      pos.needsUpdate = true
      count = Math.min(n, count + 1)
      geo.setDrawRange(0, 6 * (count - 1))
      strip.material.opacity = 0.61 * (1 - f ** 3)
    })
  }
  function whirl(where, color, r, height, life) {
    effect(coil(color, true), where, life, (obj, f) => {
      wind(obj, f * 8, r * (1 - (1 - f) ** 3), height * (0.13 + 0.87 * sin(PI * f)), 1 - f * f)
    })
  }
  function burst(where, color, r, life, count = 24) {
    const cloud = shards(color, count)
    const extent = Math.min(r, 3)
    const pieces = Array.from({ length: count }, (_, i) => ({
      a: (i * tau) / count,
      reach: r * (0.52 + random() * 0.48),
      rise: extent * (0.24 + random() * 0.88),
      size: extent * (0.083 + random() * 0.153),
      spin: random() * 4 - 2,
    }))
    effect(cloud, where, life, (obj, f) => {
      const flight = 1 - (1 - f) ** 2
      pieces.forEach(({ a, reach, rise, size, spin }, i) => {
        const d = reach * flight
        stamp(
          obj,
          i,
          d * sin(a),
          0.06 + rise * 4 * f * (1 - f),
          d * cos(a),
          0.23 * size,
          size * (1.12 - 0.65 * f),
          a,
          1.18 + f * spin,
        )
      })
      obj.instanceMatrix.needsUpdate = true
      obj.material.opacity = 1 - f * f
    })
  }

  // Shards rupture the ground in a radial wave, split into clusters,
  // then collapse in place. No per-crystal scene nodes or frame callbacks.
  function frost(where, color, r) {
    const count = settings.quality >= 1 ? 64 : 32
    const ice = shards(color, count)
    const points = Array.from({ length: count }, (_, i) => ({
      angle: (tau * i) / count + random() * 0.066,
      d: r * (0.57 + 0.43 * random()),
      height: (0.61 + random() * 0.83) * (i % 3 === 0 ? 1.32 : 0.78),
      lean: 0.19 + random() * 0.59,
    }))
    effect(ice, where, 1.06, (obj, f) => {
      points.forEach(({ angle, d, height, lean }, i) => {
        const local = T.MathUtils.clamp((f - (0.27 * d) / Math.max(0.01, r)) * 1.46, 0, 1)
        const growth = 1 - (1 - local) ** 10
        const scale = growth * (1 - local ** 2)
        stamp(
          obj,
          i,
          d * sin(angle),
          0.19 * scale,
          d * cos(angle),
          0.19 * height * scale,
          height * scale,
          angle,
          lean - 0.16 * scale,
        )
      })
      obj.instanceMatrix.needsUpdate = true
      obj.material.opacity = 0.93 * (1 - f ** 3)
    })
  }
  function impact(style, type, where, color, r = 2.3) {
    const detail = settings.quality >= 1
    if (type === 'storm') {
      effect(lightning(r, color, detail), where, 0.73, (obj, f) => {
        obj.material.uniforms.age.value = f
      })
    }
    if (type === 'fire' || type === 'nova' || type === 'slam') {
      const ice = type === 'nova'
      effect(shockwave(color, r, ice, detail), where, ice ? 0.95 : 0.82, (obj, f) => {
        obj.material.uniforms.age.value = f
      })
    }
    if (style === 1) whirl(where, color, r, type === 'storm' ? 8 : type === 'nova' ? 1.95 : r * 1.1, 0.81)
    else if (style === 2) burst(where, color, r, 0.84, type === 'nova' ? 52 : 32)
    else if (type === 'nova') frost(where, color, r)
    else if (type === 'fire' && detail) burst(where, color, r * 0.94, 0.68, 19)
  }
  function arcHit(obj) {
    const arc = obj.userData.arc
    if (!arc) return
    if (arc.style === 1) whirl(obj.position, arc.color, 1.2, 0.69, 0.32)
    else burst(obj.position, arc.color, 1.24, 0.32, 10)
  }
  function cast(style, where, color) {
    if (style === 1) whirl(where, color, 0.82, 0.85, 0.31)
    else if (style === 2) burst(where, color, 1.1, 0.32, 12)
    else if (settings.quality >= 1) burst(where, color, 0.65, 0.26, 8)
  }
  function blink(style, from, to, color) {
    const axis = to.clone().sub(from)
    const length = axis.length()
    if (length < 0.1) return
    const basis = new T.Group()
    align(basis, axis)
    if (style === 1) {
      const trail = coil(color)
      basis.add(trail)
      effect(basis, from, 0.53, (_, f) =>
        wind(trail, f * 7, 0.46 + 0.32 * sin(PI * f), length * Math.min(1, f * 5), 1 - f * f),
      )
    } else if (style === 2) {
      const trail = shards(color, 30)
      basis.add(trail)
      effect(basis, from, 0.59, (_, f) => {
        for (let i = 0; i < trail.count; i++) {
          const a = i * 2.4
          const d = (i + 0.5) / trail.count
          const r = 0.18 + 0.62 * sin(d * PI) * sin(f * PI)
          stamp(
            trail,
            i,
            r * sin(a),
            length * (d + (1 - d) * f * f),
            r * cos(a),
            0.1,
            0.38 + 0.18 * cos(i),
            a,
            0.33 - 0.73 * f,
          )
        }
        trail.instanceMatrix.needsUpdate = true
        trail.material.opacity = 1 - f * f
      })
    } else {
      const trail = stream(color, 'blink')
      basis.add(trail)
      effect(basis, from, 0.48, (_, f) => {
        const spread = 0.46 + 1.23 * sin(f * PI)
        trail.scale.set(spread, length * Math.min(1, f * 7), spread)
        trail.material.uniforms.age.value = f * 0.61
        trail.material.uniforms.opacity.value = 1 - f ** 2
      })
    }
  }
  function portal(where, color) {
    const stream = coil(color)
    effect(stream, where, 0.94, (obj, f) => {
      wind(obj, f * 9, 1.4 * (1 - f ** 3), 4.3 * (1 - f) ** 1.5, 1 - f * f)
    })
    burst(where, color, 2.2, 0.76, 22)
  }
  return { cast, blink, impact, arcHit, portal, sweep }
}
