import { BUILDINGS } from '../../world/houses.js'
import { furnishSteps } from './interiors.js'
import { VILLAGES, INTERIORS, DUNGEONS, interiorAt, bossPoint, wingPoint } from '../../world/places.js'
import { floors, abyssHeight } from '../../expeditions/abyss/abyss-plan.js'
import { buildAbyssSteps } from '../../expeditions/abyss/abyss-art.js'
import { courtStandards, gatePiers, gateFires, blueprint, depthFloors, depthEdges } from '../../world/plan.js'
import { masonryKit, stageMasonry } from './masonry.js'
import { buildingFrustum, lightScenery, sceneryFrustum, stageVisibility } from './visibility.js'
import { finishNow } from '../slices.js'
import { buildVillage, barrel } from './village.js'
import { cityZones, streetLife } from './city.js'
import { stream } from '../../world/grove.js'
import { height } from '../../world/land.js'
import { upperKeep } from './skyline.js'
import { palaceHeight } from '../../world/palace-plan.js'
import { palaceSteps } from './palace.js'

const { PI, sin, cos } = Math,
  TAU = 2 * PI
const gold = 0xffc267,
  gilt = 0xc58b42,
  bronze = 0x9e7447,
  iron = 0x463b3b,
  dark = 0x181a20
const themes = [
  {
    wall: 0x888692,
    edge: 0xbdb6b2,
    roof: 0x605472,
    color: 0x7940aa,
    glass: 0xac6fff,
    cloth: 0x741d39,
  },
  {
    wall: 0xd9c8a9,
    edge: 0xf3d9ac,
    roof: 0x608498,
    color: 0x326b96,
    glass: 0xff9f30,
    cloth: 0x15465a,
  },
  {
    wall: 0x6d837e,
    edge: 0x9ea195,
    roof: 0x395b61,
    color: 0x235c60,
    glass: 0x36f5ca,
    cloth: 0x264f4a,
  },
  {
    wall: 0x76504d,
    edge: 0xa87858,
    roof: 0x652821,
    color: 0x9e281d,
    glass: 0xff4b0d,
    cloth: 0x751727,
  },
]
const signs = [-1, 1]

function brazier(b, x, z, base = 0.1, h = 1.3, hot = 0xff7c29) {
  const { drum, light } = b
  drum('stone', 0xb7a591, x, base + 0.14, z, 0.412, 0.58, 0.35, 8)
  drum('metal', iron, x, base + h * 0.52, z, 0.23, 0.33, h * 0.93, 8)
  const y = base + h
  drum('metal', gilt, x, y - 0.26, z, 0.47, 0.19, 0.28)
  drum('metal', iron, x, y - 0.06, z, 0.57, 0.45, 0.21)
  drum('metal', gold, x, y + 0.04, z, 0.6, 0.6, 0.07)
  drum('glow', hot, x, y + 0.09, z, 0.5, 0.5, 0.06)
  for (let i = 0; i < 8; i++)
    drum(
      'metal',
      bronze,
      x + 0.53 * cos((i * PI) / 4),
      y + 0.2,
      z + 0.53 * sin((i * PI) / 4),
      0.01,
      0.07,
      0.45,
      6,
    )
  light(x, y + 0.37, z, hot, 35, 3.8, true)
}

function column(b, t, x, z, r, h, y = 0) {
  const { box, drum } = b
  box('stone', t.edge, x, y + 0.239, z, r * 1.87, 0.52, r * 1.87)
  drum('stone', t.wall, x, y + h * 0.51, z, r * 0.55, r * 0.69, h - 0.48, 12)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    drum(
      'stone',
      t.edge,
      x + cos(a) * r * 0.58,
      y + h * 0.5,
      z + sin(a) * r * 0.58,
      r * 0.09,
      r * 0.12,
      h - 1.11,
      7,
    )
  }
  for (const [alt, top, bot, ht, c] of [
    [0.58, 0.78, 0.94, 0.24, t.edge],
    [0.77, 0.76, 0.76, 0.13, gilt],
    [h - 0.66, 0.71, 0.71, 0.13, gilt],
    [h - 0.46, 0.91, 0.72, 0.26, t.edge],
    [h - 0.22, 1.05, 0.93, 0.25, t.edge],
  ]) {
    drum(c === gilt ? 'metal' : 'stone', c, x, y + alt, z, top * r, bot * r, ht)
  }
  box('stone', t.edge, x, y + h - 0.04, z, 2 * r, 0.19, 2 * r)
}

// Two rings of radial voussoirs around each gate or window.
function arch(b, t, x, y, z, r, depth = 0.68, frame = 0.32) {
  const n = 18,
    step = PI / n
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) * step
    for (const j of [0, 1]) {
      const w = j ? frame * 0.31 : frame,
        d = r + (j ? frame + 0.15 * frame : frame * 0.5)
      b.box(
        'stone',
        j ? t.edge : k % 2 ? t.wall : t.edge,
        x + cos(a) * d,
        y + sin(a) * d,
        z,
        d * step + 0.021,
        w,
        depth + j * 0.09,
        0,
        a - PI * 0.5,
      )
    }
  }
  b.box('stone', t.edge, x, y + r + frame * 0.44, z, frame * 1.29, frame * 2.08, depth + 0.19)
}

function banner(b, x, top, z, w, h, royal = true, color = 0x832738) {
  const { box, face, beam, sphere } = b,
    cloth = royal ? 'banner' : 'cloth',
    dye = royal ? 0xffffff : color
  const bottom = top - h,
    mid = top - h * 0.435
  box('metal', gilt, x, top + 0.07, z, w + 0.61, 0.084, 0.085)
  box(cloth, dye, x, top - h * 0.42, z, w, h * 0.84, 0.054)
  face(cloth, dye, [
    [x - w / 2, bottom + h * 0.18, z],
    [x, bottom, z],
    [x + w / 2, bottom + h * 0.18, z],
  ])
  for (const side of signs) {
    sphere('metal', gold, x + side * (w * 0.5 + 0.29), top + 0.07, z, 0.087)
    box('metal', gilt, x + side * w * 0.44, top - h * 0.42, z + 0.039, 0.045, h * 0.824, 0.037)
    beam('metal', gold, x, mid - w * 0.52, z + 0.07, x + w * 0.29 * side, mid, z + 0.07, 0.068)
    beam('metal', gold, x, mid + w * 0.52, z + 0.07, x + w * 0.29 * side, mid, z + 0.07, 0.068)
    beam(
      'metal',
      gilt,
      x + side * w * 0.44,
      bottom + h * 0.17,
      z + 0.035,
      x,
      bottom + 0.088,
      z + 0.035,
      0.043,
    )
  }
  for (let i = 0; i < 4; i++) box('metal', gold, x, mid, z + 0.087, 0.065, w * 0.495, 0.041, 0, (i * PI) / 4)
  sphere('metal', gold, x, mid, z + 0.117, 0.11)
}

