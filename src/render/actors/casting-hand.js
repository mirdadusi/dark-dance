import { MathUtils } from 'three'

const { smoothstep, clamp } = MathUtils
const { sin, PI } = Math
const fingers = ['forefinger', 'middle', 'ring', 'little']
export const castingJoints = [...fingers, 'thumb']
const palmX = -0.346
const zOf = (i) => 0.137 - 0.028 * i

// Only mages pay for the five additional hinges. Their slots follow all
// existing bone indices so the ordinary garment, hair and portrait meshes
// can use either skeleton without mutating their shared attribute buffers.
export function rigHand(joint) {
  for (let i = 0; i < 4; i++) joint(fingers[i], 'digits-1', palmX, 0.902, zOf(i) + 0.004 * (1.5 - i))
  joint('thumb', 'hand-1', palmX + 0.017, 0.987, 0.129)
}

export function castingHand(g, hide, metal, trim) {
  g.bone = 'digits-1'
  for (let i = 0; i < 4; i++) {
    const z = zOf(i),
      name = fingers[i]
    const len = [0.099, 0.108, 0.099, 0.083][i]
    const tip = 0.94 - len
    const spread = (1.5 - i) * 0.012
    const joint = ['digits-1', name, 0.47]
    const x = palmX
    g.cord(
      hide,
      [
        [x, 0.947, z, 0.015, 0.6, 'digits-1'],
        [x - 0.005, 0.92, z + spread * 0.18, 0.015],
        [x - 0.008, 0.903, z + spread * 0.36, 0.016, 0.78, joint],
        [x - 0.006, 0.89, z + spread * 0.54, 0.013, 1, name],
        [x + 0.001, tip + 0.016, z + spread, 0.013, 1, name],
        [x + 0.005, tip + 0.005, z + spread, 0.011, 1, name],
        [x + 0.006, tip, z + spread, 0.003, 0.6, name],
      ],
      0.012,
      5,
    )
    g.oval(metal, x - 0.012, 0.926, z, 0.01, 0.021, 0.014, 5, 3)
    g.bone = name
    g.oval(i === 2 ? trim : metal, x - 0.013, 0.884, z + spread * 0.7, 0.009, 0.014, 0.012, 4, 3)
    if (i === 2) g.oval([0x68b7c1, 0.14, 1.39], x - 0.022, 0.885, z, 0.005, 0.006, 0.007, 4, 3)
    g.bone = 'digits-1'
  }
  g.bone = 'thumb'
  g.cord(
    hide,
    [
      [palmX + 0.014, 0.997, 0.117, 0.026, 0.55, 'hand-1'],
      [palmX + 0.031, 0.979, 0.152, 0.025],
      [palmX + 0.055, 0.944, 0.169, 0.02],
      [palmX + 0.077, 0.928, 0.167, 0.017],
      [palmX + 0.086, 0.92, 0.162, 0.003],
    ],
    0.018,
    6,
  )
  g.oval(metal, palmX + 0.058, 0.947, 0.184, 0.015, 0.021, 0.008, 5, 3, 0.44)
}

// A short squeeze precedes release. Open each finger from the index
// outwards, closing the little finger first as the palm drops.
export function castPhrase(b) {
  const joints = fingers.map((name) => b[name])
  return (p, speed, fall) => {
    const t = 1 - clamp(p.dead ? 0 : p.cast ?? 0, 0, 1)
    const live = 1 - fall
    const arc = p.spell === 2 || p.spell === 4
    const squeeze = smoothstep(t, 0, 0.14) * (1 - smoothstep(t, 0.14, 0.32))
    const release = smoothstep(t, 0.12, 0.36) * (1 - smoothstep(t, 0.52, 0.94))
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.021
      const finger = joints[i]
      const spread =
        smoothstep(t, 0.139 + delay, 0.302 + delay) * (1 - smoothstep(t, 0.56 - delay, 0.98 - delay))
      const reach = spread * live * (arc || i < 2 ? 1 : i === 2 ? 0.37 : 0.11)
      const flex = 0.39 + 0.114 * i + speed * 0.28 + 0.31 * squeeze
      finger.rotation.set(
        (i - 1.5) * (0.037 + 0.16 * reach),
        0.097 * reach * (i - 1.5),
        flex * (1 - reach) - 0.19 * reach + 0.21 * fall,
      )
    }
    b.thumb.rotation.set(
      b.thumb.rotation.x,
      (-0.31 * release + 0.19 * sin(PI * release)) * live,
      (0.51 * release - 0.246 - 0.22 * squeeze) * live,
    )
  }
}
