import { marketHouses, stalls, villageLamps } from '../../world/plan.js'
import { stream } from '../../world/grove.js'

const { sin, cos, PI } = Math,
  turn = PI * 2
const oak = 0xb4805a,
  dark = 0x69432b,
  gold = 0xe6a447,
  iron = 0x443832
const ochre = 0xff9337,
  cream = 0xf5ddb7

export function lantern(b, x, y, z, glow = false) {
  const { drum, box, light } = b
  drum('glow', 0xff832a, x, y, z, 0.135, 0.11, 0.34, 6)
  drum('metal', iron, x, y + 0.23, z, 0.07, 0.224, 0.16, 6)
  drum('metal', iron, x, y - 0.22, z, 0.17, 0.078, 0.1, 6)
  for (const a of [-1, 1])
    for (const d of [-1, 1]) box('metal', iron, x + 0.096 * a, y, z + 0.09 * d, 0.024, 0.38, 0.024)
  if (glow) light(x, y, z, ochre, 17, 2.1)
}

export function barrel(b, x, z, h = 1, y = 0.1) {
  const { drum } = b
  const r = h * 0.37
  drum('wood', oak, x, y + h * 0.24, z, r * 1.1, r, 0.5 * h)
  drum('wood', oak, x, y + h * 0.74, z, r, r * 1.1, 0.5 * h)
  for (const k of [0.085, 0.29, 0.71, 0.925]) {
    const w = r * (1.145 - 0.23 * Math.abs(k - 0.5))
    drum('metal', iron, x, y + k * h, z, w, w, 0.053 * h)
  }
  drum('wood', dark, x, y + 1.01 * h, z, r * 0.95, r * 0.95, 0.05 * h)
}

