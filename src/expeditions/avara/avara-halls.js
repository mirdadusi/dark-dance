import { warning } from '../expedition-warning.js'
import { alarmBounds, GAOL_LANE, KEEL } from './avara-plan.js'
import { avaraFight } from './avara-encounters.js'
import { sides } from './avara-obstacles.js'
import { gaolY, ramp } from './avara-terrain.js'
import {
  oak,
  char,
  ash,
  cream,
  red,
  teal,
  iron,
  gilt,
  ember,
  turquoise,
  wheel,
  lantern,
  ring,
  sail,
} from './avara-sails.js'

const { PI, cos, sin, abs, min } = Math
const black = 0x20232b,
  bronze = 0x995937
function landing(b, prison) {
  // The floor heights agree at both ends of each flight. Each step
  // overlaps the next to close the gap from below in landscape view.
  b.box('wood', char, 0, -0.45, 19, 24, 1.1, 16)
  b.box('wood', char, 0, -0.45, -16.5, 20, 1.1, 7)
  if (prison) {
    for (let i = 0; i < 48; i++) {
      const z = 10.75 - i * 0.5,
        y = gaolY(z)
      b.box('stone', ash, 0, y - 0.21, z, 20, 0.42, 0.504)
      b.box('metal', bronze, 0, y - 0.01, z + 0.213, 20, 0.04, 0.081)
    }
  } else {
    b.box('wood', oak, 0, -0.45, -1, 20, 1.1, 24)
    for (const s of sides)
      for (let k = 0; k < 8; k++) {
        b.box('metal', gilt, 4.78 * s, 0.12, 8.5 - k * 3, 2.1, 0.029, 0.087, s * 0.46)
        b.box('metal', gilt, 3.2 * s, 0.12, 8.5 - k * 3, 2.1, 0.029, 0.087, -s * 0.46)
      }
  }
  for (const s of sides) {
    const x = s * 9.85
    for (let i = 0; i < 12; i++) {
      const z = 11 - 2 * i
      const floor = (v) => (prison ? gaolY(v) : 0.1)
      b.box('metal', bronze, x, floor(z) + 0.65, z, 0.17, 1.36, 0.18)
      b.beam('metal', gilt, x, floor(z) + 1.27, z, x, floor(z - 2) + 1.27, z - 2, 0.16)
    }
    for (const z of [-17, 12, 23]) {
      const x = 8.85 * s
      pillar(b, x, z, 12, 0.77, prison)
      lantern(b, x - s * 0.77, 3.6, z, prison ? ember : turquoise)
      b.beam('wood', oak, x, 10, z, 0, 15, z, 0.55)
    }
    b.box('stone', iron, s * 18, 6, 2, 1.6, 45, 51)
    for (let i = 0; i < 6; i++) {
      const z = -18 + i * 8
      b.box('metal', gilt, s * 16.88, 7, z, 0.68, 26, 0.42)
      b.box('glow', prison ? ember : turquoise, s * 17.16, 7, z + 3.9, 0.18, 12, 1.23)
      b.beam('wood', char, s * 17, 13, z, 0, 17, z, 0.92)
      if (prison) cage(b, s * 13.4, 1 + sin(z * 1.63) * 3, z, 1.04, 18)
      else {
        const x = s * 12
        b.drum('wood', char, x, 5, z, 0.27, 0.39, 25, 8)
        sail(b, x, 1, z, -s * 4.77, 12, 1.48, i % 2 ? teal : red)
      }
    }
  }
  b.box('stone', black, 0, 7, 28, 38, 39, 1)
  b.box('wood', char, 0, 18, 3, 36, 1.14, 52)
  b.box('metal', black, 0, -13, -10, 52, 1, 112)
  ring(b, 0, 0.142, 24, 1.82, 0.12, gilt, true)
  b.box('metal', gilt, 0, 0.129, -29, 2.72, 0.079, 2.72, PI / 4)
  b.box('metal', black, 0, 0.177, -29, 2.42, 0.043, 2.42, PI / 4)
}
function pillar(b, x, z, h, r, prison) {
  b.drum(prison ? 'metal' : 'stone', prison ? iron : cream, x, h * 0.5, z, r * 0.63, r * 0.84, h, 10)
  for (const [k, w] of [
    [0.038, 1.17],
    [0.13, 0.97],
    [0.87, 0.83],
    [0.961, 1.14],
  ]) {
    b.drum('metal', bronze, x, h * k, z, r * w, r * w, h * 0.075, 10)
    b.drum('metal', gilt, x, h * k, z, r * w * 1.06, r * w * 1.06, h * 0.017, 10)
  }
  b.drum('glow', prison ? ember : turquoise, x, h * 0.56, z, r * 0.75, r * 0.79, h * 0.36, 10)
}

