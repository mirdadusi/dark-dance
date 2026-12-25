import { frontage, lancet } from './city.js'
import { finishNow } from '../slices.js'
import {
  palaceFloors,
  cathedralFloors,
  palaceEdges,
  cathedralEdges,
  palacePillars,
  palaceHeight,
} from '../../world/palace-plan.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const gilt = 0xc8924f,
  gold = 0xffc97e,
  iron = 0x383440,
  oak = 0x654130
const slate = 0x484458,
  ash = 0x70677b
export const cathedralTheme = {
  wall: 0x928889,
  edge: 0xd7c9b0,
  cloth: 0x731a3b,
  glass: 0x436fc7,
  vault: 0x40b8b2,
}

// High vaults consist of two converging ribs. Thin adjoining faces close
// the spandrels above a door, while open arches cross the nave overhead.
function vault(f, t, y, w, spring, rise, top = 0) {
  const edge = (s, i, v) => {
    const a = (i * PI) / 12
    return [
      s * w * (1 - 0.65 * (1 - cos(a)) - (0.35 * i) / 6),
      y + spring + rise * (0.76 * sin(a) + (0.24 * i) / 6),
      v,
    ]
  }
  for (const s of sides) {
    if (top) {
      f.box('stone', t.edge, s * w, y + spring / 2, 0, 0.59, spring, 0.97)
      for (const h of [0.26, spring - 0.2]) f.box('metal', gilt, s * w, y + h, 0, 0.71, 0.28, 1.12)
    }
    for (let j = 0; j < 6; j++) {
      const a = edge(s, j, 0),
        b = edge(s, j + 1, 0)
      f.beam('stone', t.edge, a, b, top ? 0.64 : 0.42)
      if (top) {
        const corner = [a[0], y + spring + rise, 0]
        f.face('stone', t.wall, j === 5 ? [a, b, corner] : [a, b, [b[0], corner[1], 0], corner])
        f.beam('metal', gilt, edge(s, j, 0.33), edge(s, j + 1, 0.33), 0.094)
      }
    }
  }
  if (top)
    f.box('stone', t.wall, 0, y + (top + spring + rise) / 2, 0, w * 2 + 0.25, top - spring - rise, 0.63)
  f.box('metal', gilt, 0, y + spring + rise, 0, 0.68, 0.68, 0.9, PI / 4)
  f.box('glow', t.glass, 0, y + spring + rise, 0, 0.36, 0.36, 0.94, PI / 4)
}

function rose(f, t, y, r) {
  const pt = (k, scale, d) => [r * scale * sin((k * PI) / 8), y + r * scale * cos((k * PI) / 8), d]
  for (let i = 0; i < 16; i++) {
    for (const [radius, type, color, size] of [
      [1, 'stone', t.edge, 0.31],
      [0.85, 'metal', gilt, 0.085],
      [0.27, 'metal', gold, 0.12],
    ]) {
      f.beam(type, color, pt(i, radius, 0.29), pt(i + 1, radius, 0.29), size)
    }
    const a = pt(i, 1, 0.21),
      b = pt(i + 1, 1, 0.21),
      tip = pt(i + 0.5, 0.37, 0.21)
    f.face('glow', t.glass, [a, b, tip])
    f.face('glow', i % 2 ? 0xab2648 : 0xfcb351, [[0, y, 0.21], tip, b])
    f.face('glow', i % 2 ? 0xab2648 : 0xfcb351, [[0, y, 0.21], a, tip])
    f.beam('metal', iron, pt(i, 1, 0.24), pt(i + 0.5, 0.37, 0.24), 0.11)
    f.beam('metal', iron, pt(i + 1, 1, 0.24), pt(i + 0.5, 0.37, 0.24), 0.11)
  }
}

