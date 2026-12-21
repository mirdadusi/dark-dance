import { stream } from '../../render/world/grove.js'
import { hulks } from './eirn-obstacles.js'
import { tideLevel } from './eirn-plan.js'

const { PI, sin, cos } = Math
const oak = 0x7d543a,
  pitch = 0x382820,
  brass = 0xbc8f49,
  hemp = 0xb69b77
const sides = [-1, 1]

// Sag hawsers between their two fastening points. A different amount of
// slack on each one makes the silhouette read even against the overcast sky.
export function rope(b, from, to, sag, width = 0.042, steps = 7) {
  let prev = from
  for (let i = 1; i <= steps; i++) {
    const u = i / steps
    const next = from.map((a, j) => a + (to[j] - a) * u)
    next[1] -= 4 * u * (1 - u) * sag
    b.beam('wood', hemp, ...prev, ...next, width)
    prev = next
  }
}

function vessel(b, length, width, id) {
  const rand = stream(id + 24109)
  const ferry = id < 0,
    flagship = id === 4
  const sailColor = ferry ? 0xb46135 : [0xc1bba6, 0x684039, 0xad6e46, 0x466354, 0x227076][id]
  const { beam, box, drum, face, pipe } = b
  const len = length * 0.5,
    radius = width * 0.5
  const freeboard = width * 0.55
  const sheer = (u) => freeboard * (0.64 + 0.35 * u * u)
  const breadth = (u) => radius * Math.pow(Math.max(0.02, 1 - u * u), 0.58) * (1 + u * 0.14)
  const line = (u, v, s) => [
    s * breadth(u) * (0.67 + v * 0.33),
    sheer(u) - freeboard * 1.35 * (1 - v),
    u * len,
  ]
  for (const s of sides) {
    for (let i = 0; i < 16; i++) {
      const u = i / 8 - 1,
        v = u + 0.125
      if (s === 1 && (ferry || flagship || i % 4 !== 2)) {
        const height = ferry ? 0.69 : 0.79
        face('wood', 0x70462c, [
          line(u, height, -1),
          line(v, height, -1),
          line(v, height, 1),
          line(u, height, 1),
        ])
      }
      // The broken planks follow the narrowing hull all the way to the keel.
      for (let j = 0; j < 6; j++) {
        if (!ferry && i > 2 && i < 11 && j > 2 && rand() < 0.15) continue
        const a = line(u, j / 6, s),
          c = line(u, (j + 1) / 6, s),
          d = line(v, (j + 1) / 6, s),
          e = line(v, j / 6, s)
        face('wood', j === 4 ? sailColor : rand() > 0.42 ? oak : 0x72442c, [a, c, d, e])
        beam('wood', j === 4 ? brass : pitch, ...c, ...d, j === 4 ? 0.084 : 0.039)
      }
      beam('wood', pitch, ...line(u, 0.12, s), ...line(u, 1.08, s), 0.18)
      if (i < 11 || ferry || rand() < 0.52) beam('wood', brass, ...line(u, 1, s), ...line(v, 1, s), 0.136)
      if ((i % 3 === 0 && i !== 0) || ferry)
        beam('wood', oak, ...line(u, 0.84, 1), ...line(u, 0.84, -1), 0.18, 0.25)
      if (flagship && i % 2 === 1 && i > 1 && i < 14) {
        const [x, y, z] = line(u, 0.64, s)
        box('metal', pitch, x, y, z, 0.22, 0.52, 0.52)
        pipe('metal', 0x342c28, x, y, z, x + s * 0.47, y, z, 0.158)
      }
    }
    beam('wood', oak, ...line(-1, 0.03, s), 0, sheer(-1) + 1, -len - 0.49, 0.26)
    beam('wood', oak, ...line(1, 0.03, s), 0, sheer(1) + 0.52, len + 0.42, 0.29)
  }
  const mast = (z, h, w, lean) => {
    const tip = h + freeboard
    const point = (v) => [lean * v, freeboard + h * v, z + 0.58 * v]
    pipe('wood', oak, 0, -0.8, z, ...point(1), 0.15)
    for (const v of [0.05, 0.34, 0.73, 0.77, 0.94])
      pipe('metal', brass, ...point(v), ...point(v + 0.018), 0.18)
    const [ex, ey, ez] = point(0.77)
    const yard = (u) => [ex + w * u, ey - 0.35 * u, ez - 0.64 * u]
    pipe('wood', pitch, ...yard(-1.06), ...yard(1.06), 0.092)
    for (const s of sides) {
      rope(b, point(1), yard(s), 0.08)
      rope(b, point(0.94), line(s * 0.88, 1, s), 0.32 + rand())
      if (!ferry) rope(b, yard(s), line(-s * 0.5, 1, s), 0.4)
      // Shrouds and ratlines.
      const base = z / len
      for (const delta of [-0.12, 0.12]) rope(b, point(0.73), line(base + delta, 1, s), 0.01, 0.04, 1)
      for (let k = 1; k < h * 1.1; k++) {
        const [tx, ty, tz] = point(0.73)
        const r = k / (h * 1.4)
        const a = (u) => line(base + u, 1, s).map((v, j) => v + ([tx, ty, tz][j] - v) * r)
        beam('wood', hemp, ...a(-0.12), ...a(0.12), 0.026)
      }
    }
    // A row of torn canvas strips bowed under the wind. Keep the edges
    // welded, then taper individual strips below the last intact seam.
    const drop = h * 0.48
    const cloth = (u, v) => {
      const [x, y, z] = yard(u)
      return [x + v * lean * 0.29, y - v * drop, z + v * 0.9 + sin(v * PI) * w * (0.18 + 0.04 * cos(27 * u))]
    }
    for (let k = 0; k < 19; k++) {
      const u = (k / 19) * 2 - 1,
        v = u + 2 / 19
      const length = ferry ? 1 : 0.15 + rand() ** 1.5 * 0.85
      for (let j = 0; j < 4; j++) {
        if (!ferry && j > 0 && j * 0.25 > length) break
        const bottom = ferry ? (j + 1) * 0.25 : Math.min(length, (j + 1) * 0.25)
        face('cloth', sailColor, [cloth(u, j * 0.25), cloth(v, j * 0.25), cloth(v, bottom), cloth(u, bottom)])
      }
    }
    face('cloth', 0x873829, [
      [lean, tip, z + 0.58],
      [lean, tip - 0.6, z + 0.58],
      [lean + 2, tip - 0.5, z + 0.42],
    ])
    if (flagship) {
      const [x, y, zz] = point(0.86)
      drum('wood', oak, x, y, zz, 0.91, 0.47, 0.44)
      drum('metal', brass, x, y + 0.24, zz, 0.92, 0.92, 0.09)
    }
  }
  mast(0, width * (flagship ? 2.54 : 1.88), width * 0.77, ferry ? 0 : 0.53)
  if (flagship || id === 1) mast(len * 0.55, width * 1.63, width * 0.55, -0.58)
  const prow = [0, freeboard + 1.49, -len - 2.37]
  beam('wood', oak, 0, freeboard * 0.66, -len * 0.52, ...prow, 0.23)
  if (!ferry) rope(b, prow, [0.43, width * 1.73, 0], 0.72)
  if (flagship || ferry) {
    for (const s of sides) {
      const x = s * radius * 0.48,
        z = len * 0.67,
        y = freeboard * 1.09
      beam('wood', oak, x, y - 1.6, z, x, y + 0.35, z, 0.12)
      drum('glow', 0xffaf3f, x, y, z, 0.13, 0.14, 0.34)
    }
  }
}

