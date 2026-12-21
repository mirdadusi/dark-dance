// The western keep has a high slate spire and lancets. Sunspire carries a
// gilded ribbed cupola. Each drum and spire is part of its facade's batch.
const { PI, sin, cos } = Math
const sides = [-1, 1]
const gold = 0xedb563,
  bronze = 0xaa7545,
  ink = 0x241e29

export function lanternTower(b, t, x, y, z, r, h, dome = false) {
  const shaft = h * 0.41
  const head = y + shaft
  const profile = dome
    ? [
        [0, 1.06],
        [0.09, 1.13],
        [0.21, 1.09],
        [0.32, 0.97],
        [0.47, 0.59],
        [0.68, 0.12],
        [0.92, 0.01],
      ]
    : [
        [0, 1.18],
        [0.1, 0.91],
        [0.66, 0.26],
        [0.72, 0.27],
        [0.94, 0.01],
      ]
  const { drum, box, beam } = b
  drum('stone', t.wall, x, y + shaft / 2, z, r, r, shaft, 8, PI / 8)
  for (const [v, w] of [
    [0, 1.08],
    [0.09, 1.05],
    [0.87, 1.07],
    [0.97, 1.11],
  ])
    drum('stone', t.edge, x, y + v * shaft, z, r * w, r * w, r * 0.092, 8, PI / 8)
  const roof = h - shaft
  for (let j = 1; j < profile.length; j++) {
    const [a, u] = profile[j - 1],
      [c, v] = profile[j]
    drum('roof', t.roof, x, head + (roof * (a + c)) / 2, z, r * v, r * u, roof * (c - a), 8, PI / 8)
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4
    const px = sin(angle),
      pz = cos(angle)
    const panel = (kind, color, dx, dy, dz, w, height, d) =>
      box(
        kind,
        color,
        x + r * (pz * dx + px * dz),
        y + dy * shaft,
        z + r * (-px * dx + pz * dz),
        w * r,
        height * shaft,
        d * r,
        angle,
      )
    panel('dark', ink, 0, 0.48, 0.925, 0.52, 0.65, 0.052)
    for (const s of sides) {
      panel('glow', t.glass, s * 0.105, 0.44, 0.955, 0.135, 0.46, 0.035)
      panel('stone', t.edge, s * 0.31, 0.48, 0.925, 0.082, 0.71, 0.16)
    }
    const a = angle + PI / 8
    for (let j = 1; j < profile.length; j++) {
      const pt = ([f, k]) => [x + r * sin(a) * k, head + roof * f, z + r * cos(a) * k]
      beam('metal', dome ? gold : bronze, ...pt(profile[j - 1]), ...pt(profile[j]), r * 0.035)
    }
    if (!dome && i % 2 === 0) {
      const u = x + px * r,
        v = z + pz * r
      drum('stone', t.edge, u, head - 0.09 * shaft, v, r * 0.15, r * 0.18, shaft * 0.41, 6)
      drum('roof', t.roof, u, head + 0.29 * shaft, v, 0.01, r * 0.22, shaft * 0.35, 6)
    }
  }
  drum('metal', gold, x, y + h, z, 0, r * 0.07, 0.22 * h, 8)
  b.sphere('metal', gold, x, y + h * 0.962, z, r * 0.109)
}

