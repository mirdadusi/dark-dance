import { MathUtils } from 'three'

const { damp, smoothstep, clamp } = MathUtils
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

// The little finger starts closing first. Force moves up from the pelvis,
// through the shoulder, then out to the free hand. The wrist keeps rotating
// after the leading fingertip has reached its mark.
export function castPhrase(b) {
  const joints = fingers.map((name) => b[name])
  const open = new Float32Array(4)
  const palm = b['hand-1'],
    leading = b['arm-1']
  let drive = 0,
    elbow = 0,
    release = 0
  return (dt, p, speed, fall) => {
    const cast = clamp(p.cast ?? 0, 0, 1)
    const t = 1 - cast,
      live = 1 - fall
    const nova = p.spell === 2,
      step = p.spell === 3,
      storm = p.spell === 4
    const arc = nova || storm
    const force = (p.spell === 1 ? 1 : step ? 0.59 : 0.81) * live
    const throwArm = smoothstep(t, 0, 0.19) * (1 - smoothstep(t, 0.21, 0.67)) * force
    drive = damp(drive, throwArm, 32, dt)
    elbow = damp(elbow, drive, 19, dt)
    release = damp(release, elbow, 15, dt)
    const sense = nova ? -1 : 1
    const sweep = drive - release
    const twist = (p.darkElf ? 0.36 : p.dwarf ? 0.18 : 0.27) * sweep * sense
    b.hips.rotation.y += twist
    b.hips.position.y -= (p.dwarf ? 0.08 : 0.047) * drive * (1 - 0.83 * speed)
    b.spine.rotation.y -= twist * 0.46
    b.head.rotation.y -= twist * 0.5
    b.spine.rotation.x += (storm ? -0.22 : 0.17) * sweep
    b.head.rotation.x -= (storm ? -0.11 : 0.14) * sweep
    leading.rotation.y += sense * (arc ? 0.49 : 0.29) * drive
    leading.rotation.z -= (arc ? 0.38 : 0.18) * sweep
    b['elbow-1'].rotation.x += 0.38 * elbow
    palm.rotation.y += sense * (step ? -0.69 : 0.54) * release
    palm.rotation.z -= 0.64 * (elbow - release)
    b.hand1.rotation.y -= 0.28 * twist
    b.hand1.rotation.x += 0.3 * sweep
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.034
      const finger = joints[i]
      const spread = smoothstep(t, delay, 0.21 + delay) * (1 - smoothstep(t, 0.49 - delay, 0.98 - delay))
      const sign = arc ? 1 : i < 2 ? 1 : i === 2 ? 0.37 : 0.11
      open[i] = damp(open[i], spread * live * sign, 31 - i * 2.7, dt)
      const reach = open[i]
      finger.rotation.z = (0.39 + 0.114 * i + speed * 0.28) * (1 - reach) - 0.19 * reach + 0.21 * fall
      finger.rotation.x = (i - 1.5) * (0.037 + 0.16 * reach)
      finger.rotation.y = 0.097 * reach * (i - 1.5)
    }
    b.thumb.rotation.z = 0.51 * release - 0.246 * live
    b.thumb.rotation.y = -0.31 * release + 0.19 * sin(PI * drive)
  }
}