function medallion(b, x, y, z, r, color) {
  for (let j = 0; j < 32; ++j) {
    const a = (j * PI) / 16
    for (const d of [r, r - 0.57])
      b.box('metal', gilt, x + d * sin(a), y + 0.03, z + d * cos(a), d * 0.2, 0.038, 0.095, a)
    b.box(
      j % 4 ? 'tile' : 'glow',
      j % 4 ? slate : color,
      x + (r - 0.28) * sin(a),
      y + 0.03,
      z + (r - 0.28) * cos(a),
      0.24,
      0.031,
      0.24,
      a + PI / 4,
    )
    if (j % 4) continue
    for (const s of sides)
      b.beam(
        'metal',
        gilt,
        x + (r - 0.58) * sin(a),
        y + 0.046,
        z + (r - 0.58) * cos(a),
        x + 1.44 * sin(a + (s * PI) / 8),
        y + 0.046,
        z + 1.44 * cos(a + (s * PI) / 8),
        0.054,
      )
  }
}

function* boundaries(b, t, cathedral) {
  const floors = cathedral ? cathedralFloors : palaceFloors
  for (const [x, z, w, d] of floors.slice(cathedral ? 2 : 1)) {
    if (z === -48) continue
    yield
    const down = z < -40,
      y = palaceHeight(z)
    b.box(down ? 'cobble' : 'tile', down ? ash : 0xc6bebb, x, y - 0.33, z, w, 0.66, d)
    if (Math.min(w, d) < 10) continue
    for (const s of sides) {
      b.box('metal', down ? iron : gilt, x + s * (w / 2 - 0.87), y + 0.021, z, 0.146, 0.036, d - 1.58)
      b.box('metal', down ? iron : gilt, x, y + 0.021, z + s * (d / 2 - 0.87), w - 1.58, 0.036, 0.146)
    }
    medallion(b, x, y, z, x === 0 ? 6.21 : 3.64, down ? t.vault : t.glass)
  }
  for (const [x, z, X, Z, nx, nz] of cathedral ? cathedralEdges : palaceEdges) {
    yield
    // The existing nave already has a detailed enclosure and front door.
    if (cathedral && Math.max(Math.abs(x), Math.abs(X)) <= 19 && z >= -19) continue
    if (z === -56 && Z === -40) continue
    const cx = (x + X) / 2,
      cz = (z + Z) / 2
    const down = cz <= -56
    const y = palaceHeight(cz),
      wall = down ? slate : t.wall,
      edge = down ? ash : t.edge
    const h = down ? 11 : 15.9
    const w = X - x + Z - z
    const f = frontage(b, cx + nx * 0.03, cz + nz * 0.03, Math.atan2(-nx, -nz))
    f.box('stone', wall, 0, y + h / 2 - 0.12, -0.46, w + 0.88, h + 0.33, 0.92)
    for (const [dy, size] of [
      [0.38, 0.68],
      [h * 0.52, 0.31],
      [h - 0.38, 0.67],
    ])
      f.box('stone', edge, 0, y + dy, -0.14, w, size, 0.61)
    if (w < 4.1) continue
    const count = Math.ceil(w / 6)
    for (let j = 0; j < count; j++) {
      const u = ((j - count / 2 + 0.5) * w) / count
      if (j > 0) {
        f.box('stone', edge, u - w / count / 2, y + h / 2, 0.03, 0.38, h, 0.46)
        f.box('metal', gilt, u - w / count / 2, y + h * 0.49, 0.024, 0.59, 0.12, 0.67)
      }
      if (down) {
        // Recesses with rusting bars and tiny votive lights in the cells.
        f.box('dark', 0x181724, u, y + 2.92, 0.031, 2.23, 4.43, 0.076)
        for (let k = -2; k <= 2; k++) f.box('metal', iron, u + k * 0.46, y + 2.94, 0.15, 0.11, 4.57, 0.11)
        f.box('metal', gilt, u, y + 2.56, 0.15, 2.29, 0.162, 0.12)
        f.box('glow', t.vault, u + 0.23, y + 1.29, 0.1, 0.21, 0.84, 0.04)
      } else if (z !== -12 && z !== -40) {
        for (const sign of sides)
          lancet(f, u + sign * 0.71, y + 8.53, 0.07, 1.2, 5.37, sign === 1 ? t.glass : 0xb24545)
      }
    }
  }
}

