// Field gear, trophies and horn growths. All surfaces are part of the one
// skinned enemy mesh. A rank changes the silhouette even without a glow.
const { sin, cos, PI, abs } = Math
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
const steel = [0x9caab2, 0.53]
const gilt = [0xcf9d5a, 0.52]
const dark = [0x292326, 0.44]
const hide = [0x58372a, 0.035, -1]
const ivory = [0xd2bc95, 0.035, -4]
const horn = [0x906f56, 0.041, -4]

// A keratin sheath grows in uneven bands. A dark inner curve, paler
// weathered outside and chipped tip break up the outline from a distance.
function curl(g, s, rank, wraith, rim) {
  g.bone = 'head'
  const broken = s < 0 && rank === 1
  const p = (t, extra = 0) => {
    const theta = t * (wraith ? 4.12 : 2.73)
    const width = wraith ? 0.24 : 0.19
    const radius = (0.088 + 0.012 * rank) * (1 - t) ** 0.82
    const r = radius * (1 + 0.059 * cos(t * 85.7)) + extra
    const x = 0.173 + 0.16 * t + width * sin(theta) + 0.087 * rank * t
    const y = 2.051 + (wraith ? 0.139 : 0.219) * (1 - cos(theta)) + 0.197 * t
    const z = -0.02 - 0.229 * sin(t * PI) + 0.11 * t
    return [s * x, y, z, r, 0.24 + 0.83 * t + 0.22 * cos(t * 85.7)]
  }
  g.cord(
    wraith ? horn : dark,
    path(36, (v) => p(v * (broken ? 0.72 : 0.999))),
    0.055,
    9,
  )
  if (broken) g.cord(ivory, [p(0.718), p(0.728, -0.009), p(0.732, -0.032)], 0.01, 8)
  for (const t of [0.062, 0.128, 0.51]) {
    const ring = [p(t, 0.002), p(t + 0.008, 0.013), p(t + 0.027, 0.012), p(t + 0.032, 0.003)]
    g.cord(t === 0.128 ? dark : rim, ring, 0.014, 10)
  }
  if (wraith && rank === 2) {
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = p(0.19 + i * 0.108)
      const reach = 0.104 + 0.1 * sin((i / 4) * PI)
      g.cord(horn, [
        [x, y, z, 0.048, 0.41],
        [x + 0.083 * s, y + 0.034, z - 0.044, 0.034],
        [x + s * reach * 0.71, y + reach * 0.76, z - 0.069, 0.017],
        [x + s * reach * 0.69, y + reach, z - 0.104, 0.001, 1.38],
      ])
    }
  }
}

function revenant(g, s, rank, rim) {
  // Broken membranes hang between hooked, articulated finger bones.
  // Each pair shares one fin joint; strips near the body blend into the spine.
  g.bone = 'fin' + s
  for (let i = 0; i < 3 + rank; i++) {
    const span = 0.46 + 0.092 * i
    const length = 0.94 - i * 0.134 + 0.088 * sin(i * 19.7 + s)
    const segment = (v, w = 0) => {
      const t = sin(v * PI * 0.5)
      const curve = 0.16 * sin(PI * v)
      return [
        s * (0.278 + span * t + curve + w * (0.039 + 0.058 * t)),
        1.661 + 0.34 * sin(v * PI * 1.23) - length * v * v,
        -0.215 - 0.46 * v - curve + 0.031 * cos(13 * v + i),
      ]
    }
    g.cord(
      i % 2 ? horn : ivory,
      path(15, (v) => [...segment(v), 0.038 * (1 - v) + 0.001, 0.56 + 0.42 * v]),
      0.03,
      5,
    )
    g.grid([0x4e273a, 0.03, -1], 6, 9, (u, v) => {
      const end = 0.78 + 0.117 * sin(u * 16 + i)
      const t = v * end
      const [x, y, z] = segment(t, -u)
      return [
        x,
        y - 0.21 * sin(t * PI) * (0.51 * u + 0.3 * sin(u * PI)),
        z + 0.032 * sin(u * PI) * sin(v * 7.3),
        0.37 + 0.51 * v + 0.28 * sin(u * PI),
        ['spine', g.bone, Math.min(1, t * 7)],
      ]
    })
    for (const t of [0.43, 0.68]) {
      const [x, y, z] = segment(t)
      g.oval(t < 0.5 ? rim : horn, x, y, z, 0.026, 0.037, 0.023, 6, 3)
      g.cord(horn, [
        [x, y, z, 0.025, 0.64],
        [x + s * 0.055, y + 0.03, z - 0.014, 0.016],
        [x + s * 0.098, y + 0.083, z - 0.021, 0.001],
      ])
    }
  }
  // An uneven second pair of moving, lower canines.
  g.bone = 'jaw'
  g.cord(ivory, [
    [s * 0.044, 1.821, 0.164, 0.013, 0.4],
    [s * 0.065, 1.84, 0.195, 0.011],
    [s * 0.078, 1.875, 0.212, 0.007],
    [s * 0.072, 1.903 + s * 0.009, 0.214, 0.001],
  ])
  if (rank) curl(g, s, rank, true, rim)
}

