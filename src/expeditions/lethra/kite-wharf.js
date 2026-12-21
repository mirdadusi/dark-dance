import { ferry } from '../avara/avara-plan.js'
import { LETHRA } from './lethra-plan.js'
import { lethraHeight } from './lethra-terrain.js'
import { gold, bronze, ivory, jade, night } from './lethra-instruments.js'

// A low boarding cradle and a high double kite, visible above the domes
// from the south approach. Leave both sides of the brass meridian clear.
export function kiteWharf(piece) {
  const x = ferry.x - LETHRA,
    y = lethraHeight(ferry.x, ferry.z)
  const fixed = piece(
    (b) => {
      b.box('wood', 0x835539, 0, y + 0.045, 0, 4.35, 0.1, 6.6)
      for (const s of [-1, 1]) {
        for (const z of [-2.9, 2.9]) {
          b.drum('metal', bronze, s * 1.94, y + 0.62, z, 0.12, 0.19, 1.24, 10)
          b.drum('metal', gold, s * 1.94, y + 1.24, z, 0.19, 0.19, 0.12, 10)
          b.pipe('wood', night, s * 1.94, y + 1.25, z, s * 4.7, y + 6.9, z * 0.56, 0.04)
        }
        b.beam('wood', night, s * 1.94, y + 0.92, -2.9, s * 1.94, y + 0.92, 2.9, 0.13)
        b.beam('metal', gold, s * 1.94, y + 0.97, -2.9, s * 1.94, y + 0.97, 2.9, 0.068)
      }
    },
    x,
    ferry.z,
  )
  const kite = piece(
    (b) => {
      for (const s of [-1, 1]) {
        for (const rail of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            const point = (k, v) => {
              const t = k / 6
              return [
                s * (0.12 + t * 7.7),
                v * 2.7 * (1 - 0.69 * t) + 1.2 * Math.sin(Math.PI * t) + 0.18 * rail,
                rail * 1.52 - t * 2 + v * 0.49,
              ]
            }
            const a = point(i, 0),
              d = point(i, 1),
              e = point(i + 1, 1),
              f = point(i + 1, 0)
            b.face('banner', i === 1 || i === 4 ? 0xb35a34 : rail < 0 ? jade : ivory, [a, d, e, f])
            b.beam('metal', gold, ...d, ...e, 0.052)
            b.beam('wood', night, ...a, ...f, 0.068)
            b.pipe('wood', bronze, ...a, ...d, 0.047)
          }
        }
        for (const z of [-1.52, 1.52]) b.beam('wood', night, 0, 0, z, s * 6.9, 0.4, z - 1.81, 0.073)
      }
      b.beam('metal', bronze, 0, 0, -1.52, 0, 0, 1.52, 0.17)
    },
    x,
    ferry.z,
  )
  kite.position.y = y + 6.32
  return {
    fixed,
    kite,
    tick(time) {
      kite.rotation.z = 0.064 * Math.sin(0.82 * time)
      kite.position.y = y + 6.32 + 0.19 * Math.sin(1.46 * time)
    },
  }
}