function lancet(b, t, x, y, z, r, h) {
  const { box, face, beam } = b
  const base = y - h / 2,
    cap = y + h / 2
  box('dark', dark, x, y, z, r * 2.25, h + 0.11, 0.15)
  box('glow', t.glass, x, y, z + 0.082, r * 2, h, 0.054)
  face('glow', t.glass, [
    [x - r, cap, z + 0.08],
    [x, cap + 1.6 * r, z + 0.08],
    [x + r, cap, z + 0.08],
  ])
  for (const s of signs) {
    box('stone', t.edge, x + s * r * 1.14, y, z + 0.085, 0.21, h + 0.03, 0.28)
    beam('stone', t.edge, x + s * r * 1.14, cap, z + 0.09, x, cap + r * 1.7, z + 0.09, 0.21, 0.286)
    for (const u of [-0.47, 0.24])
      beam('metal', iron, x + s * r, y + u * h, z + 0.144, x, y + u * h + 0.61 * r, z + 0.144, 0.066)
  }
  box('metal', iron, x, y + r * 0.67, z + 0.123, 0.08, h + r * 1.47, 0.09)
  for (let j = 0; j < 3; j++) box('metal', iron, x, base + (h * (j + 1)) / 4, z + 0.14, 2 * r, 0.055, 0.092)
  box('stone', t.edge, x, base - 0.12, z, r * 2.72, 0.24, 0.54)
}

function tower(b, t, x, z, r, h, i) {
  const { box, drum, sphere } = b
  drum('stone', t.wall, x, h / 2 - 0.28, z, r * 0.95, r, h + 0.54, 16)
  for (const [y, a, d, k] of [
    [0.39, 1.08, 1.11, 0.94],
    [1.04, 1, 1.09, 0.38],
    [3.3, 1, 1, 0.25],
    [h - 1.21, 0.99, 1, 0.31],
    [h - 0.68, 1.13, 0.97, 0.72],
    [h - 0.15, 1.14, 1.14, 0.36],
  ]) {
    drum('stone', t.edge, x, y, z, a * r, d * r, k, 16)
  }
  for (let j = 0; j < 16; j++) {
    const a = (TAU * j) / 16
    box('stone', t.edge, x + sin(a) * r, h - 1.09, z + cos(a) * r, 0.39, 0.87, 0.4, a)
    box('stone', t.wall, x + sin(a) * r * 1.028, h + 0.43, z + cos(a) * r * 1.028, 0.612, 0.9, 0.51, a)
    box('stone', t.edge, x + sin(a) * r * 1.028, h + 0.91, z + cos(a) * r * 1.028, 0.67, 0.096, 0.57, a)
    if (j % 2 === 0) {
      box('dark', dark, x + sin(a) * r * 0.98, h * 0.63, z + cos(a) * r * 0.98, 0.44, 1.98, 0.14, a)
      box('glow', t.glass, x + sin(a) * r * 1.003, h * 0.63, z + cos(a) * r * 1.003, 0.24, 1.59, 0.131, a)
    }
  }
  if (i === 1 || z < -7) {
    const roofH = i ? 6.2 : 8.1
    drum('roof', t.roof, x, h + roofH / 2, z, 0.05, r * 1.22, roofH, 12)
    drum('metal', gilt, x, h + 0.19, z, r * 1.21, r * 1.21, 0.117, 12)
    drum('metal', gold, x, h + roofH + 0.4, z, 0.03, 0.19, 1.35, 8)
    sphere('metal', gold, x, h + roofH + 0.2, z, 0.24)
  } else {
    drum('wood', 0x60442e, x, h + 2.25, z, 0.07, 0.112, 4.72)
    banner(b, x, h + 4.48, z + 0.116, 1.75, 2.77)
  }
}

function door(b, t, i) {
  const crypt = i >= 2
  const { box, beam, drum, sphere, light, face } = b,
    r = 2.45
  const h = 3.67,
    z = -1.38
  box('dark', 0x09090d, 0, h * 0.5, z, r * 2, h, 0.18)
  for (let k = -11; k <= 11; k++) {
    const x = k * 0.211
    const cap = h + Math.sqrt(r * r - x * x)
    box(crypt ? 'dark' : 'wood', crypt ? 0x080a0b : 0x372128, x, cap * 0.5, z + 0.105, 0.202, cap, 0.139)
    if (!crypt) {
      if (k % 2 === 0) box('metal', iron, x, cap - 0.81, z + 0.195, 0.07, 1.63, 0.081)
      for (const y of [0.5, 2.6]) sphere('metal', gilt, x, y, z + 0.198, 0.045)
    }
  }
  if (crypt) {
    for (let k = -5; k <= 5; k++) {
      const x = k * 0.413
      const top = h + Math.sqrt(r * r - x * x)
      drum('metal', bronze, x, top - 0.69, z + 0.235, 0.088, 0.085, 1.36, 8)
      drum('metal', gilt, x, top - 1.46, z + 0.235, 0.119, 0.008, 0.337, 6)
    }
    for (let j = 0; j < 24; j++) {
      const a = (TAU * j) / 24
      box('glow', t.glass, cos(a) * 1.44, 2.47 + sin(a) * 1.44, z + 0.242, 0.304, 0.047, 0.061, 0, a + PI / 2)
    }
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6
      beam(
        'glow',
        t.glass,
        1.06 * cos(a),
        2.47 + 1.06 * sin(a),
        z + 0.235,
        1.06 * cos(a + 2.094),
        2.47 + 1.06 * sin(a + 2.094),
        z + 0.235,
        0.052,
      )
    }
    light(0, 2.49, -0.7, t.glass, 22, 4)
  } else {
    for (const y of [0.49, 2.63, 3.84]) box('metal', bronze, 0, y, z + 0.186, 4.78, 0.139, 0.111)
    for (const s of signs) {
      box('metal', gilt, s * 0.082, 2.91, z + 0.196, 0.095, 5.92, 0.1)
      sphere('metal', gold, s * 0.53, 1.76, z + 0.39, 0.18)
      for (const dir of signs)
        beam('metal', gilt, s * 2.17, 2.62, z + 0.194, s * 0.48, 2.63 + dir * 1.12, z + 0.194, 0.126, 0.086)
    }
    // Veyr has an iron grille and an amethyst reliquary. Sunspire carries
    // an openwork sun and pale faceted marble around the gate.
    if (i === 0) {
      for (let j = -5; j <= 5; j++) {
        const X = j * 0.407,
          H = h + Math.sqrt(r * r - X * X)
        box('metal', iron, X, H / 2, z + 0.246, 0.071, H, 0.104)
        for (const y of [0.5, 2.62, 3.82]) sphere('metal', bronze, X, y, z + 0.322, 0.079)
      }
      for (const s of signs)
        for (const dy of signs)
          beam('metal', gold, s * 0.81, 3.73, z + 0.399, 0, 3.73 + dy * 1.22, z + 0.399, 0.092)
      sphere('glow', t.glass, 0, 3.73, z + 0.421, 0.389, 0.775, 0.222)
      light(0, 3.7, -0.571, 0x9649ff, 27, 3.64)
    } else {
      for (let j = 0; j < 20; j++) {
        const a = (TAU * j) / 20
        const r = j % 2 === 0 ? 1.28 : 0.95
        beam('metal', gold, 0, 3.38, z + 0.35, r * cos(a), 3.38 + r * sin(a), z + 0.35, 0.106)
      }
      sphere('metal', gilt, 0, 3.38, z + 0.364, 0.68, 0.68, 0.215, true)
      sphere('glow', t.glass, 0, 3.38, z + 0.521, 0.454, 0.454, 0.15, true)
      light(0, 3.25, -0.53, 0xffb335, 27, 3.54)
    }
  }
  arch(b, t, 0, h, z + 0.19, r, 0.78, 0.55)
  for (const s of signs) {
    box('stone', t.edge, (r + 0.27) * s, h * 0.5, z + 0.21, 0.58, h, 0.89)
    for (let j = 0; j < 7; j++)
      box('stone', j % 2 ? t.wall : t.edge, (r + 0.29) * s, j * 0.522 + 0.31, z + 0.353, 0.68, 0.481, 0.74)
  }
  box('stone', t.edge, 0, 0.135, -0.73, r * 2, 0.141, 1.25)
}