function hunter(g, s, rank, rim) {
  // Grouse and raven feathers tied to the cowl, with split vanes on
  // both sides of each pale shaft. Veterans keep a trophy on one side.
  g.bone = 'head'
  const count = rank === 2 ? 8 : rank && s > 0 ? 6 : 0
  for (let i = 0; i < count; i++) {
    const lift = sin(0.23 + i * 0.177)
    const feather = (t, w) => {
      const sweep = 0.337 + 0.15 * cos(i * 0.21)
      return [
        s * (0.172 + t * sweep * (0.62 - 0.24 * lift) + 0.04 * sin(t * PI) + 0.011 * w),
        1.993 + 0.017 * i + lift * sweep * t + 0.056 * w * (1.18 - lift),
        0.021 - sweep * t * (1.14 - lift * 0.57) - 0.051 * w * lift,
      ]
    }
    g.grid(i % 3 ? [0x302a2b, 0.05, -3] : [0xa49174, 0.036, -3], 4, 12, (u, v, j, k) => {
      const w = (u * 2 - 1) * sin(PI * v) ** 0.62 * (k === 7 + (i % 3) ? 0.53 : 1)
      return [...feather(v, w), 0.51 + 0.43 * v + 0.29 * (1 - abs(w)) + 0.19 * cos(v * 27 + s)]
    })
    g.cord(
      horn,
      path(7, (t) => [...feather(t, 0), 0.006 * (1 - t) + 0.0007]),
      0.005,
      3,
    )
  }
  if (count) {
    g.oval(dark, 0.192 * s, 2.017, 0.05, 0.031, 0.066, 0.066, 10, 5)
    g.oval(rim, 0.217 * s, 2.017, 0.05, 0.015, 0.041, 0.041, 9, 5)
  }
  g.bone = 'spine'
  // Teeth on a sagging rawhide cord dip over the chest harness.
  const amulet = (t) => [s * (0.034 + 0.244 * t), 1.454 + 0.204 * t, 0.246 - 0.083 * t * t]
  g.cord(hide, path(8, amulet), 0.009)
  for (let i = 0; i < 5; i++) {
    const [x, y, z] = amulet(0.093 + i * 0.171)
    g.oval(i % 2 ? dark : rim, x, y, z, 0.018, 0.019, 0.019, 6, 3)
    const span = 0.091 + 0.028 * sin(i * 27 + s)
    g.cord(ivory, [
      [x, y, z, 0.013, 0.48],
      [x + s * 0.014, y - span * 0.41, z + 0.009, 0.019],
      [x + s * 0.011, y - span * 0.75, z + 0.02, 0.009],
      [x, y - span, z + 0.019, 0.001],
    ])
  }
}

