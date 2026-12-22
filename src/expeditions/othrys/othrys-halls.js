import * as T from 'three'
import { stream } from '../../world/grove.js'
import { sides } from './othrys-obstacles.js'
import { ribs, gap } from './othrys-plan.js'
import { othrysFight } from './othrys-encounters.js'
import { ramp } from './othrys-terrain.js'
import {
  brass,
  iron,
  bronze,
  limestone,
  slate,
  scarlet,
  ice,
  gold,
  tau,
  gear,
  lamp,
  arch,
  inlay,
} from './othrys-ironwork.js'
const { cos, sin, PI, min, max } = Math
const purple = 0x8c88ef
function nave(b, axis) {
  const light = axis ? ice : scarlet
  b.box('stone', iron, 0, -1.7, -19, 62, 0.44, 116)
  b.box('stone', slate, 0, 33, -19, 62, 0.65, 116)
  b.box('tile', axis ? 0x33394c : 0x685249, 0, -0.28, -42, 48, 0.76, 44)
  b.box('tile', axis ? 0x333b53 : 0x483a31, 0, -0.28, 3.55, 20, 0.76, 47.1)
  b.box('tile', slate, 0, -0.29, 19, 24, 0.76, 16)
  b.box('stone', iron, 0, 15, 28, 62, 34, 2)
  b.box('stone', iron, 0, 15, -69, 62, 36, 2)
  for (const s of sides) {
    b.box('stone', iron, s * 30, 15, -19, 1, 37, 116)
    b.box('stone', slate, s * 9.94, 0.26, 3.6, 0.37, 0.45, 47)
    b.box('metal', brass, s * 9.94, 0.53, 3.6, 0.39, 0.11, 47)
    for (const x of [1.73, 2, 7.44]) b.box('metal', brass, s * x, 0.11, 3.5, 0.088, 0.03, 47)
    for (const z of [22, 13, 4, -5, -14]) {
      const x = s * 8.86
      b.drum('stone', slate, x, 9, z, 0.72, 1.02, 18, 8)
      for (const h of [0.46, 1.17, 6.6, 7.27, 14.4]) b.drum('metal', bronze, x, h, z, 1.09, 1.16, 0.33, 8)
      lamp(b, x - s * 0.89, 3.84, z, 1.73, light, true)
      b.beam('metal', brass, x, 6.62, z, x - s * 3.1, 14.5, z, 0.29)
      if (s > 0) continue
      arch(b, 0, 7.2, z, 8.85, 9, 0.94, 'stone', slate, 1.57)
      arch(b, 0, 6.61, z, 8.75, 9, 0.18, 'glow', light, 0.51)
      b.beam('metal', bronze, 0, 15, z, 0, 8.56, z, 0.14)
      lamp(b, 0, 8.2, z, 1.69, light)
    }
    for (const z of [-24, -33, -42, -51, -60]) {
      const x = 22.3 * s
      b.drum('stone', slate, x, 11, z, 0.82, 1.17, 22, 10)
      for (const h of [0.53, 1.66, 9, 10, 19]) b.drum('metal', brass, x, h, z, 1.33, 1.36, 0.33, 10)
      b.beam('metal', bronze, x, 10, z, x - s * 3.9, 19, z, 0.39)
      lamp(b, x - s * 0.89, 4.4, z, 2.1, light, true)
      b.box('glow', light, s * 29, 10, z, 1, 18, 1.22)
      if (s > 0) continue
      arch(b, 0, 14.4, z, 22.3, 17.1, 1.52, 'stone', slate, 2.67)
      arch(b, 0, 14.4, z + 0.81, 22.3, 16.22, 0.31, 'metal', brass, 0.71)
    }
  }
}
function controls(b, axis) {
  for (const z of [16, -32])
    for (const s of sides) {
      const x = s * 4
      b.drum('stone', slate, x, 0.38, z, 0.7, 0.95, 0.56, 8)
      b.drum('metal', brass, x, 0.66, z, 0.71, 0.74, 0.15, 8)
      if (s < 0) {
        if (axis) {
          gear(b, x, 1.43, z, 0.8, 12, ice)
          b.pipe('metal', brass, x + 0.42, 1.82, z, x + 0.42, 1.82, z + 0.42, 0.091)
        } else {
          b.box('metal', iron, x, 1, z, 1.13, 0.53, 0.73)
          b.box('glow', gold, x, 1.29, z, 0.96, 0.08, 0.56)
          b.box('metal', bronze, x, 1.71, z, 0.82, 0.39, 0.65)
          b.drum('metal', brass, x, 2.09, z, 0.09, 0.13, 0.86)
          for (const k of sides) b.box('metal', brass, x + k * 0.53, 1.32, z, 0.11, 1.2, 0.13)
        }
      } else if (axis) {
        for (const k of sides) b.beam('metal', bronze, x + k * 0.39, 0.6, z, x + k * 0.33, 1.52, z, 0.23)
        b.sphere('glow', purple, x, 1.27, z, 0.27, 0.54, 0.27)
        b.box('metal', brass, x, 1.67, z, 1.05, 0.24, 0.46)
      } else {
        b.drum('metal', bronze, x, 1.15, z, 0.26, 0.45, 0.95, 6)
        b.drum('glow', scarlet, x, 1.53, z, 0.3, 0.34, 0.19, 6)
        b.drum('metal', iron, x, 1.76, z, 0.59, 0.42, 0.29, 8)
        for (const k of sides) b.beam('metal', brass, x, 1.54, z, x + k * 0.8, 1.95, z, 0.12)
      }
    }
}
function forge(b) {
  // The two cantilevers shelter precisely the inlaid stone rectangles.
  for (const { u, z, halfX, halfZ } of ribs) {
    b.box('tile', limestone, u, 0.129, z, halfX * 2, 0.048, halfZ * 2)
    b.box('metal', iron, u, 9, z, halfX * 2, 0.56, halfZ * 2)
    for (const s of sides) {
      b.box('metal', brass, u + s * halfX, 0.159, z, 0.088, 0.029, halfZ * 2)
      b.box('metal', brass, u, 0.159, z + s * halfZ, halfX * 2, 0.029, 0.088)
      b.beam('metal', brass, u + s * 2, 9, z, u + s * 2, 27, z, 0.171)
      lamp(b, u + s * 1.95, 8.21, z, 1.22, gold)
    }
  }
  b.box('stone', slate, 0, 0.68, -65, 22, 1.32, 2)
  for (const s of sides) {
    const x = s * 6.4
    b.box('stone', iron, x, 15, -62, 3.61, 35, 3.4)
    b.box('glow', scarlet, x, 13, -60.26, 0.49, 28, 0.26)
    for (let i = 0; i < 6; i++) b.box('metal', bronze, x, 2 + i * 4.44, -62, 4.21, 0.57, 4.02)
    for (const v of [10.33, 16.42, 19.77]) {
      // Runnels of liquid iron spill from louvers high in the wall.
      b.box('stone', slate, s * v, 14.3, -66, 2.1, 28, 2.2)
      b.box('glow', scarlet, s * v, 8, -64.7, 1.46, 18, 0.69)
      b.box('glow', gold, s * v, 8, -64.34, 0.4, 18, 0.17)
      b.box('metal', bronze, s * v, 17.22, -65.46, 3.04, 1.18, 3.2)
    }
    for (const x of [11.63, 19.2]) {
      b.box('metal', iron, s * x, 0.108, -42, 1.16, 0.037, 44)
      b.box('glow', scarlet, s * x, 0.129, -42, 0.7, 0.019, 44)
      for (let j = 0; j < 42; j++) b.box('metal', iron, s * x, 0.159, j - 63.5, 1.15, 0.048, 0.29)
    }
  }
  b.box('stone', iron, 0, 1.25, -62.91, 7, 2.44, 4)
  b.box('metal', bronze, 0, 2.7, -62.91, 9.23, 0.89, 4.82)
  b.box('glow', gold, 0, 3.24, -62.91, 6.48, 0.29, 4.26)
  b.light(0, 3.29, -60.12, scarlet, 94, 8.1)
}
function hammer(b) {
  b.box('metal', iron, 0, 11.38, 0, 2.6, 20, 2.84)
  b.box('metal', brass, 0, 11.38, 1.42, 0.84, 20, 0.25)
  b.box('metal', bronze, 0, 2.3, 0, 8.84, 4.63, 5.13)
  b.box('glow', scarlet, 0, 0.28, 0, 8.79, 0.61, 5.22)
  for (const x of sides) b.box('metal', brass, x * 3.51, 2.29, 0, 0.85, 4.74, 5.33)
  gear(b, 0, 2.48, 2.74, 2.14, 18, gold)
}
function axisChamber(b) {
  // Three interleaving galleries rise around the arena. Use broad steps
  // on one continuous underlying slab to avoid pinholes between segments.
  for (let k = 0; k < 3; k++) {
    const radius = 7 + 6 * k
    inlay(b, 0, 0.117, -42, radius, 80, brass, 0.25)
    inlay(b, 0, 0.117, -42, radius - 0.39, 80, k === 1 ? purple : ice, 0.105, 'glow')
    for (let i = 0; i < 36; i++) {
      const a = (tau * i) / 36
      b.box(
        'metal',
        brass,
        radius * sin(a),
        0.128,
        -42 + radius * cos(a),
        0.17,
        0.029,
        i % 3 ? 0.48 : 1.04,
        a,
      )
    }
    const r = 24.6 + k * 0.55
    for (let i = 0; i < 59; i++) {
      const a = 1 + i * 0.074,
        y = 1.27 + k * 7.8 + i * 0.127,
        x = r * sin(a),
        z = -42 + r * cos(a)
      b.box('stone', slate, x, y, z, 1.99, 0.96, 2.75, a)
      b.box('metal', brass, x, y + 0.51, z, 2, 0.079, 2.97, a)
      if (i % 3 === 0) lamp(b, x, y + 1.49, z, 1.35, k === 1 ? purple : ice)
      if (i % 6 === 0) b.box('metal', bronze, x, y * 0.5, z, 0.71, y, 0.86, a)
    }
  }
  b.drum('metal', iron, 0, 0.119, -42, 3.92, 4, 0.034, 56)
  inlay(b, 0, 0.141, -42, 3.69, 56, ice, 0.13, 'glow')
  for (const s of sides) {
    b.beam('glow', ice, s * 4.51, 0.14, -36, s * 3.08, 0.14, -34, 0.139)
    b.beam('glow', ice, s * 4.51, 0.14, -32, s * 3.08, 0.14, -34, 0.139)
  }
  inlay(b, gap.u, 0.14, gap.z, gap.r, 52, brass, 0.113)
}
function pool(root, x, z, geometry) {
  const m = new T.MeshBasicMaterial({
    color: 0x68ffd7,
    transparent: true,
    opacity: 0.81,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const mesh = new T.Mesh(geometry, m)
  mesh.position.set(x, 0.187, z)
  mesh.rotation.x = -PI / 2
  mesh.visible = false
  root.add(mesh)
  return mesh
}
export function chambers(zone, root, piece) {
  const axis = zone === 2
  piece((b) => {
    nave(b, axis)
    controls(b, axis)
    if (axis) axisChamber(b)
    else forge(b)
  })
  const machine = piece(axis ? (b) => gear(b, 0, 0, 0, 12.37, 48, ice, true) : hammer)
  machine.position.set(0, axis ? 13 : 10, axis ? -63.4 : -62.91)
  const trains = axis
    ? [-1, 1].map((s) => {
        const rack = piece((b) => gear(b, 0, 0, 0, 5.7, 24, purple))
        rack.position.set(s * 14.36, 8.1, -58)
        return rack
      })
    : []
  const safe = axis
    ? [pool(root, gap.u, gap.z, new T.CircleGeometry(gap.r, 80))]
    : ribs.map((b) => pool(root, b.u, b.z, new T.PlaneGeometry(2 * b.halfX, 2 * b.halfZ)))
  const danger = pool(root, 0, -42, new T.PlaneGeometry(48, 44))
  danger.material.color.setHex(0xb72d1e)
  danger.position.y = 0.17
  danger.renderOrder = 1
  for (const m of safe) m.renderOrder = 2
  const particles = new T.BufferGeometry(),
    n = 523
  const xyz = new T.Float32BufferAttribute(new Float32Array(n * 3), 3)
  particles.setAttribute('position', xyz)
  const sparks = new T.Points(
    particles,
    new T.PointsMaterial({
      color: axis ? ice : gold,
      size: 0.104,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  sparks.frustumCulled = false
  root.add(sparks)
  const r = stream(5703)
  const seeds = Array.from({ length: n }, () => [r() * tau, r(), r()])
  return (w) => {
    const state = othrysFight(w, zone),
      t = w.time
    const warning = state.phase === 'warning',
      open = state.phase === 'strike'
    const f = (t * 0.217) % 1,
      impact = ramp(f, 0.82, 1)
    if (axis) {
      machine.rotation.z = 0.139 * t
      for (const m of trains) m.rotation.z = -0.307 * t
    } else machine.position.y = 3.37 + 18.6 * ramp(f, 0, 0.67) * (1 - impact * impact)
    danger.visible = warning
    danger.material.opacity = 0.24 + 0.084 * sin(t * 16.43)
    for (const m of safe) {
      m.visible = warning || open
      m.material.opacity = warning ? 0.69 + 0.14 * sin(t * 8) : 0.19
    }
    const burst = min(f * 7, 1)
    for (let i = 0; i < n; i++) {
      const [a, u, v] = seeds[i]
      if (axis) {
        const theta = a + t * 0.27
        const radius = 12.4 + u * 6.6
        xyz.setXYZ(i, radius * cos(theta), 13 + radius * sin(theta), -59 + 5.33 * v)
      } else {
        const age = (t * 0.29 + u) % 1
        if (i > 267)
          xyz.setXYZ(i, (i % 2 ? 1 : -1) * (10 + v * 10) + cos(a) * age, 1 + age * 18, -63 + sin(a) + age * 2)
        else
          xyz.setXYZ(
            i,
            sin(a) * (3 + u * 11 * burst),
            3.22 + v * 4.57 * (1 - (burst * 2 - 1) ** 2) - 3 * burst ** 4,
            -61.1 + (u + 0.28) * 7 * burst,
          )
      }
    }
    xyz.needsUpdate = true
  }
}
