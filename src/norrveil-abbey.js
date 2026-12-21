import {
  compass,
  lightbox,
  lancet,
  doorway,
  sides,
  brass,
  timber,
  ink,
  slate,
  rime,
  silver,
  amber,
  polar,
} from './norrveil-masonry.js'

const { PI, cos, sin, abs } = Math
const crimson = 0x791d34

function pipes(b, x, z, count, h, width) {
  for (let i = -count; i <= count; i++) {
    const u = x + i * width
    const length =
      h * (0.42 + 0.29 * cos((i * PI) / count) + (0.18 * abs(i)) / count + 0.13 * cos((i * PI) / 2))
    const y = 2.06 + length
    b.drum('metal', i % 3 ? brass : silver, u, 2.06 + length / 2, z, width * 0.45, width * 0.45, length, 10)
    b.drum('metal', brass, u, y, z, width * 0.55, width * 0.47, 0.42, 10)
    b.drum('metal', ink, u, 1.67, z, width * 0.44, width * 0.09, 0.86, 10)
    b.box('dark', ink, u, 2.56, z + width * 0.43, width * 0.65, 0.31, 0.034)
    b.box('glow', amber, u, 2.45, z + width * 0.464, width * 0.61, 0.047, 0.034)
  }
  b.box('wood', timber, x, 0.66, z, (count * 2 + 1) * width, 1.8, 1.4)
  b.box('metal', brass, x, 1.44, z, (count * 2 + 1) * width, 0.16, 1.5)
}

// Three real keyboards, with a different ornament above each rank.
// Names and the sequence also appear on screen for players without audio.
function manual(b, id) {
  const x = id * 9,
    z = -19.75
  pipes(b, x, z, 5, 8, 0.39)
  for (let i = -9; i <= 9; i++) {
    const u = x + i * 0.172
    b.box('tile', rime, u, 1.14, z + 1, 0.16, 0.12, 0.87)
    if (i % 3) b.box('dark', ink, u + 0.093, 1.23, z + 0.89, 0.107, 0.06, 0.47)
  }
  b.box('wood', timber, x, 0.55, z + 1, 3.76, 1.11, 1.03)
  const v = z + 0.53,
    y = 3.64
  b.box('metal', brass, x, y, v, 1.95, 1.95, 0.22, 0, PI / 4)
  b.box('dark', ink, x, y, v + 0.15, 1.82, 1.82, 0.12, 0, PI / 4)
  if (id === 0) compass(b, x, y, v + 0.23, 1.1, polar, false, 'glow')
  if (id < 0) {
    b.sphere('glow', polar, x, y, v + 0.26, 0.74, 0.75, 0.05, true)
    b.sphere('dark', ink, x + 0.23, y + 0.14, v + 0.35, 0.65, 0.71, 0.05, true)
  }
  if (id > 0) {
    b.sphere('glow', amber, x, y, v + 0.26, 0.49, 0.49, 0.05, true)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      b.beam(
        'glow',
        amber,
        x + 0.61 * sin(a),
        y + 0.61 * cos(a),
        v + 0.25,
        x + 0.91 * sin(a),
        y + 0.91 * cos(a),
        v + 0.25,
        0.071,
      )
    }
  }
  for (const s of sides) lightbox(b, x + 1.83 * s, 1.9, z + 0.97)
}

function rose(b, x, y, z, r) {
  const at = (i, k, d = 0) => [x + r * k * sin((i * PI) / 8), y + r * k * cos((i * PI) / 8), z + d]
  for (let i = 0; i < 16; i++) {
    b.face('glow', i % 2 ? 0x5469ce : 0x14829a, [at(i, 0.21), at(i, 1), at(i + 1, 1), at(i + 1, 0.21)])
    b.face('glow', i % 2 ? 0xc33f31 : amber, [
      at(i, 0.48, 0.05),
      at(i + 0.5, 0.89, 0.05),
      at(i + 1, 0.48, 0.05),
    ])
    for (const k of [0.21, 0.48, 1])
      b.beam('metal', brass, ...at(i, k, 0.12), ...at(i + 1, k, 0.12), r * 0.035)
    b.beam('metal', ink, ...at(i, 0.22, 0.11), ...at(i, 1, 0.11), r * 0.029)
    b.beam('metal', brass, ...at(i, 0.48, 0.11), ...at(i + 0.5, 0.89, 0.11), r * 0.021)
    b.beam('metal', brass, ...at(i + 0.5, 0.89, 0.11), ...at(i + 1, 0.48, 0.11), r * 0.021)
  }
  compass(b, x, y, z + 0.23, r * 0.43, rime, false, 'glow')
}