// A forged bevor with a raised keel and a rolled lip. Recess each breath
// slot between flutes instead of drawing black stripes on the visor.
function bevor(g, s, rank, rim) {
  g.bone = 'head'
  const plate = rank === 2 ? [0x463832, 0.56] : [0x514f50, 0.56]
  const mask = (u, v, d = 0) => {
    const a = u * 1.14
    const crest = 0.032 * (1 - u) ** 7
    const x = 0.21 * sin(a)
    const z = (0.251 + 0.01 * sin(PI * v) + 0.012 * v + crest + d) * cos(a)
    const y = 1.743 + 0.168 * v + 0.059 * u - 0.019 * (1 - u) ** 4 + 0.01 * sin(a * 4)
    return [s * x, y, z, 0.4 + 0.61 * v + 0.18 * cos(15 * a)]
  }
  g.grid([0x0d0a0a, 0.26, -1], 20, 6, (u, v) => mask(u, v, -0.003))
  for (let i = 0; i < 6; i++) {
    const lt = i * 0.164
    const flap = (u, v) => mask(lt + u * (0.128 + 0.018 * v), v, 0.008 * sin(PI * u) + 0.003)
    g.grid(plate, 5, 7, flap)
    g.grid(rim, 5, 1, (u, v) => flap(u, 0.84 + 0.024 * v))
    g.oval(rim, ...flap(0.42, 0.71).slice(0, 3), 0.0055, 0.006, 0.006, 5, 3)
  }
  for (const v of [0.05, 0.91]) {
    g.grid(plate, 20, 2, (u, w) => mask(u, v + 0.093 * (w - 0.5), 0.016 + 0.002 * sin(w * PI)))
    g.grid(rim, 20, 1, (u, w) => mask(u, v + 0.019 * w, 0.019))
  }
  // A hinged nasal guard projects between the cheek plates over the keel.
  g.grid(rank ? rim : steel, 6, 6, (u, v) => [
    s * u * (0.033 - 0.011 * v + 0.016 * sin(PI * v)),
    1.825 + 0.201 * v + 0.035 * u,
    0.316 - 0.103 * v ** 2 - 0.051 * u,
    0.92 - 0.52 * u + 0.17 * cos(8 * u),
  ])
  g.oval(dark, 0.016 * s, 1.926, 0.278, 0.006, 0.007, 0.007, 6, 4)
  g.cord(
    rim,
    [
      [s * 0.009, 1.997, 0.225, 0.009],
      [s * 0.064, 2.025, 0.211, 0.014],
      [s * 0.143, 2.061, 0.158, 0.016],
      [s * 0.169, 2.064, 0.119, 0.012],
      [s * 0.211, 2.053, 0.052, 0.004],
    ],
    0.008,
    6,
  )
}

function ashKnight(g, s, rank, rim) {
  bevor(g, s, rank, rank ? rim : steel)
  if (rank) curl(g, s, rank, false, rim)
  // Layer a scalloped cuirass under the existing gorget. The central keel
  // catches light as the chest twists. Rivets follow the outer crease.
  g.bone = 'spine'
  for (let row = 0; row < 3; row++) {
    const plate = (u, v, offset = 0) => {
      const a = u * 1.28
      const swell = 0.013 * sin(PI * v) + 0.016 * (1 - u) ** 9
      const rad = 0.206 + 0.008 * row + swell + offset
      return [
        s * (rad + 0.048) * sin(a),
        1.167 + 0.076 * row + 0.104 * v + 0.16 * u ** 0.76,
        rad * cos(a),
        0.46 + 0.51 * v + 0.23 * cos(8 * a),
      ]
    }
    g.grid(rank === 2 ? dark : [0x534b47, 0.54], 16, 5, (u, v) => plate(u, v))
    g.grid(rim, 16, 1, (u, v) => plate(u, 0.064 + 0.069 * v, 0.002))
    for (const t of [0.15, 0.63]) g.oval(rim, ...plate(t, 0.31, 0.002).slice(0, 3), 0.009, 0.009, 0.01, 6, 3)
  }
  if (!rank) return
  // Heavy leather tabs around the upper arm, with tapered reinforcing lames.
  g.bone = 'arm' + s
  for (let j = 0; j < 8; j++) {
    const a = -0.41 + 0.467 * j
    const flap = (u, v, d = 0) => {
      const w = 2 * u - 1
      const angle = a + 0.255 * w * (1 - v ** 9 * 0.58)
      const r = 0.159 + 0.034 * v + 0.018 * sin(v * PI) + d
      return [
        s * (0.328 + r * sin(angle)),
        1.628 - (0.229 + 0.03 * sin(j * 3)) * v + w * w * v * 0.02,
        r * cos(angle),
        0.43 + v * 0.71 - abs(w) * 0.13,
      ]
    }
    g.grid(hide, 4, 4, (u, v) => flap(u, v))
    g.grid(j % 2 ? dark : rim, 3, 5, (u, v) => flap(0.22 + 0.56 * u, v * 0.94, 0.007))
    g.oval(rim, ...flap(0.5, 0.82, 0.01).slice(0, 3), 0.011, 0.011, 0.011, 6, 3)
  }
}

export function warband(g, kind, rank) {
  const rim = rank === 2 ? gilt : rank === 1 ? steel : dark
  for (const s of [-1, 1]) {
    if (kind === 'wraith') revenant(g, s, rank, rim)
    if (kind === 'archer') hunter(g, s, rank, rim)
    if (kind === 'knight') ashKnight(g, s, rank, rim)
  }
}