function* buildGate(b, i) {
  const t = themes[i],
    castle = i < 2
  const { box, drum, sphere, beam } = b
  if (castle) {
    upperKeep(b, t, i)
    yield
    for (const [x, z] of courtStandards) {
      b.footprint(x, z, 1.26, 1.26)
      if (z === 20) {
        brazier(b, x, z, 0.1, 1.92)
        continue
      }
      const top = z === 6 ? 7.3 : 5.2
      box('stone', t.wall, x, 0.41, z, 1.31, 0.91, 1.31)
      box('stone', t.edge, x, 0.914, z, 1.52, 0.19, 1.52)
      drum('metal', bronze, x, top * 0.54, z, 0.089, 0.148, top, 9)
      drum('metal', gold, x, top + 0.53, z, 0.01, 0.15, 0.69, 6)
      banner(b, x, top, z + 0.13, 1.46, top * 0.58)
      for (const h of [1.12, 1.96, top - 0.46]) drum('metal', gilt, x, h, z, 0.19, 0.19, 0.128, 9)
    }
    b.footprint(0, -8.52, 25, 14)
    box('stone', t.wall, 0, 3.79, -8.54, 25, 8.48, 14)
    box('stone', t.wall, 0, 6.27, -10.11, 13.61, 12.76, 8.44)
    for (const h of [1.35, 7.53, 7.99]) box('stone', t.edge, 0, h, -8.54, 25.79, 0.32, 14.4)
    for (let k = -11; k <= 11; k++) {
      box('stone', t.edge, k * 1.1, 8.59, -1.99, 0.64, 0.98, 0.91)
      box('stone', t.wall, k * 1.1, 7.45, -1.17, 0.54, 1.2, 0.7)
    }
    for (const s of signs) {
      yield
      tower(b, t, 8 * s, -3.24, 2.82, 13.82, i)
      tower(b, t, 12.3 * s, -12.8, 2.98, 17.76, i)
      banner(b, 8 * s, 8.62, -0.23, 1.99, 4.88)
      banner(b, 4.56 * s, 7.37, -1.04, 1.5, 3.48)
      for (const n of [1, 2]) lancet(b, t, n * s * 2.12, 10.36, -5.84, 0.53, 2.49)
    }
    lancet(b, t, 0, 10.36, -5.84, 0.69, 2.49)
    for (let j = -5; j <= 5; j++) box('stone', t.edge, 1.16 * j, 13.18, -6.18, 0.79, 1.07, 0.75)
    if (i) drum('roof', t.roof, 0, 14.33, -10.04, 0.71, 6.86, 5.16, 8)
    else {
      for (const s of signs) {
        box('roof', t.roof, s * 3.37, 15.37, -10.11, 9.16, 0.35, 9.41, 0, -s * 0.72)
        beam('metal', bronze, s * 6.85, 12.37, -5.38, 0, 18.42, -5.38, 0.17)
      }
      b.face('stone', t.wall, [
        [-6.82, 12.52, -5.64],
        [0, 18.33, -5.64],
        [6.82, 12.52, -5.64],
      ])
      roseWindow(b, t, 0, 14.96, -5.52, 1.64)
    }
  } else {
    const rand = stream(i === 2 ? 1672 : 9119)
    box('stone', t.wall, 0, 2.77, -5, 9.82, 6.65, 7)
    for (let k = 0; k < 34; k++) {
      const side = k % 2 ? -1 : 1
      const r = 1.39 + rand() * 2.1
      sphere(
        'stone',
        rand() > 0.5 ? t.edge : t.wall,
        side * (3.25 + rand() * 2),
        rand() * 4,
        -5.38 - rand() * 3.2,
        r,
        r * 1.37,
        r * 1.37,
      )
    }
    box('stone', t.edge, 0, 6.51, -4.61, 10.23, 0.57, 6.51)
    for (let k = -5; k <= 5; k++)
      drum('metal', bronze, k * 0.885, 7.26, -1.83, 0.022, 0.24, k % 2 ? 1.39 : 2.26, 6)
    for (const s of signs) {
      banner(b, s * 3.91, 5.82, -0.968, 1.18, 2.81, false, t.cloth)
      drum('stone', t.edge, s * 3.66, 7.46, -3.47, 0.077, 0.79, 3.43, 6)
    }
  }
  yield
  door(b, t, i)
  for (const [x, z, r] of gatePiers) column(b, t, x, z, r, castle ? 8.51 : 6.58)
  b.footprint()
  if (castle) {
    const road = i === 1 ? 0xcaa964 : 0x564f6b
    box('tile', road, 0, 0.082, 3.16, 4.76, 0.115, 7.12)
    for (const s of signs) {
      box('metal', gilt, 2.23 * s, 0.152, 3.16, 0.104, 0.026, 7)
      for (let j = 0; j < 7; j++) box('metal', gold, s * 2.01, 0.167, 0.16 + j, 0.134, 0.027, 0.134, PI / 4)
      if (i === 1) {
        box('tile', 0xdac6a6, s * 5.12, 2.23, -1.02, 1.85, 4.46, 0.799)
        for (const m of [1.01, 2.86, 4.36]) box('metal', gilt, s * 5.12, m, -0.56, 1.88, 0.117, 0.138)
      }
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12
      box('metal', gilt, 1.39 * sin(a), 0.173, 3.82 + 1.39 * cos(a), 0.755, 0.036, 0.068, a)
      beam(
        'metal',
        gold,
        0,
        0.172,
        3.82,
        1.14 * sin(a),
        0.172,
        3.82 + 1.14 * cos(a),
        j % 3 === 0 ? 0.114 : 0.036,
      )
    }
  }
  for (const [x, z] of gateFires)
    brazier(b, x, z, 0.1, 1.41, i === 0 ? 0xc585ff : castle ? 0xffad48 : t.glass)
  return b.finish()
}

function roseWindow(b, t, x, y, z, r) {
  const { face, beam, sphere } = b
  const p = (a, d, D = 0) => [x + r * d * cos(a), y + r * d * sin(a), z + D]
  for (let k = 0; k < 24; k++) {
    const a = (TAU * k) / 24,
      d = a + TAU / 24,
      m = (a + d) * 0.5
    face('glow', k % 2 ? t.glass : t.color, [[x, y, z], p(a, 0.98), p(d, 0.98)])
    for (const rad of [0.28, 0.78, 1])
      beam(
        'metal',
        rad === 1 ? gold : bronze,
        ...p(a, rad, 0.07),
        ...p(d, rad, 0.07),
        rad === 1 ? 0.168 : 0.064,
      )
    beam('metal', iron, ...p(a, 0.23, 0.06), ...p(a, 0.98, 0.06), 0.068)
    face('glow', k % 3 ? 0xffbe55 : 0x50c0fa, [
      p(m, 0.31, 0.02),
      p(a, 0.62, 0.02),
      p(m, 0.81, 0.02),
      p(d, 0.62, 0.02),
    ])
  }
  sphere('metal', gold, x, y, z + 0.08, r * 0.187, r * 0.187, 0.148, true)
  sphere('glow', t.glass, x, y, z + 0.16, r * 0.109, r * 0.109, 0.127)
}

