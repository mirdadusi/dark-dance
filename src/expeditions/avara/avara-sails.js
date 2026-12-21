import * as T from 'three'
import { sides } from './avara-obstacles.js'
import { airLift, AVARA, rideProgress } from './avara-plan.js'
import { grade, ramp } from './avara-terrain.js'
export const oak = 0xb47448,
  char = 0x49332c,
  gilt = 0xe5ac5c,
  ash = 0xc4b49f,
  cream = 0xf5dfb2,
  iron = 0x303341,
  teal = 0x166065,
  red = 0x9b2b21,
  ember = 0xff9951,
  turquoise = 0x56e5d7
const { sin, cos, PI } = Math
const tau = 2 * PI

// Ribbed lateen cut from strips. The leech narrows toward the mast
// and the belly carries a different curve along each seam.
export function sail(b, x, y, z, w, h, billow, color = cream) {
  function at(i, j) {
    const t = i / 8,
      v = j / 5
    return [
      x + t * w,
      y + h * (v * (1 - 0.83 * t) + 0.18 * t),
      z + billow * (0.86 * sin(t * PI) * sin(v * PI) + 0.17 * sin(t * PI * 2)),
    ]
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 5; j++) {
      const trim = i === 7 || j === 0 || j === 4
      b.face('cloth', trim ? color : cream, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
    }
    for (const j of [0, 5]) b.beam('wood', oak, ...at(i, j), ...at(i + 1, j), 0.1)
    if (i % 2 === 0) b.beam('metal', gilt, ...at(i, 0), ...at(i, 5), 0.05)
  }
}
export function ring(b, x, y, z, r, thick, c, flat = false, light = false, n = 20) {
  const at = (i) => {
    const a = (tau * i) / n
    return [x + r * cos(a), y + (flat ? 0 : r * sin(a)), z + (flat ? r * sin(a) : 0)]
  }
  for (let i = 0; i < n; i++) b.beam(light ? 'glow' : 'metal', c, ...at(i), ...at(i + 1), thick)
}
export function wheel(b, x, y, z, r, c) {
  ring(b, x, y, z, r, 0.14 * r, gilt)
  ring(b, x, y, z, 0.91 * r, 0.04 * r, c, false, true)
  b.pipe('metal', iron, x, y, z - 0.19 * r, x, y, z + 0.22 * r, 0.22 * r)
  b.sphere('metal', gilt, x, y, z + 0.24 * r, 0.17 * r)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    b.beam('wood', oak, x, y, z, x + 1.23 * r * cos(a), y + 1.23 * r * sin(a), z, 0.082 * r)
  }
}
export function lantern(b, x, y, z, light = ember) {
  b.drum('metal', iron, x, y + 0.51, z, 0.09, 0.43, 0.42, 6)
  b.drum('metal', gilt, x, y - 0.33, z, 0.37, 0.19, 0.16, 6)
  b.drum('glow', light, x, y, z, 0.31, 0.25, 0.64, 6)
  b.light(x, y, z, light, 9, 2.4)
}

// All pennants share one draw call. A signal points towards the
// opposite end of the gorge. Each tip bends further than the root.
export function pennants(root, anchors) {
  const cells = 14,
    count = anchors.length * (cells + 1) * 2
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const indices = [],
    colors = []
  for (const [k] of anchors.entries())
    for (let j = 0; j <= cells; j++) {
      const i = 2 * (k * (cells + 1) + j)
      if (j) indices.push(i - 2, i - 1, i, i - 1, i + 1, i)
      const value = j === 1 || j === 11 ? 1 : 0.79
      colors.push(value, value, value, 1, 1, 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', p)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const cloth = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    flatShading: true,
    vertexColors: true,
    color: red,
    emissive: 0x390d03,
  })
  const mesh = new T.Mesh(geo, cloth)
  mesh.frustumCulled = false
  mesh.name = 'Signal pennants'
  root.add(mesh)
  return (time, signal) => {
    const white = signal.warning || signal.gust
    cloth.color.setHex(white ? 0xffffff : 0xd33c22)
    cloth.emissive.setHex(white ? 0x848692 : 0x420900)
    const a = ramp(signal.t, 80, 81.1)
    for (const [k, [x, y, z, size]] of anchors.entries()) {
      const bearing = (z > -20 ? -1 : 1) * (0.18 + 1.22 * a) + 0.091 * sin(time * 2.7 + k)
      for (let j = 0; j <= cells; j++) {
        const d = j / cells,
          i = (k * (cells + 1) + j) * 2
        const wave = 0.13 * sin(11 * d - 6.7 * time + k) + 0.03 * cos(22 * d - time * 9)
        const u = x + d * size * (cos(bearing) - wave * sin(bearing))
        const v = z + d * size * (sin(bearing) + wave * cos(bearing))
        const h = y + size * d * (wave * 0.47 - 0.13 + 0.2 * a)
        const w = size * (0.142 - 0.133 * d)
        p.setXYZ(i, u, h - w, v)
        p.setXYZ(i + 1, u, h + w, v)
      }
    }
    p.needsUpdate = true
  }
}