function* gallery(b, t, cathedral) {
  const { box, drum, beam } = b
  const sideZ = cathedral ? -4 : 0
  if (!cathedral) {
    box('stone', slate, 0, 16, 0, 22.8, 0.45, 24.7)
    const gate = frontage(b, 0, 11.84, PI)
    vault(gate, t, 0.1, 2.5, 3.4, 2.5, 7.1)
    for (let k = -9; k <= 9; k++) {
      const h = 3.4 + 2.5 * (1 - (Math.abs(k) / 10) ** 2)
      gate.box('wood', oak, 0.25 * k, h / 2 + 0.1, 0.12, 0.24, h, 0.14)
    }
    for (const s of sides) {
      for (const y of [0.46, 1.97, 3.39]) gate.box('metal', gilt, 1.2 * s, y, 0.21, 2.33, 0.13, 0.082)
      gate.box('metal', gilt, 0.32 * s, 1.73, 0.3, 0.28, 0.28, 0.18, PI / 4)
    }
  }
  for (const s of sides) {
    // Ribs, mullions and twin processional aisles behind the old throne.
    yield
    if (!cathedral) {
      vault(frontage(b, 7 * s, -12, 0), t, 0.1, 2.5, 3.4, 2.5, 15.9)
      vault(frontage(b, 11 * s, 0, (-s * PI) / 2), t, 0.1, 3.5, 3.5, 3.6, 15.9)
      for (const z of [-8.7, -2.2, 4.4, 10.6]) {
        if (s > 0) vault(frontage(b, 0, z, 0), t, 0, 7.2, 8.17, 7.28)
        box('stone', t.edge, s * 9.16, 8, z, 4.13, 0.5, 0.66)
      }
      for (const z of [-7.8, 7.8]) {
        const f = frontage(b, s * 10.91, z, (-s * PI) / 2)
        for (const k of sides) lancet(f, k * 0.89, 1.74, 0.05, 1.41, 5.68, k === s ? t.glass : 0xd98446)
      }
      for (const u of sides) box('stone', ash, s * 7 + u * 2.53, 6.8, -16, 0.43, 13.41, 8)
    } else {
      vault(frontage(b, 7 * s, -19.41, 0), t, 0.1, 2.5, 3.35, 2.13, 15.9)
      vault(frontage(b, 19.2 * s, -4, (-s * PI) / 2), t, 0.1, 4.97, 3.13, 4.38, 12.02)
    }
    yield
    vault(frontage(b, 26 * s, -20.0, 0), t, 0.1, 3.5, 3.3, 3.02, 15.9)
    vault(frontage(b, 14 * s, -30, (-s * PI) / 2), t, 0.1, 3.5, 3.6, 3.51, 15.9)
    vault(frontage(b, 16 * s, -70, (-s * PI) / 2), { ...t, glass: t.vault }, -7.9, 3.5, 3.01, 2.81, 11)
    box('cloth', t.cloth, s * 7, 0.123, -19.4, 2.16, 0.027, 9.22)
    for (const k of sides) box('metal', gilt, s * 7 + k, 0.143, -19.4, 0.055, 0.022, 9.22)
    for (const k of sides) {
      const u = s * 26 + k * 3.03
      box('metal', gilt, u, 0.132, -15, 0.135, 0.031, 10)
      box('stone', slate, s * 26, 15.98, k > 0 ? -30 : sideZ, 18.5, 0.36, 20.48)
    }
    box('stone', slate, s * 26, 15.98, -15.1, 7.54, 0.36, 10.2)
    box('stone', slate, s * 27, 3.12, -70, 16.3, 0.46, 18.1)
    // Suspended chains hold lamps above the wing medallions.
    for (const z of [sideZ, -30]) {
      const x = s * (z === sideZ ? (cathedral ? 27 : 25) : 26)
      for (const k of sides) {
        const u = x + 5.63 * k
        beam('metal', iron, u, 7.2, z, u, 15.9, z, 0.08)
        drum('metal', gilt, u, 7.2, z, 0.89, 0.27, 0.48)
        drum('glow', 0xff9140, u, 6.39, z, 0.43, 0.11, 1.17, 8)
        b.light(u, 5.95, z, 0xffad5c, 48, 3.7)
      }
    }
    for (const z of [-29.84, -30.16]) {
      box('metal', gold, s * 12.92, 0.137, z, 13.5, 0.028, 0.068)
    }
    // A ribbed cross vault, with an open central aisle for combat.
    for (const z of [-23.5, -36.5]) beam('stone', t.edge, s * 10, 9.3, z, 0, 15.72, -30, 0.47)
    for (const z of [-60, -80]) {
      beam('stone', ash, s * 12, -1.68, z, 0, 2.85, -70, 0.58)
      b.light(s * 10.8, -5.3, z, t.vault, 57, 4.39)
    }
  }
  yield
  for (const [x, z, r] of palacePillars) {
    const down = z < -50
    const y = palaceHeight(z)
    const h = down ? 6.41 : 9.4
    drum('stone', down ? ash : t.wall, x, y + h * 0.5, z, 0.66 * r, 0.87 * r, h, 10)
    for (const k of [0.28, 0.65, h - 0.91, h - 0.27]) {
      const cap = k === 0.28 || k === h - 0.27
      drum(
        cap ? 'stone' : 'metal',
        cap ? (down ? ash : t.edge) : gilt,
        x,
        y + k,
        z,
        r,
        r,
        cap ? 0.49 : 0.15,
        10,
      )
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      box(
        'stone',
        down ? slate : t.edge,
        x + r * 0.72 * sin(a),
        y + h / 2,
        z + r * 0.72 * cos(a),
        0.15,
        h - 1.18,
        0.19,
        a,
      )
    }
  }
  for (const z of [-23.5, -36.5]) vault(frontage(b, 0, z, 0), t, 0.1, 10, 9.31, 6.44)
  box('stone', slate, 0, 16, -30, 28.36, 0.45, 20.46)
  for (const z of [-60, -80]) vault(frontage(b, 0, z, 0), t, -7.9, 12, 6.39, 4.1)
  box('stone', iron, 0, 3.12, -70, 32.23, 0.45, 28.23)
  // High glass catches torchlight over the central stair.
  yield
  vault(frontage(b, 0, -40, 0), t, 0.1, 5, 3.8, 3.78, 15.9)
  rose(frontage(b, 0, -39.55, 0), t, 11.6, 3.53)
  for (const sign of sides) {
    for (const k of [-1, 0, 1])
      lancet(
        frontage(b, 0, -39.84, 0),
        sign * (9.5 + k * 2.03),
        2.16,
        0.1,
        1.45,
        10.83 - Math.abs(k) * 1.2,
        k ? t.glass : 0xc84245,
      )
    b.light(7 * sign, 3.25, -39.2, t.glass, 33, 4.5)
  }
}