export function fleet(piece) {
  const ships = hulks.map(({ x, z, length, width, yaw }, i) => {
    const { group } = piece(x, z, (b) => vessel(b, length, width, i))
    group.rotation.order = 'YXZ'
    group.rotation.set(i % 2 ? -0.097 : 0.126, yaw, [0.48, -0.76, 0.51, -1.07, -0.76][i])
    group.position.y = i === 3 ? -0.53 : 0.27
    return group
  })
  const flagship = ships[4]
  const { group: ferry } = piece(0, 68, (b) => vessel(b, 9.5, 2.7, -1))
  ferry.rotation.y = 1.28
  let raised
  return (time, t, state, dt) => {
    const mask = state?.mask ?? 0
    const goal = ((mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1)) / 3
    raised = raised === undefined ? goal : raised + (goal - raised) * (1 - Math.exp(-dt * 1.45))
    flagship.rotation.z = -0.76 + 0.74 * raised
    flagship.position.y = -1.24 + 2.03 * raised
    ferry.position.y = tideLevel(time) + 0.12 * sin(1.39 * t)
    ferry.rotation.z = sin(t * 0.91) * 0.08
    ferry.rotation.x = sin(t * 1.22) * 0.039
  }
}

// Both ends of the Selka crossing use one sailing cutter rig.
export function riverCutter(b) {
  vessel(b, 12, 3.7, -1)
}
