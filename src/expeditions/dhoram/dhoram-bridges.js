import * as T from 'three'
import { stormAt, stormSpans, flashTimes, STORM_SECONDS } from './dhoram-plan.js'
import { grade } from './dhoram-terrain.js'
import {
  sides,
  basalt,
  iron,
  fire,
  copper,
  gold,
  limestone,
  slate,
  bell,
  cable,
  arch,
} from './dhoram-works.js'
import { warning } from '../expedition-warning.js'
const { sin } = Math

function trestle(b, x, y, z) {
  b.drum('stone', basalt, x, y - 18, z, 1.1, 3.8, 36, 8)
  b.drum('stone', limestone, x, y + 5.25, z, 0.67, 1, 10.5, 8)
  for (const h of [0.46, 1.02, 4.99, 9.82, 10.55]) b.drum('metal', copper, x, y + h, z, 1.09, 1.15, 0.42, 8)
  b.drum('roof', slate, x, y + 12.29, z, 0.06, 1.46, 3.16, 8)
  b.drum('glow', fire, x, y + 10.06, z, 0.88, 0.88, 0.43, 8)
  b.light(x, y + 10.05, z, fire, 12, 2.4)
}
function span(b, y, z) {
  b.box('metal', iron, 0, y - 0.45, z, 18, 0.72, 36.3)
  for (let i = 0; i < 60; i++) {
    const u = z + i * 0.6 - 17.7
    b.box('wood', i % 3 ? 0x976543 : 0x856041, 0, y - 0.11, u, 18, 0.22, 0.585)
    if (i % 3 === 0) b.box('metal', copper, 0, y + 0.024, u, 17.92, 0.05, 0.083)
  }
  for (const s of sides) {
    const x = 8.6 * s
    for (const n of sides) {
      const end = z + n * 17
      trestle(b, x, y, end)
      cable(b, [x, y + 10.53, end], [x + s * 3.1, y - 0.2, z + n * 26], 2.42, 0.18)
      b.box('metal', gold, x, y + 1.3, end, 0.27, 2.6, 0.33)
    }
    // Rain hood on both sides. Slots break the silhouette at eye level.
    b.box('roof', slate, s * 6.96, y + 3.99, z, 4.45, 0.19, 35.2, 0, -s * 0.29)
    b.box('wood', iron, s * 4.99, y + 4.42, z, 0.24, 0.31, 35.2)
    b.box('metal', gold, s * 5.01, y + 0.042, z, 0.18, 0.061, 35.2)
    b.box('metal', iron, x, y + 1.15, z, 0.26, 0.24, 35.2)
    cable(b, [x, y + 10.43, z - 17], [x, y + 10.43, z + 17], 4.7, 0.215)
    for (let i = -5; i <= 5; i++) {
      const v = i * 3.11
      b.box('metal', copper, x, y + 2.18, z + v, 0.16, 4.6, 0.23)
      b.beam('metal', copper, x, y + 3.43, z + v, s * 4.95, y + 4.5, z + v, 0.15)
      b.beam('wood', iron, x, y + 2.18, z + v, s * 6.77, y + 4.03, z + v, 0.23)
      b.beam('metal', iron, x, y - 0.54, z + v, x, y + 5.83 + 4.7 * (v / 17) ** 2, z + v, 0.125)
      b.beam('metal', iron, x, y - 0.15, z + v, s * 7, y - 2.51, z + v + 0.92, 0.32)
      if (i % 2 === 0) b.box('glow', 0xffd989, s * 5.21, y + 4.2, z + v, 0.19, 0.47, 0.23)
    }
  }
  for (const s of sides) {
    const u = z + s * 17
    b.box('stone', basalt, 0, y - 18, z + s * 18.94, 19.1, 35.8, 1.91)
    arch(b, 0, y, u, 8.52, 4.38, 0.86)
    b.pipe('metal', gold, 0, y + 11.5, u, 0, y + 10, u, 0.113)
    bell(b, 0, y + 10, u, 1.61)
  }
}
// A localized, branching bolt reconstructs the scheduled strike even when
// the mage arrives late. The same seed gives stable forks across frames.
function bolt(root, y, z) {
  const pos = [],
    colors = []
  function fork(x, h, v, length, bend, n, seed) {
    for (let i = 0; i < n; i++) {
      const t = i / n
      const u = x + bend / n + 0.83 * sin(i * 12.23 + seed) + 0.43 * sin(i * 36.46 + seed),
        w = v + 0.46 * sin(i * 5.47 + seed)
      // Build crossed ribbons round a white core. Browser line widths
      // vary by GPU and a one-pixel polyline disappears in the downpour.
      const rise = length / n
      for (const axis of [
        [1, 0],
        [0, 1],
      ]) {
        const edge = (X, Y, Z, d) => {
          pos.push(X + axis[0] * d, Y, Z + axis[1] * d)
          const strength = d === 0 ? 2.36 : 0
          colors.push(0.55 * strength, 0.83 * strength, strength)
        }
        for (const s of sides) {
          const d = s * (n > 32 ? 0.136 : 0.054)
          edge(x, h, v, 0)
          edge(u, h + rise, w, 0)
          edge(u, h + rise, w, d)
          edge(x, h, v, 0)
          edge(x, h, v, d)
          edge(u, h + rise, w, d)
        }
      }
      if (n > 32 && (i === 4 || i === 9 || i === 18 || i === 43))
        fork(x, h, v, (1 - t) * length * 0.2, 13 * sin(i * 0.88), 21, seed * i)
      x = u
      h += length / n
      v = w
    }
  }
  fork(0, y, z, 74, -12, 106, z * 0.43)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const flash = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  flash.material.forceSinglePass = true
  root.add(flash)
  return flash
}
export function bridges(root, piece) {
  const spans = stormSpans.map((z, index) => {
    const y = grade(z)
    piece((b) => span(b, y, z))
    const danger = warning(root, [[0, 10]], y + 0.09, z, 30)
    const flash = bolt(root, y, z)
    const bars = sides.map((s) => {
      const bar = piece(
        (b) => {
          for (const n of sides) {
            b.box('metal', gold, 0, -0.96, n * 14, 0.36, 1.92, 0.097)
            b.box('glow', fire, 0, -1.62, n * 14, 0.41, 0.38, 0.16)
          }
        },
        s * 5.42,
        z,
      )
      bar.position.y = y + 4.24
      return bar
    })
    return (time, state) => {
      const active = state.index === index && state.warning
      for (const bar of bars) bar.rotation.z = sin(time * (active ? 12 : 2.1)) * (active ? 0.23 : 0.042)
      danger(active ? state.remaining : 0)
      const age = (time % STORM_SECONDS) - flashTimes[index]
      flash.visible = age >= 0 && age < 0.52
      if (flash.visible) flash.material.opacity = 1 - age / 0.52
    }
  })
  return (time) => {
    const state = stormAt(time)
    for (const draw of spans) draw(time, state)
  }
}
