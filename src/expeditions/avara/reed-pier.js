import { barge } from '../mireth/mireth-plan.js'
import { AVARA } from './avara-plan.js'
import { avaraHeight } from './avara-terrain.js'

// A pair of lit willow arches marks the jetty below the upper sail market.
// The gangway stays flat and clear through the interaction circle.
export function reedPier(piece) {
  const x = barge.x - AVARA,
    y = avaraHeight(barge.x, barge.z)
  const bronze = 0xcd9756,
    oak = 0x594335,
    reed = 0x849f62,
    lamp = 0x82ffca
  piece(
    (b) => {
      for (let i = 0; i < 15; i++)
        b.box('wood', i % 2 ? oak : 0x735446, 0, y + 0.045, (i - 7) * 0.4, 4.6, 0.09, 0.38)
      for (const s of [-1, 1]) {
        for (const z of [-2.7, 2.7]) {
          b.drum('wood', oak, s * 2.15, y + 1.5, z, 0.1, 0.17, 3, 10)
          for (const h of [0.48, 2.3, 2.8]) b.drum('metal', bronze, s * 2.15, y + h, z, 0.19, 0.19, 0.11, 10)
          for (let j = 0; j < 5; j++) {
            const u = j / 5,
              v = (j + 1) / 5
            b.beam(
              'wood',
              reed,
              s * 2.15 * (1 - u),
              y + 3 + 2 * u - u * u,
              z,
              s * 2.15 * (1 - v),
              y + 3 + 2 * v - v * v,
              z,
              0.14,
            )
          }
          b.drum('metal', bronze, s * 2.15, y + 3.44, z, 0.38, 0.12, 0.62, 8)
          b.drum('glow', lamp, s * 2.15, y + 3.97, z, 0.16, 0.3, 0.58, 8)
          b.light(s * 2.15, y + 3.97, z, lamp, 8, 2)
        }
        b.beam('wood', oak, s * 2.15, y + 0.88, -2.7, s * 2.15, y + 0.88, 2.7, 0.1)
      }
    },
    x,
    barge.z,
  )
  const branch = piece(
    (b) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 8; i++) {
          const a = 0.27 * i + 0.14
          b.beam(
            'wood',
            reed,
            s * 0.34 * i * 0.5,
            0.31 * i,
            0,
            s * (0.42 + 0.3 * i),
            0.32 * i + Math.cos(a),
            0.04,
            0.21,
          )
        }
      b.drum('metal', bronze, 0, 1.28, 0, 0.06, 0.12, 2.52, 9)
    },
    x,
    barge.z,
  )
  branch.position.y = y + 4.1
  return (t) => {
    branch.rotation.z = 0.1 * Math.sin(t * 0.84)
    branch.rotation.y = 0.27 * Math.sin(t * 0.62)
  }
}