// Wall furniture stays at the edge so the central quest and combat lanes
// stay clear. The reader's gallery faces an armory or a vestment chapel.
function chambers(b, t, cathedral) {
  const z = cathedral ? -4 : 0,
    edge = cathedral ? 35 : 34
  const library = frontage(b, edge - 0.12, z, -PI / 2)
  const armory = frontage(b, -edge + 0.12, z, PI / 2)
  const colors = [0x953430, 0x186362, 0x35466b, 0x884a25, 0x927843, 0x44355a, 0x67435d]
  for (let side = -2; side <= 2; side++) {
    const u = side * 2.86
    for (const k of sides) library.box('wood', oak, u + k * 1.38, 3.56, 0.25, 0.14, 6.95, 0.58)
    for (let j = 0; j < 8; j++) {
      const y = 0.44 + j * 0.91
      library.box('wood', oak, u, y, 0.26, 2.76, 0.12, 0.62)
      if (j === 7) continue
      for (let k = -4; k <= 4; k++) {
        const h = 0.42 + 0.33 * Math.abs(sin(side * 7.4 + j * 0.61 + k * 0.8))
        library.box(
          'cloth',
          colors[(23 + j * 11 + k * 3 + side * 3) % 7],
          u + k * 0.282,
          y + 0.06 + h / 2,
          0.29,
          0.27,
          h,
          0.43,
        )
      }
      library.box('metal', gilt, u, y + 0.26, 0.526, 2.71, 0.046, 0.035)
    }
    armory.box('wood', oak, u, 3.63, 0.23, 2.61, 6.41, 0.33)
    armory.box('cloth', side % 2 ? t.cloth : slate, u, 3.99, 0.41, 2.26, 5.32, 0.08)
    for (const s of sides) {
      armory.box('metal', gilt, u + s * 1.03, 3.98, 0.48, 0.081, 5.37, 0.06)
      if (cathedral) {
        armory.box('cloth', 0xebcf93, u + 0.58 * s, 4.93, 0.54, 0.28, 1.39, 0.22, s * 0.53)
        armory.box('cloth', s > 0 ? 0xf4ddae : 0xc93b63, u + s * 0.29, 3.75, 0.51, 0.58, 2.96, 0.19)
      } else {
        const point = (q) => [u + q * s * 0.83, 3.65 + q * 1.97, 0.59]
        armory.beam('metal', 0xc7d7e3, point(-1), point(0.73), 0.14)
        armory.beam('metal', gilt, point(0.65), point(1), 0.21)
        armory.box('metal', gilt, u + s * 0.57, 4.97, 0.59, 0.93, 0.16, 0.15, 0.34 * s)
      }
    }
    armory.box('metal', gilt, u, 3.61, 0.73, 1.03, 1.03, 0.23, PI / 4)
    armory.box('glow', t.glass, u, 3.61, 0.87, 0.27, 0.27, 0.064, PI / 4)
  }
  // Strongroom bars and gilded coffer stacks opposite a row of reliquaries.
  for (let k = -3; k <= 3; k++) {
    const u = 26 + k * 2.18
    for (let j = 0; j < 3; j++) {
      const y = 1.46 + j * 1.71
      b.box('wood', oak, -u, y, -39.53, 1.79, 1.13, 0.78)
      for (const s of sides) b.box('metal', gilt, -u + s * 0.55, y, -39.13, 0.11, 1.15, 0.1)
      b.box('metal', gold, -u, y + 0.27, -39.08, 1.78, 0.17, 0.13)
      b.box('stone', ash, -u, y - 0.69, -39.61, 2.17, 0.25, 0.95)
    }
    b.box('metal', iron, -u - 0.91, 3.65, -38.91, 0.11, 7.27, 0.12)
    const h = 6.89 - 0.72 * Math.abs(k)
    b.box('tile', t.edge, u, 1.46, -39.57, 1.66, 2.9, 0.86)
    b.box('metal', gilt, u, 2.97, -39.51, 1.77, 0.19, 1.16)
    b.sphere('glow', k % 2 ? t.glass : 0xd09642, u, 3.88, -39.49, 0.48, 0.77, 0.37)
    for (const s of sides) {
      b.box('stone', t.edge, u + s * 0.79, 3.97, -39.56, 0.17, 2.11, 0.38)
      b.beam('metal', gold, u + s * 0.79, 4.98, -39.54, u, h + 1.25, -39.54, 0.147)
    }
  }
  for (const s of sides) {
    b.light(s * (edge - 1.27), 3.64, z, 0xffb04e, 61, 3.63)
    b.light(s * 26, 3.73, -38.42, s > 0 ? t.glass : 0xffa64c, 66, 4.18)
    for (const k of [-2, 0, 2]) {
      const x = s * (26 + k * 2.15)
      lancet(frontage(b, x, -39.9, 0), 0, 8.46, 0.14, 2.32, 6.19, t.glass)
    }
  }
}