function throne(b, t, i) {
  const { box, beam, drum, sphere } = b
  // Stair and rug heights match the five risers in land.height().
  box('tile', t.edge, 0, 0.52, -9.41, 10, 1.06, 6.03)
  for (let k = 0; k < 5; k++) {
    const h = 0.29 + k * 0.19,
      z = -4.24 - 0.48 * k
    box('tile', t.edge, 0, h / 2, z, 10, h, 0.486)
    box('metal', gilt, 0, h - 0.021, z + 0.245, 10, 0.041, 0.039)
    box('cloth', t.cloth, 0, h + 0.006, z, 3.54, 0.038, 0.49)
    box('cloth', t.cloth, 0, h - 0.08, z + 0.26, 3.54, 0.19, 0.026)
    for (const s of signs) box('metal', gold, s * 1.63, h + 0.027, z, 0.052, 0.026, 0.495)
  }
  for (const [z, d, y] of [
    [4, 16, 0.129],
    [-9.15, 5.51, 1.073],
  ]) {
    box('cloth', t.cloth, 0, y, z, 3.53, 0.036, d)
    for (const side of signs)
      for (const offset of [1.49, 1.65]) {
        box('metal', gold, side * offset, y + 0.018, z, 0.047, 0.021, d)
      }
    for (let k = 0; k < d - 0.35; k++) {
      const Z = z - d * 0.5 + k + 0.37
      for (const s of signs) box('metal', gilt, 1.287 * s, y + 0.025, Z, 0.18, 0.018, 0.18, PI / 4)
    }
  }
  const seatZ = -9.29
  box('metal', gilt, 0, 1.43, seatZ, 2.77, 0.68, 2.12)
  box('metal', iron, 0, 1.86, seatZ, 2.57, 0.47, 1.96)
  box('cloth', t.cloth, 0, 2.14, seatZ + 0.1, 2.17, 0.239, 1.47)
  box('metal', gilt, 0, 3.35, seatZ - 0.77, 2.7, 3.82, 0.33)
  box('cloth', t.cloth, 0, 3.51, seatZ - 0.56, 2.01, 3.05, 0.26)
  for (let j = -4; j <= 4; j++) {
    const X = j * 0.343,
      H = 6.01 - Math.abs(j) * 0.34
    drum('metal', j % 2 ? gilt : gold, X, 2.19 + H * 0.5 - 0.71, seatZ - 0.96, 0.07, 0.155, H - 2.45, 7)
    drum('metal', gold, X, H + 0.45, seatZ - 0.96, 0.007, 0.172, 0.71, 5)
  }
  for (const sign of signs) {
    const x = sign * 1.21
    box('metal', gilt, x, 2.29, seatZ, 0.32, 0.56, 1.94)
    drum('metal', gold, x, 2.37, seatZ + 0.89, 0.22, 0.29, 0.88, 8)
    sphere('metal', gold, x, 2.87, seatZ + 0.89, 0.298)
    sphere('glow', t.glass, x, 2.9, seatZ + 1.12, 0.111)
    for (const k of [-1, 1])
      beam('metal', gold, 0, 3.78 + k * 0.765, seatZ - 0.389, 0.57 * sign, 3.78, seatZ - 0.389, 0.093)
    const X = sign * 3.93
    drum('metal', gilt, X, 1.34, -8.51, 0.59, 0.79, 0.53, 8)
    drum('metal', bronze, X, 2.29, -8.51, 0.14, 0.278, 1.51, 8)
    for (let j = -2; j <= 2; j++) {
      const a = X + j * 0.31,
        h = 3.09 + Math.abs(j) * 0.25
      beam('metal', gold, X, 2.65, -8.51, a, h, -8.51, 0.062)
      drum('dark', 0xf3d79a, a, h + 0.26, -8.51, 0.083, 0.086, 0.51, 7)
      sphere('glow', 0xffac37, a, h + 0.61, -8.51, 0.075, 0.16, 0.075)
    }
    b.light(X, 3.63, -8.51, 0xff963a, 32, 2.39)
  }
  sphere('glow', t.glass, 0, 3.78, seatZ - 0.298, 0.29, 0.33, 0.15)
  for (const s of signs) {
    for (let k = 0; k < 8; k++) {
      const y = 2.16 + 0.38 * k
      sphere('metal', gold, s * 1.096, y, seatZ - 0.428, 0.072)
    }
  }
  for (let j = -2; j <= 2; j++)
    box('metal', gold, 0.24 * j, 1.62, seatZ + 1.071, 0.103, 0.119, 0.047, 0, PI / 4)
  roseWindow(b, t, 0, 7.7, -12.02, 2.77)
  for (const sign of signs) {
    lancet(b, t, sign * 3.61, 5.3, -12.03, 0.56, 5.7)
    lancet(b, t, sign * 10.25, 5.12, -12.03, 0.49, 6.11)
    banner(b, sign * 7.14, 7.88, -7.75, 2.33, 4.87)
    banner(b, sign * 7.14, 6.62, -1.23, 1.78, 4.16)
    for (const z of [-7.5, 7.5]) {
      box('wood', 0x654028, sign * 9.6, 0.64, z, 1.27, 0.23, 3.9)
      box('wood', 0x604126, sign * 10.1, 1.08, z, 0.286, 0.93, 3.9)
      for (const k of signs) box('wood', 0x4e301e, sign * 9.64, 0.36, z + 1.37, 1.23, 0.77, 0.31)
    }
  }
}