function choir(b) {
  b.box('stone', slate, 0, 14, -67, 58, 33, 2)
  pipes(b, 0, -64.7, 21, 17, 0.59)
  rose(b, 0, 19, -64.83, 6.31)
  for (const s of sides) {
    pipes(b, 17 * s, -64.7, 7, 23, 0.57)
    for (let i = 0; i < 8; i++) {
      const z = -25 - i * 5.7,
        x = s * 24.85
      b.box('stone', slate, x + s, 11, z, 1.56, 26, 6)
      b.box('metal', ink, x, 10, z, 0.31, 19, 3.7)
      for (let j = 0; j < 3; j++) {
        b.box(
          'glow',
          j === 1 ? 0x257aac : 0x4c429f,
          x - 0.26 * s,
          11,
          z + (j - 1) * 1.13,
          0.14,
          15 - (j % 2),
          1.03,
        )
      }
      b.drum('stone', silver, x, 9, z - 2.84, 0.77, 1.03, 20, 8)
      for (let j = 0; j < 6; j++) b.box('metal', brass, x - 0.45 * s, 5 + 2.35 * j, z, 0.29, 0.12, 3.71)
      if (i % 2 === 0) lightbox(b, x - 1.11 * s, 2.36, z)
    }
    for (let i = 0; i < 6; i++) {
      const z = -24 - 8 * i
      b.box('cloth', crimson, 23.72 * s, 10.5, z, 0.072, 13, 3.15)
      for (const r of sides) b.box('metal', brass, 23.66 * s, 10.5, z + 1.46 * r, 0.053, 13, 0.076)
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = -24 - 8 * i
    lancet(b, 0, 0, z, 24.78, 5, slate, 1.46, 1.91, -3.2)
    lancet(b, 0, 0, z + 1, 24.78, 5, brass, 0.17, 0.22, -3.2)
  }
  b.box('stone', ink, 0, 30, -44, 58, 1, 44)
  for (const lane of [-16, 0, 16]) {
    compass(b, lane, 0.135, -45, 6.37, brass, true)
    for (const a of sides) b.box('metal', brass, lane + a * 7.92, 0.128, -45, 0.063, 0.026, 42)
  }
}

export function tiltedAbbey(piece) {
  piece((b) => {
    b.box('tile', 0x667587, 0, -0.17, -20, 53, 0.54, 96)
    b.box('cloth', crimson, 0, 0.108, 0, 5, 0.008, 54)
    for (const s of sides) {
      for (const w of [2.41, 2.26]) b.box('metal', brass, s * w, 0.127, 0, 0.048, 0.025, 54)
      b.box('stone', slate, 17.42 * s, 9, 0, 6.3, 25, 55)
      b.box('stone', slate, s * 13.47, 8, 2, 6, 23, 17)
      b.box('stone', slate, s * 12.98, 8, 19, 2.85, 23, 14)
      b.box('stone', slate, s * 9.5, 9, 9, 8, 22, 4)
      b.box('stone', slate, s * 19.86, 9, -22, 10, 26, 4)
      for (let j = 0; j < 4; j++) rose(b, 9.3 * s, 4 + 4 * j, 11.06, 1.73)
      for (let j = 0; j < 6; j++) {
        const z = 4 - j * 2.35
        b.box('glow', j % 2 ? 0x4259bf : 0x18809e, s * 10.35, 8, z, 0.093, 9, 1.37)
        b.drum('stone', silver, s * 10.2, 6, z - 1.21, 0.38, 0.53, 12, 8)
      }
    }
    b.box('stone', slate, 0, 9, 28, 33, 22, 2)
    b.box('stone', ink, 0, 21, 2, 45, 2, 55)
    doorway(b, 0, 0, 26.86, 2, amber)
    lancet(b, 0, 0, 11.56, 5.08, 3.86, silver, 0.76, 1.64, -0.83)
    for (let i = 0; i < 8; i++) {
      const z = 24 - 6.64 * i
      const x = i < 2 ? 11.2 : i < 6 ? 10.4 : 14.94
      lancet(b, 0, 0, z, x, 3.33, slate, 1.1, 1.36, -0.31 * i)
      lancet(b, 0, 0, z + 0.73, x, 3.33, brass, 0.12, 0.19, -0.31 * i)
      for (const s of sides) {
        b.drum('stone', silver, s * x, 0.65, z, 0.77, 0.94, 1.5, 8)
        b.drum('metal', brass, s * x, 3.32, z, 0.96, 0.78, 0.32, 8)
        b.beam('metal', ink, x * s, 3.19, z, (x - 1.86) * s, 3.19, z, 0.09)
        lightbox(b, (x - 1.79) * s, 2.74, z)
      }
    }
    for (const i of [-1, 0, 1]) manual(b, i)
    choir(b)
  })
}