function house(b, [x, z, w, d, stories], idx, town) {
  b.footprint(x, z, w, d)
  const { box, beam, drum, face, sphere } = b
  const plaster = town ? [0xadb5bc, 0xc0ad96, 0xabbbb7][idx % 3] : [0xdebd8c, 0xe9c99e, 0xc49668][idx % 3]
  const slate = town ? 0x7d99a7 : [0xd59172, 0x928ba3, 0xba876f][idx % 3]
  const hw = w / 2,
    hd = d / 2,
    eaves = 0.44 + 2.55 * stories
  const peak = eaves + hw * 0.91
  const wall = (dx, y, dz, width, h, depth, c = dark) => box('wood', c, x + dx, y, z + dz, width, h, depth)
  box('stone', 0xb6afa4, x, 0.23, z, w + 0.14, 0.97, d + 0.14)
  box('plaster', plaster, x, eaves * 0.5 + 0.27, z, w, eaves - 0.54, d)
  const window = (X, Y, Z, side = false, lit = true) => {
    const part = (type, col, u, v, k, W, H, D) =>
      box(type, col, X + (side ? k : u), Y + v, Z + (side ? u : k), side ? D : W, H, side ? W : D)
    part('wood', dark, 0, 0, 0, 1.08, 1.31, 0.16)
    part(lit ? 'glow' : 'dark', lit ? 0xff8a25 : 0x151f26, 0, 0, 0, 0.91, 1.12, 0.185)
    for (const a of [-1, 1]) part('wood', dark, a * 0.152, 0, 0, 0.055, 1.13, 0.205)
    part('wood', dark, 0, 0.13, 0, 1.02, 0.067, 0.21)
    part('wood', oak, 0, -0.685, 0, 1.3, 0.118, 0.414)
    for (const a of [-1, 1]) {
      part('wood', oak, a * 0.74, 0, 0, 0.29, 1.09, 0.127)
      for (const v of [-0.35, 0.35]) part('metal', iron, a * 0.74, v, 0, 0.32, 0.053, 0.164)
    }
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) wall(s * hw, eaves * 0.5, k * hd, 0.28, eaves + 0.34, 0.28)
    for (let i = 0; i < stories; i++) {
      const y = 0.67 + 2.55 * i
      wall(0, y, s * hd, w + 0.4, 0.22, 0.33)
      wall(s * hw, y, 0, 0.33, 0.22, d + 0.4)
      for (const k of [-1, 1]) {
        wall(k * hw * 0.35, y + 1.16, s * hd, 0.17, 2.41, 0.2)
        window(x + k * hw * 0.663, y + 1.12, z + s * hd, false, (i + idx + k + s) % 4 !== 0)
        window(x + s * hw, y + 1.12, z + k * hd * 0.52, true, (i + idx + k) % 3 !== 0)
        beam('wood', dark, x + k * hw, y + 0.95, z + s * hd, x + k * (hw - 0.78), y, z + s * hd, 0.126, 0.159)
      }
      wall(s * hw, y + 1.14, 0, 0.2, 2.43, 0.17)
      if (i) window(x, y + 1.13, z + s * hd, false, idx % 3 !== 0)
    }
    const front = z + s * hd
    face('plaster', plaster, [
      [x - hw, eaves, front],
      [x + hw, eaves, front],
      [x, peak, front],
    ])
    wall(0, eaves, s * hd, w + 0.55, 0.27, 0.39)
    wall(s * hw, eaves, 0, 0.34, 0.23, d + 0.52)
    wall(0, (peak + eaves) / 2, s * hd, 0.22, peak - eaves, 0.23)
    for (const k of [-1, 1]) {
      beam('wood', dark, x + k * hw, eaves, front, x, peak, front, 0.21)
      beam('wood', dark, x + k * hw * 0.79, eaves, front, x, eaves + 1.41, front, 0.16)
      wall(k * hw * 0.53, eaves + 0.53, s * hd, 0.12, 1.38, 0.19)
    }
    const angle = Math.atan(0.91)
    box(
      'roof',
      slate,
      x + s * (hw + 0.43) * 0.5,
      peak - (hw + 0.43) * 0.455 + 0.117,
      z,
      (hw + 0.58) / cos(angle),
      0.21,
      d + 1.14,
      0,
      -s * angle,
    )
    for (const k of [-1, 1])
      beam(
        'wood',
        oak,
        x + s * (hw + 0.55),
        eaves - 0.39,
        z + k * (hd + 0.57),
        x,
        peak + 0.19,
        z + k * (hd + 0.57),
        0.22,
        0.19,
      )
    wall(s * (hw + 0.51), eaves - 0.37, 0, 0.23, 0.22, d + 1.35)
    wall(0, 1.37, s * hd, 1.65, 2.46, 0.25)
    wall(0, 1.34, s * (hd + 0.085), 1.31, 2.09, 0.17, oak)
    for (const y of [0.64, 1.91]) box('metal', iron, x, y, z + s * (hd + 0.194), 1.27, 0.086, 0.055)
    sphere('metal', gold, x + 0.38, 1.19, z + s * (hd + 0.253), 0.087)
    box('stone', 0xb8aa98, x, 0.18, z + s * (hd + 0.43), 1.94, 0.26, 0.84)
  }
  wall(0, peak + 0.26, 0, 0.33, 0.28, d + 1.39)
  const a = x - hw * 0.47,
    c = z - 0.32
  box('stone', 0xaf9e87, a, peak - 0.43, c, 0.75, 2.69, 0.87)
  for (const v of [0.69, 1.01]) box('stone', 0xd1b091, a, peak + v, c, 0.88, 0.17, 1.02)
  drum('dark', 0x201c1a, a, peak + 1.11, c, 0.323, 0.32, 0.05, 8)
  lantern(b, x + 1.01, 2.02, z + hd + 0.27)
  // The casks by each door are destructible, batched separately from the facade.
}