function* crypt(b, t, i, plan) {
  const { box, beam, sphere, drum, light } = b
  const rand = stream(i === 2 ? 84847 : 91916)
  const ash = i === 2
  for (const [x, z, w, d] of plan.walls) {
    box('stone', t.wall, x, 1.49, z, w, 3.32, d)
    box('stone', t.edge, x, 3.22, z, w + 0.14, 0.38, d + 0.3)
    for (let j = -3; j <= 3; j++) {
      box('stone', t.edge, x + j * 0.9, 1.49, z + 0.56, 0.61, 2.57, 0.34)
      drum('metal', bronze, x + j * 0.9, 3.88, z, 0.029, 0.155, 1.13, 6)
    }
  }
  for (const [x, z, w, d] of plan.tombs) {
    box('stone', t.wall, x, 0.47, z, w, 0.83, d)
    box('stone', t.edge, x, 0.954, z, w + 0.14, 0.2, d + 0.14)
    box('stone', 0x787777, x, 1.134, z, w * 0.84, 0.23, d * 0.89)
    if (ash) {
      // A recumbent effigy with crossed arms over a brass sword.
      sphere('stone', t.edge, x, 1.42, z - 0.916, 0.28, 0.31, 0.33, true)
      sphere('stone', t.edge, x, 1.29, z - 0.198, 0.435, 0.298, 0.566, true)
      for (const s of signs) {
        box('stone', t.edge, x + s * 0.176, 1.326, z + 0.756, 0.278, 0.269, 1.016)
        beam('stone', t.edge, x + s * 0.412, 1.43, z - 0.54, x, 1.59, z - 0.15, 0.182)
      }
      box('metal', gilt, x, 1.557, z + 0.432, 0.091, 0.063, 1.53)
      box('metal', gold, x, 1.573, z - 0.09, 0.52, 0.094, 0.078)
    } else {
      for (let j = -2; j <= 2; j++) box('metal', iron, x, 1.279, z + j * 0.56, w * 0.885, 0.111, 0.169)
      box('glow', t.glass, x, 1.335, z, 0.113, 0.044, 2.72)
      for (const s of signs) box('metal', gold, x + 0.29 * s, 1.345, z, 0.14, 0.071, 0.89, (s * PI) / 4)
    }
  }
  for (const s of signs) {
    for (let j = -4; j <= 4; j++) {
      if (j % 4 === 0) yield
      const z = j * 5.49
      if (j === -3) continue
      box('stone', t.edge, 12.15 * s, 2.2, z, 0.86, 4.56, 0.68)
      if (!ash) {
        box('glow', t.glass, 11.73 * s, 2.37, z, 0.09, 3.85, 0.19)
        box('glow', 0xf43e16, 9.01 * s, 0.13, z, 0.44, 0.03, 5.48)
        for (let k = -4; k <= 4; k++) box('metal', iron, 9.01 * s, 0.17, z + 0.6 * k, 0.72, 0.066, 0.136)
      } else {
        for (let v = 0; v < 4; v++) {
          const X = 11.82 * s,
            Y = 0.62 + v * 0.78
          box('stone', t.wall, X, Y, z, 1.16, 0.19, 4.23)
          for (let k = -2; k <= 2; k++) {
            const l = z + 0.68 * k + rand() * 0.12
            sphere('stone', 0xc6be9e, X - 0.37 * s, Y + 0.325, l, 0.218, 0.204, 0.241)
            box('stone', 0xb7aaa0, X - 0.46 * s, Y + 0.205, l, 0.17, 0.14, 0.23)
            for (const sign of signs)
              sphere('dark', dark, X - 0.524 * s, Y + 0.347, l + sign * 0.076, 0.06, 0.062, 0.049)
          }
        }
      }
    }
    for (let k = 0; k < 97; k++) {
      const x = s * (4.4 + rand() * 7.43),
        z = -25.42 + rand() * 50.13
      const w = 0.051 + rand() ** 3 * 0.49
      sphere('stone', rand() > 0.5 ? t.edge : t.wall, x, 0.16, z, w, w * 0.64, w * 0.86)
    }
    for (const z of [-23, -4, 18]) {
      barrel(b, 9.52 * s, z, 0.77)
      barrel(b, 9.93 * s, z - 0.59, 0.58)
    }
  }
  // Old summoning circle cut into the boss arena.
  yield
  const cz = -18
  for (let j = 0; j < 48; j++) {
    const a = (TAU * j) / 48
    for (const r of [3.71, 4.92])
      box('metal', gilt, r * sin(a), 0.128, cz + r * cos(a), r * 0.132, 0.047, 0.082, a)
    box(
      'glow',
      t.glass,
      4.32 * sin(a),
      0.137,
      cz + 4.32 * cos(a),
      j % 3 ? 0.06 : 0.21,
      0.045,
      j % 3 ? 0.344 : 0.763,
      a + PI * 0.25,
    )
    if (j % 8 === 0) {
      const q = a + TAU / 3
      beam(
        'metal',
        bronze,
        3.64 * sin(a),
        0.14,
        cz + 3.64 * cos(a),
        3.64 * sin(q),
        0.14,
        cz + 3.64 * cos(q),
        0.095,
      )
    }
  }
  yield
  yield* catacombs(b, t, i)
}

// Suspended chapels flank a gallery of tombs. Their glowing inlays lead
// back across the bridges to the crossroads and north into the sanctuary.
const wardColors = [0x71cdff, 0xff9b37]

// From the lower shoulder camera the upper gallery recedes behind the
// rose window. Its buttresses occupy the void beyond the playable floor.
function gallery(b, t, x, z, bays) {
  const { box, drum } = b
  const width = bays * 6.7
  const darkStone = 0x454451
  box('stone', darkStone, x, 12.35, z - 2.16, width + 2.2, 14.3, 1.49)
  for (const [y, depth] of [
    [9.45, 2.76],
    [9.76, 2.36],
    [16.12, 2.7],
    [16.52, 2.94],
  ]) {
    box('stone', t.edge, x, y, z - 0.94, width + 1.5, 0.29, depth)
    box('metal', bronze, x, y - 0.134, z - 0.94, width + 1.64, 0.095, depth + 0.04)
  }
  for (let j = 0; j <= bays; j++) {
    const u = x - width / 2 + j * 6.7
    box('stone', t.wall, u, 10.1, z - 0.72, 1.5, 22.8, 1.68)
    drum('stone', t.edge, u, 13, z + 0.03, 0.42, 0.56, 6.25, 10)
    for (const y of [10.33, 13.1, 15.76]) {
      drum('metal', bronze, u, y, z + 0.03, 0.56, 0.62, 0.2, 10)
    }
    if (j === bays) continue
    const mid = u + 3.35
    arch(b, t, mid, 12.88, z - 0.26, 2.47, 0.74, 0.31)
    for (const side of signs) {
      box('stone', t.wall, mid + side * 2.68, 11.46, z - 0.38, 0.64, 2.89, 0.99)
      const a = mid + side * 1.03
      box('dark', dark, a, 11.92, z - 1.32, 1.38, 3.8, 0.4)
      for (let k = -1; k <= 1; ++k)
        box('glow', t.glass, a + k * 0.41, 12.04, z - 1.07, 0.106, k ? 2.22 : 3.28, 0.06)
    }
    box('metal', gilt, mid, 14.34, z - 0.93, 0.79, 0.79, 0.2, 0, PI / 4)
    box('glow', t.glass, mid, 14.34, z - 0.81, 0.43, 0.43, 0.09, 0, PI / 4)
  }
}