// Anchored drum, brass link and eight-spoked trim wheel at each station.
// Use the same dimensions for the harmless lesson and the live deck.
function controls(b, prison) {
  for (const s of sides)
    for (const z of [-32, 16]) {
      const x = s * 4,
        c = s < 0 ? ember : turquoise
      b.drum('metal', bronze, x, 0.13, z, 1.58, 1.74, 0.092, 24)
      b.drum('metal', black, x, 0.175, z, 1.47, 1.52, 0.043, 24)
      ring(b, x, 0.228, z, 1.33, 0.081, c, true, true)
      for (const k of sides) {
        b.box('wood', char, x + 0.74 * k, 0.71, z - 0.94, 0.18, 1.31, 0.27)
        b.sphere('metal', gilt, x + 0.74 * k, 1.41, z - 0.94, 0.18)
      }
      b.pipe('wood', oak, x - 0.89, 1.04, z - 0.94, x + 0.89, 1.04, z - 0.94, 0.39)
      wheel(b, x, 1.22, z - 0.67, 0.62, c)
      if (prison) {
        for (let j = 0; j < 4; j++)
          b.drum('metal', gilt, x - 0.42 + 0.29 * j, 1.05, z - 0.94, 0.13, 0.13, 0.97, 7)
        ring(b, x, 2.18, z - 0.91, 0.24, 0.093, c, false, true, 10)
      } else {
        b.beam('wood', oak, x + 0.67 * s, 1.14, z - 0.94, s * 11, 12, z - 2, 0.11)
        b.face('cloth', s < 0 ? red : teal, [
          [x + 0.84 * s, 1.53, z - 0.94],
          [x + 1.01 * s, 3.9, z - 1.26],
          [x + 1.89 * s, 2.47, z - 1.1],
        ])
      }
      b.light(x, 1.58, z - 0.58, c, 13, 2.46)
    }
}
function cage(b, x, y, z, r, ceiling) {
  const brass = 0xb47c48
  for (const a of [0, 0.28, 3.16, 3.5])
    b.drum('metal', a === 0 || a === 3.5 ? iron : brass, x, y + a * r, z, 1.53 * r, 1.51 * r, r * 0.18, 12)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      u = x + cos(a) * r * 1.41,
      v = z + sin(a) * r * 1.41
    b.box('metal', i % 2 ? iron : brass, u, y + 1.73 * r, v, 0.119 * r, 3.45 * r, 0.111 * r)
    if (i % 2 === 0) b.beam('metal', brass, u, y + 3.42 * r, v, x, y + 4.51 * r, z, 0.16 * r)
  }
  b.beam('metal', iron, x, y + 4.41 * r, z, x, ceiling, z, 0.28 * r)
  for (let h = y + 4.52 * r; h < ceiling; h += r * 1.31)
    b.drum('metal', brass, x, h, z, 0.29 * r, 0.29 * r, 0.29 * r, 6)
  b.drum('glow', ember, x, y + 1.74 * r, z, 0.14 * r, 0.26 * r, 0.83 * r, 7)
}