function undercroft(b, t) {
  const { box, beam, drum } = b
  const hue = t.vault
  // Stair treads sit no more than 10 cm above or below the continuous
  // walk surface. This keeps combat and camera tracking smooth on descent.
  for (let j = 0; j < 40; ++j) {
    const z = -40.2 - j * 0.4,
      y = palaceHeight(z)
    box('stone', j % 2 ? ash : slate, 0, y - 0.23, z, 10.07, 0.46, 0.41)
    box('metal', j % 5 ? iron : gilt, 0, y - 0.08, z - 0.21, 10.05, 0.056, 0.04)
  }
  for (const s of sides) {
    const x = s * 5.37
    box('stone', slate, x, 0.05, -48, 0.74, 18.11, 16.71)
    beam('stone', ash, s * 4.77, 0.58, -40, s * 4.77, -7.42, -56, 0.52)
    beam('metal', gilt, s * 4.72, 1.06, -40, s * 4.72, -6.94, -56, 0.12)
    for (let i = 0; i < 5; i++) {
      const z = -40.21 - i * 3.89,
        y = palaceHeight(z)
      box('stone', ash, s * 4.76, y + 0.72, z, 0.67, 1.48, 0.64)
      box('metal', gilt, s * 4.76, y + 1.45, z, 0.76, 0.16, 0.73)
      b.sphere('glow', hue, s * 4.76, y + 1.91, z, 0.16, 0.42, 0.16)
      b.light(s * 4.48, y + 1.9, z, hue, 22, 2.4)
    }
    for (const z of [-63, -77]) {
      const u = s * 27
      for (const k of [-1, 0, 1]) {
        const v = u + k * 4.23
        const dz = z < -70 ? -1.37 : 1.37
        box('stone', slate, v, -6.91, z + dz, 3.16, 1.96, 0.93)
        box('stone', ash, v, -5.86, z + dz, 3.46, 0.23, 1.16)
        box('metal', gilt, v, -6.9, z + dz, 0.89, 0.89, 0.99, PI / 4)
        b.sphere('glow', hue, v, -5.59, z + dz, 0.15, 0.27, 0.15)
      }
      b.light(u, -5.29, z, hue, 46, 3.73)
    }
    for (const k of [0, 1, 2]) {
      const x = s * (5.16 + 3.12 * k)
      for (let j = 0; j < 11; j++) {
        const y = 2.72 - j * 0.53
        box('metal', j % 2 ? gilt : iron, x, y, -81, j % 2 ? 0.12 : 0.31, 0.57, 0.23)
      }
      drum('metal', iron, x, -3.72, -81, 0.31, 0.87, 1.24, 8)
      drum('glow', hue, x, -4.37, -81, 0.86, 0.68, 0.18)
      b.sphere('metal', gilt, x, -4.68, -81, 0.59, 0.61, 0.59)
    }
  }
  box('stone', slate, 0, 6.51, -48, 10.12, 0.47, 18.04, 0, 0, -Math.atan(0.5))
  for (const z of [-44, -49, -55])
    vault(
      frontage(b, 0, z, 0),
      { ...t, edge: ash, wall: slate, glass: hue },
      palaceHeight(z),
      5,
      3.03,
      2.97,
      11,
    )
  const f = frontage(b, 0, -83.72, 0)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    const pt = (k, r) => [sin(k) * r, -2.41 + cos(k) * r, 0.43]
    f.beam('metal', gilt, pt(a, 4.58), pt(a + PI / 16, 4.58), 0.24)
    f.beam('glow', hue, pt(a, 4.18), pt(a + PI / 16, 4.18), 0.093)
    if (i % 4 === 0) f.beam('metal', gold, pt(a, 4.91), pt(a, 3.68), 0.17)
    if (i % 8 === 0) f.beam('metal', gilt, pt(a, 3.52), pt(a + PI, 3.52), 0.15)
  }
  b.sphere('glow', hue, 0, -2.41, -83.34, 0.83, 1.71, 0.42)
  b.light(0, -2.41, -82.31, hue, 73, 5.46)
}

export function palace(b, theme, cathedral = false) {
  return finishNow(palaceSteps(b, theme, cathedral))
}

export function* palaceSteps(b, theme, cathedral = false) {
  const t = theme.vault ? theme : { ...theme, vault: theme.glass === 0xff9f30 ? 0xfc5737 : 0x8e66ff }
  yield* boundaries(b, t, cathedral)
  yield
  yield* gallery(b, t, cathedral)
  yield
  chambers(b, t, cathedral)
  yield
  undercroft(b, t)
}