function* catacombs(b, t, i) {
  const { box, drum, light, beam, sphere } = b
  const ice = i === 2
  const rand = stream(2929 + i)
  // Recessed riverbed below the walkways. Colored ore shines through
  // breaks between the ridges of rock under the narrow bridges.
  box('dark', ice ? 0x112125 : 0x281718, 0, -6.2, -48, 108, 0.7, 100)
  for (let j = 0; j < 270; j++) {
    const x = (rand() - 0.5) * 86
    const z = -8 - rand() * 62
    const ore = j % 4 === 1
    sphere(
      ore ? 'glow' : 'stone',
      ore ? t.glass : dark,
      x,
      -5.7,
      z,
      rand() * 2 + 0.2,
      ore ? 0.2 : 1 + rand() * 3,
      0.4 + rand() * 1.5,
    )
  }
  for (const [x, z, w, d] of depthFloors.slice(1)) {
    const bridge = Math.min(d, w) <= 6
    box(bridge ? 'cobble' : 'tile', bridge ? t.wall : ice ? 0x93aeb4 : 0xc49984, x, -0.21, z, w, 0.62, d)
    const length = Math.max(w, d)
    if (!bridge) {
      box('stone', t.wall, x, -3.4, z, w - 0.65, 5.8, d - 0.65)
      // Hand-set borders, with a darker row of stone around each chamber.
      for (const side of signs) {
        const accent = x ? wardColors[Number(x > 0)] : t.glass
        for (const [a, width, color] of [
          [0.56, 1.1, t.wall],
          [1.16, 0.15, gilt],
          [1.39, 0.065, accent],
        ]) {
          const type = a < 1 ? 'stone' : width < 0.1 ? 'glow' : 'metal'
          box(type, color, x + side * (w / 2 - a), 0.12, z, width, 0.035, d - a * 2)
          box(type, color, x, 0.121, z + side * (d / 2 - a), w - a * 2, 0.035, width)
        }
      }
    } else {
      const yaw = w > d ? Math.PI / 2 : 0
      for (const side of signs)
        for (const [r, w, c] of [
          [3.48, 0.32, bronze],
          [3.15, 0.09, gold],
        ]) {
          box('metal', c, x + r * side * cos(yaw), 0.126, z + r * side * sin(yaw), w, 0.063, length, yaw)
        }
    }
  }
  for (const [x, z, X, Z] of depthEdges) {
    yield
    const dx = X - x,
      dz = Z - z
    const w = Math.abs(dx),
      d = Math.abs(dz)
    const u = x + dx / 2,
      v = z + dz / 2
    const h = z === Z && (z === -76 || z === -27) ? 9.2 : d > 10 ? 2.95 : 0.75
    box('stone', t.wall, u, (h - 1.8) / 2, v, w || 0.62, h + 1.8, d || 0.62)
    box('stone', t.edge, u, h, v, w || 0.79, 0.18, d || 0.79)
    box('metal', gilt, u, h - 0.2, v, w || 0.69, 0.07, d || 0.69)
    const posts = Math.ceil((w + d) / 3.6)
    for (let j = 0; j < posts; ++j) {
      const px = x + (dx * (j + 0.5)) / posts,
        pz = z + (dz * (j + 0.5)) / posts
      box('stone', t.edge, px, h * 0.5, pz, 0.93, h + 0.48, 0.93)
      box('metal', bronze, px, h + 0.23, pz, 1.03, 0.13, 1.03)
      if (h < 1) drum('metal', gold, px, h + 0.42, pz, 0.04, 0.33, 0.3, 8)
    }
  }
  // Threshold arrows distinguish the two wards before the map is opened.
  for (const s of signs) {
    yield
    const ink = wardColors[Number(s > 0)]
    for (const offset of [-0.76, 0.76]) {
      box('metal', bronze, s * 12.91, 0.15, -17 + offset, 16.3, 0.036, 0.135)
      for (let j = 0; j < 10; j++)
        box(
          'glow',
          ink,
          s * (7.4 + j * 1.33),
          0.16,
          -17 + offset / 3,
          0.55,
          0.04,
          0.107,
          (s * Math.sign(offset) * PI) / 4,
        )
    }
    for (const r of [1.92, 2.37]) box('metal', gilt, s * r, 0.135, -40.5, 0.08, 0.043, 29)
    for (const z of [-29, -45]) {
      for (let j = 0; j < 3; j++)
        box('glow', t.glass, s * 0.37, 0.14, z - j * 0.9, 0.95, 0.031, 0.1, -s * 0.65)
    }
    // Glazing, hanging cloth and iron chains along the high back walls.
    yield
    const chapel = { ...t, glass: ink }
    gallery(b, chapel, s * 26, -27, 3)
    roseWindow(b, chapel, s * 26, 4.7, -26.45, 2.9)
    for (const j of [-3.88, 3.88]) {
      banner(b, s * 26 + j, 8.31, -26.34, 1.11, 5.1, false, t.cloth)
    }
    box('stone', t.wall, s * 8.29, 4.18, -26.39, 7.4, 8.8, 0.93)
    box('stone', t.edge, s * 8.29, 8.65, -26.39, 7.89, 0.27, 1.32)
    for (const side of signs) {
      const x = s * 8.29 + side * 2.83
      column(b, t, x, -25.87, 0.72, 9.84)
      drum('metal', bronze, x, 10.76, -25.87, 0.02, 0.46, 1.95, 8)
    }
    lancet(b, t, s * 8.29, 3.83, -25.81, 1.33, 4.3)
    light(s * 8.29, 4.28, -25.5, t.glass, 30, 4)
    for (const offset of [-6.4, 6.4]) {
      const x = s * 26 + offset
      lancet(b, t, x, 4.2, -26.45, 1.13, 4.8)
      light(x, 4, -25.62, ink, 32, 4)
    }
    for (const x of [6.8, 11]) {
      lancet(b, t, s * x, 4.32, -75.34, 1.1, 5.3)
      light(s * x, 4.3, -74.98, t.glass, 40, 4)
    }
    for (const x of [5, 14.8]) banner(b, s * x, 8, -75.06, 1.74, 5.57, false, t.cloth)
    for (const z of [-57, -64, -71]) {
      for (let n = 0; n < 8; n++) {
        const a = n / 8,
          u = a + 0.125
        beam(
          'metal',
          bronze,
          s * 13.4,
          5.85 - sin(a * PI) * 2,
          z - a * 7 - 1.6,
          s * 13.4,
          5.85 - sin(u * PI) * 2,
          z - u * 7 - 1.6,
          0.094,
        )
      }
      banner(b, s * 13.4, 3.96, z - 5.1, 1.33, 2.77, false, t.cloth)
    }
  }
  yield
  gallery(b, t, 0, -76, 5)
  roseWindow(b, t, 0, 4.75, -75.43, 3.43)
  for (const [x, z, r] of [
    [-26, -17, 4.56],
    [26, -17, 4.56],
    [0, -62, 7.59],
  ]) {
    yield
    const accent = x ? wardColors[Number(x > 0)] : t.glass
    // Stone marquetry and a compass rose, inlaid in concentric brass rings.
    for (const [size, c] of [
      [1, bronze],
      [0.978, t.wall],
      [0.86, gilt],
      [0.848, t.roof],
    ]) {
      drum(
        size === 1 || size === 0.86 ? 'metal' : 'tile',
        c,
        x,
        0.104 + (1 - size) * 0.138,
        z,
        size * r,
        size * r,
        0.032,
        48,
      )
    }
    for (let j = 0; j < 48; j++) {
      const a = (TAU * j) / 48,
        u = x + sin(a) * r * 0.915,
        v = z + cos(a) * r * 0.915
      box('metal', gold, u, 0.15, v, r * 0.027, 0.031, r * (j % 3 ? 0.08 : 0.145), a)
      if (j % 3) continue
      box('glow', accent, u, 0.17, v, 0.146, 0.033, 0.146, a + PI * 0.25)
      const length = r * (j % 6 ? 0.5 : 0.79)
      for (const side of signs) {
        const q = a + side * 0.28
        beam(
          'metal',
          gilt,
          x + sin(a) * length,
          0.155,
          z + cos(a) * length,
          x + sin(q) * r * 0.245,
          0.155,
          z + cos(q) * r * 0.245,
          0.058,
        )
      }
    }
    light(x, 0.8, z, accent, 18, 3.5)
  }
}