// Two fourteen-point rosettes overlap around a hub of warm glass. The
// masonry batches merge the individually cut panes into one glowing draw.
function rose(b, x, y, z, r) {
  const point = (d, a, v = 0) => [x + r * d * cos(a), y + r * d * sin(a), z + v]
  for (const k of [1, 0.934, 0.44, 0.28]) ring(b, x, y, z, r * k, 0.036 * r, gilt, false, false, 42)
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7,
      mid = a + PI / 14
    b.face('glow', i % 2 ? turquoise : 0x4498da, [
      point(0.29, a),
      point(0.62, a - 0.16),
      point(0.93, a),
      point(0.62, a + 0.16),
    ])
    b.face('glow', i % 2 ? ember : 0xffdd94, [
      point(0.49, mid),
      point(0.71, a + 0.11),
      point(0.88, mid),
      point(0.71, a + 0.34),
    ])
    b.beam('metal', bronze, ...point(0.26, a), ...point(0.98, a), r * 0.019)
    b.beam('metal', gilt, ...point(0.27, mid), ...point(0.98, mid), r * 0.017)
  }
  wheel(b, x, y, z + 0.09, 0.225 * r, ember)
}
function deck(b, prison) {
  const lane = prison ? GAOL_LANE : KEEL
  b.box(prison ? 'tile' : 'wood', prison ? 0x44434a : 0xbf8750, 0, -0.51, -42, 48, 1.22, 44)
  for (const s of sides) {
    b.box('metal', gilt, s * lane, 0.124, -42, 0.16, 0.043, 44)
    b.box('glow', prison ? ember : turquoise, s * (lane - 0.14), 0.138, -42, 0.068, 0.025, 44)
    for (let i = 0; i < 22; i++) {
      const z = -21 - i * 2
      b.box('metal', bronze, s * 21.84, 0.117, z, 4.26, 0.033, 0.15)
      b.box('metal', prison ? bronze : gilt, s * (lane + 0.37), 0.129, z, 0.61, 0.039, 0.127, s * 0.67)
      if (prison) b.box('metal', black, s * 0.67, 0.123, z, 1.17, 0.036, 0.34, s * 0.43)
    }
    if (!prison) {
      b.box('wood', char, s * (KEEL - 0.25), 0.162, -42, 0.56, 0.11, 44, 0, -s * 0.25)
      b.box('metal', gilt, s * (KEEL - 0.57), 0.289, -42, 0.13, 0.057, 44)
    }
  }
  if (!prison) b.box('wood', 0xcb9959, 0, 0.192, -42, 2 * KEEL - 0.96, 0.173, 44)
  ring(b, 0, 0.131, -42, 18.3, 0.13, gilt, true, false, 56)
  ring(b, 0, 0.132, -42, 17.74, 0.071, bronze, true, false, 56)
}
function vault(b, prison) {
  const light = prison ? ember : turquoise
  b.box('stone', black, 0, 11, -66, 55, 49, 1.48)
  b.box('wood', char, 0, 33, -42, 56, 1.44, 49)
  for (const s of sides) {
    b.box('stone', iron, 26 * s, 8, -42, 1.77, 51, 48)
    b.box('wood', char, s * 18.6, 11, -19, 16, 46, 1)
    for (let i = 0; i < 6; i++) {
      const z = -23 - i * 8
      const x = s * 21.5
      pillar(b, x, z, 21, 1.28, prison)
      b.box('metal', bronze, s * 24.96, 9, z, 0.92, 32, 1.24)
      b.box('glow', light, s * 25.03, 13, z, 0.44, 18, 2.81)
      for (const d of sides) b.box('metal', iron, s * 24.71, 13, z + d * 0.68, 0.18, 18, 0.21)
      if (i % 2 === 1) lantern(b, x - s * 1.19, 3.1, z, light)
      // A pointed rib in three courses supports the open choir.
      const arc = (k) => [x * cos(k * 1.57), 18 + 12.4 * sin(k * 1.57), z]
      for (let j = 0; j < 9; j++) {
        b.beam('wood', char, ...arc(j / 9), ...arc((j + 1) / 9), 0.77)
        const edge = (k) => [x * cos(k * 1.57), 17.39 + 12.4 * sin(k * 1.57), z]
        b.beam('metal', gilt, ...edge(j / 9), ...edge((j + 1) / 9), 0.16)
      }
      if (prison) {
        cage(b, s * 16.8, 7.23 + 2.6 * sin(i * 1.75 + s), z + 1, 1.63, 27.18)
        b.beam('metal', iron, s * 16.8, 25, z, 0, 19, z, 0.51)
      } else {
        b.beam('wood', oak, x, 17, z, s * 11, 28, z - 0.46, 0.32)
        sail(b, s * 20.8, 6.1, z, -s * 9, 13, 1.68, i % 2 ? teal : red)
      }
    }
    const u = s * 13
    b.drum('stone', ash, u, 14, -63, 1.51, 2.44, 31, 9)
    b.drum('metal', gilt, u, 3, -63, 2.33, 2.52, 2.37, 9)
    b.box('cloth', prison ? red : teal, s * 17.22, 11, -64, 4, 19, 0.25)
    b.box('metal', gilt, s * 17.22, 2.14, -64, 4.19, 0.47, 0.38)
  }
  if (prison) {
    wheel(b, 0, 14, -63, 9.12, ember)
    ring(b, 0, 14, -63, 10.43, 0.57, bronze, false, false, 48)
    for (let i = 0; i < 36; i++) {
      const a = (i * PI) / 18
      b.box('metal', gilt, 10.5 * cos(a), 14 + 10.5 * sin(a), -63, 0.87, 2.12, 1.02, 0, a + PI / 2)
    }
    for (const s of sides) b.beam('metal', iron, s * 21, 19, -37, s * 4, 5, -63, 0.71)
  } else rose(b, 0, 14, -64, 11.67)
}

