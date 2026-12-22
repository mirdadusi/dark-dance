import { chart, rail } from './othrys-plan.js'
const brass = 0xb78348,
  iron = 0x453e43,
  light = 0xffbd62
const full = Math.PI * 2
function dial(b, radius, teeth) {
  const rim = (a) => [Math.cos(a) * radius, Math.sin(a) * radius]
  for (let i = 0; i < teeth; i++) {
    const a = (full * i) / teeth,
      [x, y] = rim(a),
      [u, v] = rim(a + full / teeth)
    b.beam('metal', brass, x, y, 0, u, v, 0, 0.052)
    if (i % 3 === 0) b.beam('metal', iron, 0, 0, 0, x, y, 0, 0.046)
    b.box(i % 3 ? 'metal' : 'glow', i % 3 ? brass : light, x, y, 0, 0.085, 0.085, 0.11)
  }
  b.box('glow', light, 0, 0, 0, 0.19, 0.19, 0.15)
}

// Open, overhead traction gear leaves both walks and the centre lane
// unobstructed. Small rail heads sit flush with the Yewbridge planks.
export function railway(piece, height) {
  const y = height(rail.x, rail.z)
  const platform = piece(
    (b) => {
      for (let i = -12; i <= 12; i++)
        b.box('wood', i % 2 ? 0x735147 : 0x664337, 0, y + 0.021, i * 0.47, 3.8, 0.046, 0.33)
      for (const s of [-1, 1]) {
        b.box('metal', iron, s * 1.08, y + 0.059, 0, 0.114, 0.09, 12)
        b.box('metal', brass, s * 1.08, y + 0.111, 0, 0.1, 0.02, 12)
        for (const z of [-3.6, 3.6]) {
          b.drum('metal', iron, s * 3.48, y + 2.42, z, 0.133, 0.175, 4.84)
          for (const h of [0.3, 1.3, 3.65, 4.65]) b.drum('metal', brass, s * 3.48, y + h, z, 0.23, 0.23, 0.14)
          b.beam('metal', brass, s * 3.48, y + 3.46, z, s * 1.85, y + 4.8, z, 0.097)
          b.beam('metal', iron, 0, y + 4.8, z, s * 3.61, y + 4.8, z, 0.18)
          b.drum('glow', light, s * 3.48, y + 5.06, z, 0.13, 0.24, 0.68, 8)
        }
        b.box('metal', iron, s * 3.48, y + 4.78, 0, 0.21, 0.25, 7.53)
        b.beam('metal', iron, s * 0.08, y + 5, -3.6, s * 3.48, y + 4.8, -3.6, 0.1)
      }
    },
    0,
    rail.z,
  )
  const clock = piece((b) => dial(b, 1.14, 24), 0, rail.z - 3.6)
  clock.position.y = y + 4.8
  return { platform, clock }
}

export function originalChart(piece, height) {
  const y = height(chart.x, chart.z)
  const plate = piece(
    (b) => {
      b.drum('metal', iron, 0, y + 0.06, 0, 1.86, 1.91, 0.12, 32)
      for (let j = 0; j < 24; j++) {
        const a = (full * j) / 24
        b.beam(
          'metal',
          brass,
          Math.sin(a) * 1.66,
          y + 0.13,
          Math.cos(a) * 1.66,
          Math.sin(a) * 1.85,
          y + 0.13,
          Math.cos(a) * 1.85,
          0.048,
        )
      }
      for (const s of [-1, 1]) {
        b.drum('metal', brass, s * 1.49, y + 1.33, -1.62, 0.06, 0.12, 2.66)
        b.drum('glow', 0xffd77e, s * 1.49, y + 2.68, -1.62, 0.069, 0.17, 0.34)
      }
      b.beam('metal', brass, -1.49, y + 1.82, -1.62, 1.49, y + 1.82, -1.62, 0.078)
    },
    0,
    chart.z,
  )
  const disc = piece((b) => dial(b, 1.19, 24), 0, chart.z - 1.62)
  disc.position.y = y + 1.82
  return (p, time) => {
    plate.visible = disc.visible = p.othrysQuest >= 7 && Math.abs(p.z - chart.z) < 109
    disc.rotation.z = p.othrysQuest === 8 ? 0 : 0.19 * Math.cos(time * 0.69)
  }
}