// Four hinged cloth facets on each wing and twin lines to the harness.
export function kite(b, x, y, z, r) {
  const nose = [x, y + 0.86 * r, z - 1.6 * r],
    stern = [x, y + 0.49 * r, z + 1.39 * r]
  b.beam('metal', gilt, ...nose, ...stern, 0.09 * r)
  for (const sign of sides) {
    const shoulder = [x + sign * 1.35 * r, y + 1.1 * r, z - 0.16 * r]
    const spine = [x + sign * 0.71 * r, y + 0.64 * r, z + 0.67 * r]
    const tip = [x + sign * 3.1 * r, y + 0.18 * r, z + 1.11 * r]
    b.face('cloth', cream, [nose, shoulder, spine])
    b.face('cloth', red, [nose, spine, stern])
    b.face('cloth', teal, [shoulder, tip, spine])
    b.face('cloth', cream, [spine, tip, stern])
    for (const [from, to] of [
      [nose, shoulder],
      [shoulder, tip],
      [tip, stern],
      [spine, shoulder],
    ])
      b.beam('metal', gilt, ...from, ...to, 0.057 * r)
    b.beam('wood', oak, ...shoulder, x + sign * 0.28 * r, y - 1.13 * r, z, 0.041 * r)
    b.beam('wood', oak, ...tip, x + sign * 0.28 * r, y - 1.13 * r, z, 0.033 * r)
    b.face('cloth', red, [
      tip,
      [tip[0] - 0.19 * sign * r, tip[1], tip[2]],
      [tip[0], y - 0.48 * r, z + 2.94 * r],
    ])
  }
}
export function riders(root, piece, displayPosition) {
  const template = piece((b) => kite(b, 0, 0, 0, 1))
  // Give the wings their own material instance. The masonry shader's
  // overhead fade is anchored to the deck, far below a travelling mage.
  template.traverse((o) => {
    if (o.isMesh) o.material = o.material.clone()
  })
  // The expedition pass runs before actor interpolation. Sample the
  // mage again when Three assembles world matrices for this frame.
  function sync() {
    const p = this.rider
    const pos = p && displayPosition?.(p)
    if (pos) this.position.set(pos.x - AVARA, pos.y + 2.52, pos.z)
    T.Group.prototype.updateMatrix.call(this)
  }
  template.updateMatrix = sync
  const wings = [template]
  return (w, t) => {
    let next = 0
    for (const p of Object.values(w.players)) {
      if (!p.gust || p.x !== AVARA) continue
      if (!wings[next]) {
        wings[next] = template.clone()
        wings[next].updateMatrix = sync
        root.add(wings[next])
      }
      const wing = wings[next++]
      wing.visible = true
      wing.rider = p
      wing.position.set(0, grade(p.z) + airLift(p) + 2.52, p.z)
      wing.rotation.y = p.gust > 0 ? 0 : PI
      wing.rotation.z = 0.13 * sin(rideProgress(p) * PI * 3) + 0.04 * sin(4 * t)
    }
    while (next < wings.length) {
      wings[next].rider = null
      wings[next++].visible = false
    }
  }
}
