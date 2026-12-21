import { sides, wrecks, shelters } from './avara-obstacles.js'
import { grade, prairie } from './avara-terrain.js'
import {
  oak,
  char,
  red,
  teal,
  gilt,
  cream,
  ember,
  turquoise,
  iron,
  lantern,
  sail,
  kite,
} from './avara-sails.js'
const { abs, PI, sin, cos } = Math

// Plank courses follow the rising stern. Gaps in the wrecks reveal the
// ribs, but on a flying ship all the strakes run right up to the rail.
export function hull(b, x, y, z, r, broken = false) {
  for (const s of sides) {
    function at(i, j) {
      const t = i / 8,
        h = j / 4
      const width = (0.38 + 3.46 * sin(h * 1.48)) * (1 - 0.82 * t * t)
      return [
        x + s * r * width,
        y + r * (-2.78 + 4.49 * h + t * t * (1.74 + 0.89 * t)),
        z + r * 10 * t * (0.87 + 0.13 * h),
      ]
    }
    for (let i = -8; i < 8; i++) {
      for (let j = 0; j < 4; j++) {
        if (broken && (4 * i + j) % 11 === 0) continue
        b.face('wood', j % 2 ? oak : char, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
      }
      b.beam('wood', char, ...at(i, 0), ...at(i, 4), 0.23 * r)
      b.beam('metal', gilt, ...at(i, 4), ...at(i + 1, 4), 0.21 * r)
      if (!broken) b.beam('glow', ember, ...at(i, 2), ...at(i + 1, 2), 0.067 * r)
    }
  }
  b.beam('wood', char, x, y - 2.65 * r, z - 9 * r, x, y - 2.65 * r, z + 9 * r, 0.98 * r)
  if (!broken) b.box('wood', char, x, y + 1.21 * r, z, 5.3 * r, 0.57 * r, 14 * r)
}
function wreck(b, x, z, anchors) {
  const y = prairie(x, z)
  hull(b, x, y, z, 1, true)
  const lean = sin(z) * 5.7
  b.beam('wood', char, x, y, z, x + lean, y + 16, z, 0.47)
  b.beam('wood', oak, x - 4 + lean * 0.7, y + 11, z, x + 6 + lean * 0.7, y + 11, z, 0.34)
  for (const d of sides) b.beam('metal', iron, x + lean, y + 15, z, x, y + 3, z + d * 9, 0.11)
  b.face('cloth', cream, [
    [x + lean * 0.7 - 3.8, y + 11, z],
    [x + lean * 0.7 + 0.8, y + 11, z],
    [x + 0.5, y + 5.4, z + 0.45],
  ])
  b.face('cloth', red, [
    [x + lean * 0.7 + 1.1, y + 11, z],
    [x + lean * 0.7 + 5.88, y + 11, z],
    [x + 3.2, y + 7.86, z - 0.82],
  ])
  anchors.push([x + lean, y + 15.51, z, 4])
}
function rest(b, z, anchors) {
  const y = grade(z)
  for (let i = -2; i <= 2; i++) {
    for (const s of sides) {
      const u = 6 * s,
        v = z + 6 * i
      // A level canopy rests on different length posts along the slope.
      const foot = prairie(u, v)
      b.box('wood', char, u, (foot + y) / 2 + 3.79, v, 0.4, y - foot + 8.48, 0.46)
      b.beam('wood', oak, u, y + 6.92, v, 0, y + 9.32, v, 0.29)
      b.beam('metal', gilt, u, y + 4.47, v, 3 * s, y + 7.87, v, 0.19)
      b.box('metal', gilt, u, foot + 1.24, v, 0.6, 0.49, 0.59)
      if (i === 2 || i === -2) {
        lantern(b, u, foot + 3, v)
        anchors.push([u, y + 7.65, v, 4])
      }
      if (i === 2) continue
      const point = (k, d) => [
        s * k * 1.57,
        y + 9.44 - 0.65 * k - 0.49 * sin(k * 0.78) - 0.48 * sin((d * PI) / 6),
        v + d,
      ]
      for (let k = 0; k < 4; k++)
        for (let d = 0; d < 6; d += 2)
          b.face('cloth', k === 3 ? (i % 2 ? teal : red) : cream, [
            point(k, d),
            point(k + 1, d),
            point(k + 1, d + 2),
            point(k, d + 2),
          ])
    }
  }
}
function bridge(b, anchors) {
  const y = grade(0)
  b.box('wood', oak, 0, y - 0.37, -20, 13, 0.83, 90)
  for (const s of sides) {
    const x = s * 6.37
    for (let i = 0; i < 15; i++) {
      const z = 25 - i * 6
      const arch = (t) => [x, y - 1 - 0.0137 * (t + 20) ** 2, t]
      b.beam('wood', char, ...arch(z), ...arch(z - 6), 1.25)
      b.beam('wood', oak, x, y - 0.14, z, ...arch(z - 6), 0.61)
      b.box('wood', char, x, y + 0.51, z, 0.25, 2.1, 0.28)
      for (const h of [0.46, 1.31]) b.box('wood', oak, x, y + h, z - 3, 0.21, 0.23, 6.1)
    }
    for (const z of [44, -84]) {
      const u = 4.55 * s
      b.drum('wood', char, u, y + 6.6, z, 0.27, 0.54, 13.2, 8)
      for (let h = 2; h < 13; h += 3) b.drum('metal', gilt, u, y + h, z, 0.49, 0.56, 0.27, 8)
      lantern(b, u, y + 13.53, z, turquoise)
      anchors.push([u, y + 12.6, z, 7])
    }
  }
}
export function causeway(piece, anchors) {
  const groups = []
  for (const [x, z] of wrecks) groups.push(piece((b) => wreck(b, x, z, anchors)))
  for (const z of shelters) groups.push(piece((b) => rest(b, z, anchors)))
  groups.push(piece((b) => bridge(b, anchors)))
  const ships = []
  for (const [x, z, h, r] of [
    [-44, 495, 22, 0.95],
    [36, 353, 32, 1.47],
    [-46, -55, 19, 1.38],
    [33, -190, 15, 1.17],
    [-31, -514, 29, 1.51],
    [34, -611, 23, 1],
  ]) {
    const ship = piece(
      (b) => {
        hull(b, 0, 0, 0, r)
        b.drum('wood', char, 0, 9 * r, 0, 0.12 * r, 0.31 * r, 17 * r)
        for (const s of sides) {
          sail(b, 0, 4 * r, 0, s * 9 * r, 12 * r, 1.9 * r, s < 0 ? teal : red)
          b.beam('metal', gilt, 0, 16 * r, 0, 0, 3 * r, s * 9 * r, 0.082 * r)
        }
      },
      x,
      z,
    )
    ships.push({ ship, x, h: h + grade(z) })
  }
  for (const [x, z] of [
    [0, 670],
    [-31, 610],
    [31, -303],
  ]) {
    const wing = piece((b) => kite(b, 0, 0, 0, 2.12), x, z)
    ships.push({ ship: wing, x, h: grade(z) + (x === 0 ? 7 : 38) })
    groups.push(
      piece((b) => {
        for (const s of sides) {
          const y = grade(z)
          b.beam('wood', oak, x + s * 2.7, y, z, x + s * 0.59, y + (x === 0 ? 4.7 : 35.7), z, 0.065)
        }
      }),
    )
  }
  return {
    groups,
    update(t, strength) {
      for (const { ship, h, x } of ships) {
        ship.visible = true
        ship.position.y = h + 0.26 * sin(t * 1.62 + x) + strength * 0.43
        ship.rotation.z = 0.049 * cos(t * 0.62 + x)
        ship.rotation.y = x === 0 ? 0 : 1.04 + 0.23 * sin(x + t * 0.31)
      }
    },
  }
}
