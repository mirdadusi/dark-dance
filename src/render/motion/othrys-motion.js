import { MathUtils } from 'three'
import { aimHand } from './choreography.js'

const { damp, smoothstep } = MathUtils
const pulse = (t, a, b, c, d) => smoothstep(t, a, b) * (1 - smoothstep(t, c, d))

// Each row changes where the boss reaches. The arm is aimed in the facing
// frame after moving the torso. The weapon turns last around the wrist.
const cues = {
  stamp: [1, 0, -0.55],
  turn: [0, 1, 0],
  stampAgain: [1, 0, 0.72],
  wind: [1, 0, -1],
  lock: [0, 1, -1],
  windMiddle: [1, 0, 0],
  lockMiddle: [0, 1, 0],
  windInner: [1, 0, 1],
  lockInner: [0, 1, 1],
}
const idle = [0, 0, 0]

export function othrysMotion(b, forge) {
  const stance = { advance: 0, lift: 0, pitch: 0 }
  let active = false,
    draw = 0,
    catchTooth = 0,
    row = 0,
    open = 0,
    inertia = 0
  return (dt, fight, speed, fall, pose) => {
    if (!fight || fight.phase === 'idle') {
      active = false
      return null
    }
    const { phase, remaining } = fight
    const [lead, reply, offset] = cues[phase] ?? idle
    const exposed = phase === 'strike'
    // New arrivals acquire the current pose instantly. Subsequent
    // handoffs ease across a short interval, including repeated controls.
    draw = active ? damp(draw, lead, 10.1, dt) : lead
    catchTooth = active ? damp(catchTooth, reply, 11.6, dt) : reply
    row = active ? damp(row, offset, 7.7, dt) : offset
    open = active ? damp(open, Number(exposed), 7.6, dt) : Number(exposed)
    if (!active) inertia = 0
    active = true

    // Negative time is a missed control's two-second warning. Zero is
    // exactly the damaging server tick. A normal counter during an opening
    // gets its shorter timing from attackTrack and uses the same trajectory.
    const t = phase === 'warning' ? -remaining : phase === 'rest' ? 3 - remaining : -2
    const free = 1 - fall
    const brace = free * (1 - speed)
    const stride = exposed ? pose.step : pulse(t, -0.93, -0.23, 0.38, 1.34)
    const lift = Math.sin(stride * Math.PI) * brace
    stance.advance = stride * brace * (forge ? 0.284 : 0.208)
    stance.lift = lift * (forge ? 0.099 : 0.078)
    stance.pitch = 0.68 * lift * (stride - 0.53)
    const wind = exposed ? pose.coil : pulse(t, -1.87, -0.72, -0.41, -0.09)
    const drive = exposed ? pose.drive : pulse(t, -0.43, -0.044, 0.101, 0.879)
    const snap = exposed ? pose.drive : pulse(t, -0.331, 0.0, 0.107, 0.924)
    const follow = exposed ? Math.abs(pose.cross) : pulse(t, -0.032, 0.242, 0.38, 1.032)
    const reach = exposed ? pose.reach : pulse(t, -2, -1.36, 0.41, 1.28)
    const lean = free * (draw + catchTooth)
    const beat = 0.026 * Math.sin(remaining * 3.02)
    const limp = free * open * (1 - reach)
    const pivot = free * ((forge ? 0.184 : 0.579) * (wind - drive) - 0.174 * follow)
    const bend = free * ((forge ? 0.433 : 0.249) * drive - 0.18 * wind + 0.082 * follow)
    const twist = lean * (0.25 * row - 0.22 * catchTooth)
    b.hips.position.y -=
      brace * (0.064 * stride + 0.049 * wind + 0.074 * drive) +
      (0.083 - 0.029 * row + beat) * lean +
      0.138 * limp
    b.hips.position.x += 0.05 * lift - 0.031 * stride * brace + 0.069 * row * lean
    b.hips.position.z += brace * (0.119 * drive - 0.082 * wind)
    b.hips.rotation.y += 0.49 * pivot + 0.66 * twist
    b.spine.rotation.x += bend + (forge ? -0.14 : 0.133) * draw * free + 0.32 * limp
    b.spine.rotation.y += pivot + twist
    b.spine.rotation.z += free * (0.092 * wind - 0.077 * drive) - 0.11 * row * lean
    b.head.rotation.x += -0.72 * bend + 0.089 * limp + 0.064 * wind * free
    b.head.rotation.y -= 0.97 * pivot + 0.76 * twist
    b.jaw.rotation.x += free * (0.189 * wind + 0.318 * drive) + 0.149 * lean + 0.153 * limp

    if (lean > 0.001) {
      // The press lifts under Inara's hand. Kharon pulls the three
      // lengths of chain inward, then bends to catch each successive tooth.
      const level = (forge ? 0.192 : 0.158) * row + beat
      aimHand(
        b,
        -1,
        lean,
        -0.116 + 0.234 * catchTooth + 0.091 * row,
        level - 0.314 * draw + 0.152 * catchTooth,
        0.359 + 0.187 * catchTooth,
        -0.87 - 0.64 * catchTooth,
        0.49 * row,
        -0.35 - 0.33 * catchTooth,
      )
      aimHand(
        b,
        1,
        lean,
        0.21 + 0.16 * row,
        level + 0.163 * draw - 0.24 * catchTooth,
        0.343 + 0.123 * draw,
        (forge ? -0.091 : 0.753) * draw + 0.204 * catchTooth,
        -0.21 * row,
        -0.27 - 0.41 * catchTooth,
      )
    }
    if (reach > 0) {
      // Bring the edge through the vertical on the press. The long
      // spoke instead turns on a horizontal arc and travels past centre.
      const pitch = forge ? 0.127 - 0.613 * wind + 1.993 * snap + 0.392 * follow : 0.765 + 0.814 * snap
      const yaw = forge ? 0.1 * (wind - drive) : 1.283 * wind - 0.063 * drive - 1.293 * follow
      aimHand(
        b,
        1,
        reach * free,
        0.16 + 0.217 * wind - 0.238 * drive - 0.191 * follow,
        0.048 + (forge ? 0.419 : 0.163) * wind - (forge ? 0.324 : 0.114) * drive,
        0.412 - 0.221 * wind + 0.211 * drive,
        pitch,
        yaw,
        -0.17 * wind + 0.18 * follow,
      )
      aimHand(
        b,
        -1,
        reach * free,
        -0.19 - 0.213 * drive,
        0.083 - 0.292 * drive,
        0.499 - 0.399 * drive,
        -1.54 + 0.594 * drive,
        0.149,
        -0.79,
      )
    }
    b.arm1.rotation.z += 0.34 * limp
    b['arm-1'].rotation.z -= 0.48 * limp
    // Cloth and wing spars retain momentum as the shoulder reverses.
    const torque = drive - 0.64 * wind
    inertia = damp(inertia, torque, forge ? 7.4 : 5.9, dt)
    const lag = free * (torque - inertia)
    b.fin1.rotation.y += 0.263 * lag + 0.193 * lean
    b['fin-1'].rotation.y -= 0.291 * lag + 0.233 * limp
    b.fin1.rotation.z += 0.194 * lag
    b['fin-1'].rotation.z -= 0.211 * lag
    return stance
  }
}