// Both assemblies are high enough to leave the warden clear in the
// landscape camera. Their pivots stay fixed as the cage drops or bell rolls.
function mechanism(piece, prison) {
  const hanging = piece(
    (b) => {
      if (prison) {
        cage(b, 0, 0, 0, 2.43, 29)
        ring(b, 0, 2.1, 0, 3.96, 0.171, ember, true, true, 32)
        ring(b, 0, 6.91, 0, 3.96, 0.171, ember, true, true, 32)
      } else {
        b.box('wood', oak, 0, -0.2, 0, 10.71, 1.35, 1.45)
        for (const s of sides) b.drum('metal', gilt, s * 4.2, -0.12, 0, 0.49, 0.59, 1.73, 10)
        const profile = [
          [0, 1.45],
          [1, 2.43],
          [2.5, 2.93],
          [5.01, 3.31],
          [6.68, 4.16],
          [7.26, 4.89],
          [7.7, 4.61],
        ]
        for (let i = 1; i < profile.length; i++) {
          const [from, r] = profile[i - 1],
            [to, q] = profile[i]
          b.drum('metal', i === 4 || i === 6 ? gilt : bronze, 0, -(to + from) / 2, 0, r, q, to - from, 32)
        }
        for (const [h, r] of [
          [1.63, 2.76],
          [2.29, 2.97],
          [5.17, 3.48],
          [6.98, 4.67],
        ])
          ring(b, 0, -h, 0, r, 0.12, gilt, true, false, 32)
        b.pipe('metal', gilt, 0, -7.65, 0, 0, -9.6, 0, 0.36)
        b.sphere('metal', gilt, 0, -9.43, 0, 1, 1.23, 1, true)
        ring(b, 0, -7.69, 0, 4.64, 0.13, turquoise, true, true, 36)
      }
    },
    0,
    -47,
  )
  hanging.traverse((o) => o.geometry?.attributes.plot.array.fill(0))
  const lesson = piece(
    (b) => {
      if (prison) cage(b, 0, 0, 0, 0.57, 10)
      else {
        hullMiniature(b)
        for (const s of sides) sail(b, 0, 0.83, 0, s * 1.98, 2.23, 0.38, s < 0 ? red : teal)
      }
    },
    0,
    12.34,
  )
  lesson.position.y = 4.9
  return (time, f, p, camera) => {
    const overhead = camera?.matrixWorldInverse.elements[6] >= 0.6
    hanging.visible = lesson.visible = !overhead
    if (prison) {
      const lower =
        f.phase === 'lower'
          ? ramp(6 - f.remaining, 0, 6)
          : f.phase === 'brake' || f.phase === 'strike'
          ? 1
          : 0
      hanging.position.y = 15 - 7.1 * lower + 0.17 * sin(time * 1.37)
      hanging.rotation.y = 0.097 * sin(time * 0.78)
      lesson.position.y = p?.drill ? 3.16 : 4.83
    } else {
      hanging.position.y = 21
      const motion = { starboard: 1, port: -1, starboardAgain: 0.62, portAgain: -0.62 }
      hanging.rotation.z = (motion[f.phase] ?? 0.11) * 0.53 * sin(time * 1.56)
      lesson.rotation.z = [0.23, -0.17, 0.12, -0.07][p?.drill] || 0.23
    }
  }
}
function hullMiniature(b) {
  b.box('wood', char, 0, 0, 0, 4.55, 0.72, 1.33)
  b.beam('wood', oak, 0, 0.22, 0, 0, 3.31, 0, 0.13)
  for (const s of sides) b.beam('wood', oak, s * 1.62, 0, 0, s * 4.76, 9, 0, 0.082)
}

export function halls(zone, root, piece) {
  const prison = zone === 1
  piece((b) => {
    landing(b, prison)
    deck(b, prison)
    controls(b, prison)
    vault(b, prison)
  })
  const animate = mechanism(piece, prison)
  const danger = warning(root, alarmBounds(zone), 0.316, -42, 44)
  return (w, p, _t, _dt, camera) => {
    const f = avaraFight(w, zone)
    danger(f.phase === 'warning' ? f.remaining : 0)
    animate(w.time, f, p, camera)
  }
}