export function upperKeep(b, t, i) {
  const { box, beam, drum } = b
  // Build two wings around an entrance court. Rear towers and their roof
  // pinnacles stay outside the camera cutaway when facing a flank wall.
  for (const s of sides) {
    b.footprint(s * 14.75, -9, 4.5, 12)
    box('stone', t.wall, s * 14.6, 4.8, -9, 4.8, 10.1, 12)
    for (const y of [0.42, 4.03, 8.86, 9.91]) box('stone', t.edge, s * 14.75, y, -9, 4.85, 0.24, 12.38)
    for (let j = 0; j < 8; j++) {
      const z = -4 - 1.4 * j
      box('stone', t.edge, s * 16.65, 10.55, z, 0.68, 1.26, 0.85)
      box('dark', ink, s * 17.02, 6.36, z, 0.08, 2.45, 0.59)
      box('glow', t.glass, s * 17.08, 6.36, z, 0.063, 2.09, 0.28)
      if (j % 2 === 0) box('stone', t.edge, s * 16.94, 4.73, z + 0.7, 0.65, 9.46, 0.42)
    }
    for (let j = -1; j <= 1; j++) {
      const u = s * 14.74 + j * 1.08
      box('stone', t.edge, u, 10.55, -3.32, 0.69, 1.17, 0.65)
      box('dark', ink, u, 6.35, -2.96, 0.71, 2.9, 0.08)
      box('glow', t.glass, u, 6.35, -2.9, 0.35, 2.47, 0.053)
      box('stone', t.edge, u, 2, -2.99, 0.37, 4, 0.51)
    }
  }

  b.footprint(0, -19.25, 32, 9.5)
  box('stone', t.wall, 0, 7.3, -19.25, 32, 15.26, 9.5)
  for (const y of [1.71, 7.33, 12.54, 14.82]) box('stone', t.edge, 0, y, -19.25, 32.48, 0.32, 9.91)
  for (let j = -10; j <= 10; j++) {
    const u = j * 1.5
    box('stone', t.wall, u, 15.47, -23.66, 0.9, 1.12, 0.65)
    box('dark', ink, u, 9.69, -24.05, 0.56, 3.25, 0.14)
    box('glow', t.glass, u, 9.69, -24.15, 0.28, 2.95, 0.09)
    if (j % 2 === 0) box('stone', t.edge, u + 0.6, 7.24, -23.96, 0.61, 14.7, 0.79)
  }
  for (const s of sides) {
    lanternTower(b, t, s * 12.8, 14.46, -20.95, 2.6, 13.2, !!i)
    lanternTower(b, t, s * 6.83, 14.58, -16.37, 2.1, 11.6)
    beam('stone', t.edge, s * 9.25, 14.78, -18.4, s * 3.68, 21.22, -18.4, 0.66)
  }
  box('stone', t.wall, 0, 16.8, -19.3, 10, 7.1, 8.95)
  for (const y of [15.16, 19.16, 20.14]) box('stone', t.edge, 0, y, -19.3, 10.6, 0.31, 9.47)
  for (const s of sides) {
    for (const k of sides) drum('stone', t.edge, 4.68 * s, 17.2, -19.3 + k * 4.3, 0.63, 0.72, 6.4, 8)
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.51
      box('dark', ink, x, 17.2, -19.3 + s * 4.5, 1.17, 3.37, 0.18)
      box('glow', t.glass, x, 17.2, -19.3 + s * 4.61, 0.81, 2.95, 0.09)
    }
  }
  lanternTower(b, t, 0, 20.15, -19.3, 4.51, 17.57, !!i)
}

export function flyingButtresses(b, t, x, z, u) {
  for (const s of sides) {
    const out = x + s * (u + 0.27)
    for (const offset of [-6.6, -3.3, 0, 3.3, 6.6]) {
      const v = z + offset
      b.box('stone', t.wall, out, 3.33, v, 0.94, 6.72, 0.84)
      for (const y of [0.58, 3.8, 6.67]) b.box('stone', t.edge, out, y, v, 1.08, 0.24, 0.96)
      b.drum('stone', t.edge, out, 7.8, v, 0.36, 0.39, 2.2, 6)
      b.drum('roof', t.roof, out, 10, v, 0.03, 0.56, 2.37, 6)
      const curve = (i) => [out - s * i * 0.57, 7.23 + Math.sqrt(i * 3.5), v]
      for (let j = 0; j < 5; j++) b.beam('stone', t.edge, ...curve(j), ...curve(j + 1), 0.34)
      b.beam('stone', t.wall, out, 8.7, v, x + s * 1.5, 12.4, v, 0.55)
    }
  }
}