function* buildInside(b, i, glyph) {
  const t = themes[i],
    plan = blueprint(i),
    hall = i < 2
  const { box } = b,
    w = hall ? 11 : 12,
    d = hall ? 12 : 26
  const floor = hall ? 'tile' : 'cobble'
  box(floor, hall ? 0xc2bdb2 : i === 2 ? 0x838981 : 0x988278, 0, -0.17, 0, 2 * w, 0.54, 2 * d)
  // A low undercroft continues behind the southern cutaway. These steps,
  // galleries and buttresses are outside the playable floor.
  box('cobble', 0x5d5657, 0, -3.72, hall ? 0 : 20, 76, 1.24, hall ? 2 * d + 50 : 64)
  for (let k = 0; k < 14; k++) {
    const z = d + 1.23 + k * 0.46,
      y = -0.074 - 0.206 * k
    box(floor, hall ? 0x948572 : 0x62615e, 0, y - 0.22, z, 6.6, 0.44, 0.481)
    box('metal', bronze, 0, y - 0.031, z + 0.24, 6.62, 0.054, 0.047)
    if (hall) {
      box('cloth', t.cloth, 0, y + 0.016, z, 3.54, 0.034, 0.472)
      for (const sign of signs) box('metal', gilt, 1.58 * sign, y + 0.038, z, 0.063, 0.029, 0.461)
    }
  }
  for (const sign of signs) {
    yield
    box('stone', t.wall, sign * (w + 3.46), -1.42, hall ? 0 : 7, 5.54, 2.45, hall ? 2 * d + 1.6 : 39)
    box('stone', t.wall, sign * (w * 0.5 + 2.07), -1.51, d + 3.29, w - 2.51, 2.71, 5.12)
    box('stone', t.edge, sign * 3.47, -0.13, d + 4.4, 0.51, 0.73, 7.36)
    for (let k = 0; k < 4; k++) {
      const z = d + 1.38 + 2.15 * k,
        X = sign * 3.62
      box('stone', t.edge, X, 0.13, z, 1.04, 0.96, 1.07)
      box('metal', bronze, X, 0.64, z, 1.18, 0.126, 1.23)
      b.drum('stone', t.wall, X, 0.89, z, 0.21, 0.53, 0.42, 8)
      b.sphere('glow', t.glass, X, 1.134, z, 0.128, 0.223, 0.128)
    }
    for (let j = -d; j <= d; j += 4) {
      if (hall ? Math.abs(j) <= 4 : j >= -22 && j <= -12) continue
      const x = sign * (w + 1.15)
      box('stone', t.wall, x, 1.28, j, 1.61, 3.52, 1.48)
      box('stone', t.edge, x, 3.08, j, 1.82, 0.29, 1.69)
      box('stone', t.wall, sign * (w + 4.5), -0.88, j, 4.75, 0.95, 1.54)
    }
    for (let n = 0; n < 6; n++) {
      const x = sign * (4.88 + n * 1.25)
      box('stone', t.wall, x, 0.21, d + 1.73, 1.19, 0.88, 1.35)
      box('stone', t.edge, x, 0.67, d + 1.73, 1.26, 0.152, 1.46)
      box('stone', t.wall, x, -0.36, d + 5.19, 1.15, 0.85, 1.67)
    }
  }
  for (const s of signs) {
    box('stone', t.edge, s * (w + 3) * 0.5, 0.49, d + 0.09, w - 2.69, 0.74, 0.46)
    for (const x of [1.92, 2.37]) box('metal', bronze, x * s, 0.121, 0, 0.082, 0.038, 2 * d)
  }
  for (const [j, [x, z, r]] of plan.columns.entries()) {
    if (j % 4 === 0) yield
    column(b, t, x, z, r, hall ? 8.19 : Math.abs(z) < 9 ? 4.38 : 5.74)
  }
  for (const [j, [x, z]] of plan.braziers.entries()) {
    if (j % 4 === 0) yield
    brazier(b, x, z, hall && z < 0 ? 0.67 : 0.1, 1.32, i === 2 ? 0xe8833c : 0xff6b23)
  }
  yield
  if (hall) {
    throne(b, t, i)
    yield
    yield* palaceSteps(b, t)
  } else yield* crypt(b, t, i, plan)
  yield
  const data = b.finish()
  data.dispose = b.dispose
  if (!hall) {
    const d = i - 2
    data.sigils = [0, 1, null].map((wing) => {
      const point = wing == null ? bossPoint(d) : wingPoint(d, wing)
      const tint = wardColors[wing] || t.glass
      const ring = glyph(tint, wing == null ? 13 : 7.8)
      b.own(ring.material)
      ring.position.set(point.x - INTERIORS[i].cx, 0.195, point.z)
      data.group.add(ring)
      return { ring, wing, tint }
    })
  }
  return data
}