function stall(b, [x, z, w, d], idx, town) {
  b.footprint(x, z, w, d)
  const { box, drum, beam, sphere, face } = b,
    rand = stream(6277 + idx * 1211)
  const stripe = (town ? [0x136b67, 0x73518d, 0x326999] : [0xa42926, 0x38596b, 0xbe7126])[idx]
  const front = z + d * 0.5
  for (const s of [-1, 1]) {
    const X = x + s * (w / 2 - 0.09)
    box('wood', dark, X, 1.57, z - d * 0.5, 0.135, 3.21, 0.135)
    box('wood', oak, X, 1.36, front, 0.149, 2.78, 0.149)
    beam('wood', oak, X, 2.59, front + 0.23, X, 3.08, z - d * 0.59, 0.145)
    box('wood', oak, X, 0.64, z, 0.125, 1.04, d)
    drum('metal', gold, X, 2.84, front, 0.02, 0.119, 0.29, 8)
  }
  box('wood', oak, x, 1.11, z - d * 0.4, w, 1.95, 0.16)
  box('wood', dark, x, 0.58, front - 0.22, w, 1.04, 0.47)
  box('wood', oak, x, 1.05, front - 0.34, w + 0.18, 0.155, 0.98)
  box('wood', oak, x, 1.61, z - 0.52, w, 0.124, 0.58)
  box('wood', dark, x, 2.59, front, w + 0.3, 0.154, 0.167)
  for (let i = 0; i < 11; i++) {
    const u = (w + 0.42) / 11,
      px = x + (i - 5) * u,
      color = i % 2 ? cream : stripe
    box('cloth', color, px, 2.97, z - 0.04, u + 0.008, 0.08, d + 1.04, 0, 0, 0.215)
    box('cloth', color, px, 2.46, front + 0.4, u + 0.008, 0.28, 0.066)
    face('cloth', color, [
      [px - u * 0.5, 2.36, front + 0.423],
      [px + u * 0.5, 2.36, front + 0.423],
      [px, 2.12, front + 0.423],
    ])
  }
  for (let i = 0; i < 3; i++) {
    const X = x + (i - 1) * w * 0.26
    box('wood', oak, X, 1.18, front - 0.29, 0.94, 0.18, 0.71)
    const col = [0xc43524, 0x93a542, 0xffb042, 0x9959ba, 0x338c7d][i + idx]
    for (let k = 0; k < 11; k++) {
      const px = X + (rand() - 0.5) * 0.705,
        pz = front - 0.3 + (rand() - 0.5) * 0.57
      sphere('dark', col, px, 1.33 + rand() * 0.094, pz, 0.115, 0.104 + idx * 0.029, 0.11)
    }
  }
  for (let i = 0; i < 11; i++) {
    const X = x + (i - 5) * 0.288
    const col = [0x3e9596, 0xb4502e, 0xb49b58, 0x315676][Math.floor(rand() * 4)]
    const h = 0.13 + rand() * 0.19
    drum('metal', col, X, 1.67 + h * 0.5, z - 0.53, 0.081, 0.105, h, 7)
    drum('metal', col, X, 1.74 + h, z - 0.53, 0.048, 0.077, 0.156, 7)
  }
  for (const k of [-1, 1]) lantern(b, x + k * (w * 0.5 - 0.24), 2.02, front + 0.27, k === 1)
  barrel(b, x + w / 2 - 0.27, z + 0.9, 0.64)
}

export function* buildVillage(b, i) {
  const { box, beam, drum, face } = b
  for (const [k, spec] of marketHouses[i].entries()) {
    house(b, spec, k, i)
    yield
  }
  for (const [k, spec] of stalls.entries()) {
    stall(b, spec, k, i)
    yield
  }
  for (const [x, z] of villageLamps) {
    b.footprint(x, z, 0.44, 0.44)
    drum('stone', 0xb5a089, x, 0.23, z, 0.31, 0.38, 0.44, 8)
    box('wood', dark, x, 1.52, z, 0.155, 2.81, 0.155)
    box('wood', oak, x, 2.87, z, 0.18, 0.15, 1.23)
    beam('wood', dark, x, 2.26, z, x, 2.85, z + 0.47, 0.08)
    lantern(b, x, 2.54, z + 0.47, true)
  }
  const X = 4.4,
    Z = 6.38
  b.footprint(X, Z, 2.1, 2.1)
  drum('dark', 0x10141b, X, 0.31, Z, 0.98, 0.98, 0.52, 16)
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 15; k++) {
      const a = (turn * (k + row * 0.5)) / 15
      box('stone', 0xc8b591, X + sin(a), 0.21 + row * 0.27, Z + cos(a), 0.414, 0.263, 0.26, a)
    }
  for (const k of [-1, 1]) box('wood', oak, X + k, 1.48, Z, 0.154, 1.36, 0.18)
  box('wood', oak, X, 2.12, Z, 2.39, 0.14, 0.165)
  box('wood', dark, X, 1.58, Z, 0.035, 1.04, 0.035)
  drum('metal', 0x654b31, X, 0.89, Z, 0.239, 0.18, 0.33, 9)
  b.footprint()
  for (const [x, z] of [
    [-7.73, -3.48],
    [7.3, -1.3],
  ])
    box('wood', dark, x, 3.52, z, 0.103, 1.51, 0.103)
  // Suspended festival pennants, draped across the square.
  for (let j = 0; j < 20; j++) {
    const p = (t) => [-7.73 + 15.03 * t, 4.1 - 0.53 * sin(t * PI), -3.48 + 2.18 * t]
    const [x, y, z] = p(j / 20),
      [u, v, w] = p((j + 1) / 20)
    beam('wood', dark, x, y, z, u, v, w, 0.032)
    face('cloth', j % 3 === 0 ? cream : i ? 0x218777 : 0xb83324, [
      [x, y, z],
      [u, v, w],
      [(x + u) / 2, y - 0.51, (z + w) / 2],
    ])
  }
  return b.finish()
}