export function createArchitecture(scene, surface, halo, glyph, camera, warm, settings) {
  const compact = settings ? new WeakMap() : null
  const { focus, region, sightline, opacities, inHouse, cover } = masonryKit(surface, halo, compact)
  const pedestrians = streetLife(scene, settings)
  const view = sceneryFrustum(camera, settings)
  const structures = buildingFrustum(camera, settings)
  const zones = [
    ...floors.map((f) => ({
      x: f.cx,
      z: 0,
      inside: true,
      hall: true,
      crown: interiorAt(f.cx),
      approach: f.depth ? floors[f.i - 1].points[3] : { x: DUNGEONS[Number(f.fire)].cx, z: -70 },
      build: (make) => buildAbyssSteps(make(f.cx, 0, abyssHeight), f, glyph),
    })),
    ...cityZones(region),
    ...BUILDINGS.map((house, i) => ({
      x: house.cx,
      z: 0,
      inside: true,
      crown: INTERIORS.length + i,
      approach: house,
      build: (make) => furnishSteps(make, house, i, glyph),
    })),
    ...VILLAGES.map((p, i) => ({ ...p, district: true, build: (make) => buildVillage(make(p.x, p.z), i) })),
    ...INTERIORS.map((p, i) => ({ ...p, crown: i, build: (make) => buildGate(make(p.x, p.z), i) })),
    ...INTERIORS.map((p, i) => ({
      x: p.cx,
      z: 0,
      inside: true,
      hall: true,
      crown: i,
      approach: p,
      build: (make) => buildInside(make(p.cx, 0, i < 2 && palaceHeight), i, glyph),
    })),
  ]
  // Keep the current large hall and one adjacent floor. City exteriors own
  // stable footprint IDs; those and the six story rooms are built only once.
  const halls = new Set()
  // The first crypt has a large cold cost. Use one vacant hall slot only
  // after town facades finish, never evict a visited room for this shortcut.
  const firstCrypt = zones.find((p) => p.inside && p.x === DUNGEONS[0].cx)
  function retain(p) {
    if (!p.hall) return
    halls.delete(p)
    halls.add(p)
    if (halls.size <= 2) return
    // A speculative arrival must never retire the hall on screen.
    const oldest = [...halls].find((hall) => hall !== p && !hall.data.group.parent)
    if (!oldest) return
    halls.delete(oldest)
    const retired = oldest.data
    oldest.data = null
    retired.dispose()
  }
  function mount(p) {
    // Startup can change rooms before the normal visibility walk runs.
    if (p.hall) {
      retain(p)
      for (const other of halls)
        if (other !== p && other.data.group.parent === scene) scene.remove(other.data.group)
    }
    scene.add(p.data.group)
  }
  function* batches(data) {
    // Only the root's baked stonework is static. Nested assemblies such
    // as the observatory mechanism, sigils and doors move independently.
    data.batches = []
    for (const mesh of data.group.children) {
      const { geometry } = mesh
      if (geometry?.attributes.plot && geometry.index.count >= 3072)
        data.batches.push(yield* stageVisibility(geometry, data.group.position, compact.get(geometry), mesh))
    }
  }
  // An unfinished hall has one staging slot. A canceled hover cannot evict
  // a complete room, and a crossing can drain its own job in this frame.
  let partial, preview, approach, startup, generation = 0
  function* buildZone(p) {
    try {
      return yield* stageMasonry(region, p.build, settings && batches)
    } finally {
      if (partial === p) partial = null
      p.work = null
    }
  }
  function prepare(p, immediate) {
    p.work ??= buildZone(p)
    if (immediate) {
      p.data = finishNow(p.work)
      return
    }
    if (p.hall && partial !== p) {
      partial?.work.return()
      partial = p
    }
    const end = performance.now() + 1.25
    do {
      const step = p.work.next()
      if (step.done) {
        p.data = step.value
        break
      }
    } while (performance.now() < end)
    if (!p.data) return
    retain(p)
    if (warm) {
      const id = p.data.group.id
      warm(p.data.group, () => p.data?.group.id === id)
    }
  }
  const radiusOf = (p) => p.crown < 2 || p.skyline ? 86 : 51
  function visibleAt(p, zone, x, z) {
    return p.inside
      ? p.crown === zone
      : zone === -1 && (p.x - x) ** 2 + (p.z - z) ** 2 < radiusOf(p) ** 2
  }
  let started = false
  function update(x, z, t, world, hero, groundY = height(x, z), shadowFrustum) {
    started = true
    let upcoming, distance = 18, arrived = false
    const lamps = []
    focus.value.set(x, groundY + 1.08, z)
    const zone = interiorAt(x)
    inHouse.value = Number(zone >= INTERIORS.length || (zone >= 0 && zone < 2))
    const frustum = view()
    const buildings = structures(shadowFrustum)
    const reduced = lightScenery(settings)
    pedestrians(x, z, t, world, camera.position, frustum, cover)
    for (const p of zones) {
      if (!visibleAt(p, zone, x, z)) {
        if (p.data) {
          // Invisible groups still cost a matrix walk in Three.js.
          if (p.data.group.parent) {
            // A real visit takes precedence over an unused detour.
            retain(p)
            scene.remove(p.data.group)
          }
          continue
        }
        const a = p.approach || p
        const remaining = Math.hypot(a.x - x, a.z - z) - (p.inside ? 0 : radiusOf(p))
        if (remaining < distance) {
          upcoming = p
          distance = remaining
        } else if (
          p.work && p.inside && remaining > 21 && !preview?.(p) &&
          (p !== firstCrypt || halls.size || reduced || zone !== -1)
        ) {
          p.work.return()
        }
        continue
      }
      // Teleports can bypass staging. Finish the same job before showing
      // the zone so collisions, scenery and light positions agree on arrival.
      if (!p.data) prepare(p, true)
      if (!p.data.group.parent) {
        mount(p)
        arrived = true
      }
      p.data.update?.(t, hero, camera, world)
      if (p.data.batches) for (const cull of p.data.batches) cull(buildings, reduced)
      if (p.data.instrument) p.data.instrument.rotation.y = t * 0.39
      if (p.data.sigils) {
        const d = p.crown - 2
        for (const { ring, wing, tint } of p.data.sigils) {
          const active =
            wing == null ? !world.dungeons[d] : world.enemies.some((e) => e.dungeon === d && e.wing === wing)
          ring.material.color.setHex(active ? tint : 0x70ffe9)
          ring.material.opacity = active ? 0.52 + 0.16 * sin(t * 3) : 0.19
          ring.rotation.y = (wing === 0 ? -1 : 1) * t * (active ? 0.138 : 0.049)
        }
      }
      if (p.data.banner) p.data.banner.color.set(world.crowns?.[p.crown]?.color || themes[p.crown].color)
      for (const l of p.data.lamps) {
        const near = !l.off && (l.x - x) ** 2 + (l.z - z) ** 2 < 29 ** 2
        const view = camera.matrixWorldInverse.elements
        const behind = inHouse.value && (l.x - x) * view[2] + (l.z - z) * view[10] > 0.32
        l.glow.visible = near && !behind
        if (l.flame) l.flame.visible = near && !behind
        if (!near) continue
        l.glow.material.opacity = 0.43 + 0.081 * sin(t * 9 + l.x)
        lamps.push(l)
      }
    }
    // If the road ahead is ready, use the same one-slice budget for
    // permanent town facades. Waystone travel can bypass the approach.
    approach = upcoming
    if (!arrived) {
      if (zone === -1 && !lightScenery(settings)) {
        upcoming ??= zones.find((p) => p.district && !p.data)
        if (!upcoming && !halls.size) upcoming = firstCrypt
      }
      const busy = partial && preview?.(partial)
      if (upcoming && !preview?.(upcoming) && !(upcoming.hall && busy))
        prepare(upcoming, false)
    }
    sightline(camera.position)
    if (camera.isPerspectiveCamera) cover.update(camera, !inHouse.value && zone === -1, shadowFrustum)
    pedestrians.draw(cover)
    for (const lamp of lamps)
      if (lamp.plot) {
        const opacity = opacities.value[lamp.plot]
        lamp.glow.material.opacity *= opacity
        if (lamp.flame) {
          lamp.flame.material.uniforms.visibility.value = opacity
          if (!opacity) lamp.flame.visible = false
        }
      }
    return lamps
  }
  update.cover = cover
  update.prepare = function* (x, z, attach = false) {
    const zone = interiorAt(x)
    for (const p of zones) {
      if (!visibleAt(p, zone, x, z)) continue
      startup = p
      try {
        while (!started && !p.data) {
          prepare(p, false)
          yield
        }
      } finally {
        startup = null
        if (p.inside && !preview?.(p) && p !== approach) p.work?.return()
      }
      if (!started && attach) mount(p)
    }
    if (!started) yield* pedestrians.prepare(x, z)
  }
  // The door and the room behind it belong to one request. A replacement
  // may want the same room while it is still preparing the exterior.
  function selectPreview(next) {
    if (preview) {
      for (const p of zones) {
        if (p.inside && p.work && p !== approach && p !== startup && preview(p) && !next?.(p))
          p.work.return()
      }
    }
    preview = next
  }
  update.prime = (x, z) => prime(x, z, ++generation)
  function* prime(x, z, owner) {
    if (owner !== generation) return
    const zone = interiorAt(x)
    function requested(p) {
      // Dungeon and castle waystones land just outside the door. A player
      // can cross it on the next input, before a normal approach has run.
      const gate = p.approach
      const atDoor = gate && (gate.x - x) ** 2 + (gate.z - z) ** 2 < 6 ** 2
      return atDoor || visibleAt(p, zone, x, z)
    }
    selectPreview(requested)
    try {
      for (const p of zones) {
        if (p.data || !requested(p)) continue
        if (p.hall && startup?.hall && startup !== p) return
        do {
          prepare(p, false)
          yield
          if (preview !== requested) return
        } while (p.work)
      }
      yield* pedestrians.prime(x, z)
    } finally {
      if (preview === requested) selectPreview(null)
    }
  }
  return update
}
