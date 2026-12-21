import { MathUtils } from 'three'
import { aimHand } from './choreography.js'

const { damp, smoothstep } = MathUtils
const pulse = (t, a, b, c, d) => smoothstep(t, a, b) * (1 - smoothstep(t, c, d))

// Liora screens her eyes from the beam before throwing the veil across
// the pool. Orren sets his weight over the first graft and hauls on the
// opposite side for the second. A moving or falling Lord cannot plant.
export function mirethMotion(b, grove) {
  const stance = { advance: 0, lift: 0, pitch: 0 }
  let active = false,
    raise = 0,
    cover = 0,
    row = 0,
    stagger = 0,
    lag = 0
  return (dt, fight, speed, fall, pose) => {
    if (!fight || fight.phase === 'idle') {
      active = false
      return null
    }
    const { phase, remaining } = fight
    const light = phase === 'lamp' || phase === 'lampAgain'
    const cut = phase === 'cut' || phase === 'cutAgain'
    const bind = phase === 'bind' || phase === 'bindAgain'
    const again = phase === 'lampAgain' || phase === 'cutAgain' || phase === 'bindAgain'
    const free = 1 - fall
    const beat = 0.036 * Math.sin(remaining * 2.35)
    const lead = light || cut ? (again ? 1.14 : 0.83) + beat : 0
    const reply = phase === 'veil' || bind ? (again ? 1.17 : 0.91) - beat : 0
    const side = light || cut || bind ? (again ? 1 : -1) : 0
    const exposed = phase === 'strike' ? smoothstep(remaining, 0, 0.62) : 0
    // Starting midway through a server cue must acquire the current
    // pose directly. Transitions within a run ease the local joints.
    raise = active ? damp(raise, lead, 8.5, dt) : lead
    cover = active ? damp(cover, reply, 9.3, dt) : reply
    row = active ? damp(row, side, 7, dt) : side
    stagger = active ? damp(stagger, exposed, 7.9, dt) : exposed
    active = true
    const a = raise * free,
      v = cover * free,
      load = a + v
    const open = stagger * free
    // For a missed cue, t=0 is the server impact. Liora turns a
    // broad hook through the water. Orren drives the fork into the bed.
    const t = phase === 'warning' ? -remaining : phase === 'rest' ? 3 - remaining : -2
    const back = pulse(t, -2, -0.63, -0.52, -0.082) * free
    const push = pulse(t, -0.51, -0.14, 0.11, 0.84) * free
    const wind = pulse(t, -0.42, -0.071, 0.162, 0.91) * free
    const snap = pulse(t, -0.36, 0, 0.13, 0.932) * free
    const drag = pulse(t, -0.045, 0.24, 0.31, 1.14) * free
    const leadFoot = pulse(t, -0.925, -0.21, 0.39, 1.4)
    const planted = free * (1 - speed)
    const stride = phase === 'strike' ? pose.step : leadFoot
    const toe = Math.sin(Math.PI * stride) * planted
    stance.advance = (grove ? 0.211 : 0.292) * stride * planted
    stance.lift = (grove ? 0.071 : 0.117) * toe
    stance.pitch = 0.75 * toe * (stride - 0.5)
    const torque = grove ? 0.24 * v - 0.162 * a : 0.228 * row * load
    const turn = (grove ? 0.46 : 0.214) * (back - wind) - 0.214 * drag
    const bend = (grove ? -0.13 : 0.14) * a + 0.073 * v + 0.35 * open
    b.hips.position.x += 0.057 * toe - 0.032 * leadFoot * planted + (grove ? 0.03 : 0.081) * row * load
    b.hips.position.y -=
      (grove ? 0.04 : 0.089) * load +
      0.157 * open +
      0.063 * back +
      (grove ? 0.085 : 0.158) * push +
      0.062 * stride * planted
    b.hips.position.z += 0.13 * push - 0.078 * back - 0.025 * load
    b.hips.rotation.y += 0.59 * torque + 0.46 * turn
    b.spine.rotation.x += bend - 0.218 * back + (grove ? 0.283 : 0.479) * push + 0.064 * drag
    b.spine.rotation.y += torque + turn
    b.spine.rotation.z += (grove ? 0.099 : -0.15) * row * load + 0.081 * back - 0.121 * wind + 0.093 * open
    b.head.rotation.x += 0.17 * open - 0.092 * back - 0.26 * wind - 0.16 * bend
    b.head.rotation.y -= 0.91 * turn + 0.83 * torque
    b.jaw.rotation.x += 0.13 * a + 0.18 * v + 0.32 * back + 0.19 * open + 0.146 * wind

    // The free hand shields the eyes or braces against a severed root.
    if (load > 0.001) {
      if (grove) {
        aimHand(
          b,
          -1,
          Math.min(1, load * 1.35),
          0.24 * a - 0.22 * v,
          0.222 * a - 0.03 * v,
          0.527 + 0.038 * v,
          -2.14 + 0.7 * v,
          0.62 * a,
          -0.49 - 0.55 * a,
        )
        aimHand(
          b,
          1,
          Math.min(1, load * 1.18),
          0.18 + 0.16 * v,
          -0.13 + 0.34 * v,
          0.37,
          0.09 - 0.42 * v,
          0.11,
          0.09 - 0.67 * v,
        )
      } else {
        aimHand(
          b,
          -1,
          Math.min(1, load * 1.29),
          0.105 + 0.14 * row,
          -0.41 * a - 0.082 * v,
          0.337 + 0.226 * v,
          -0.94 - 0.3 * v,
          0.37 * row,
          -0.22,
        )
        aimHand(
          b,
          1,
          Math.min(1, load * 1.23),
          0.1 + 0.19 * row,
          -0.08 - 0.21 * a,
          0.351 + 0.119 * v,
          0.52 + 0.24 * a,
          -0.18,
          0.34 * row,
        )
      }
    }
    b['digits-1'].rotation.z += (grove ? 0.155 : 0.67) * a + 0.39 * v + 0.54 * back - 0.17 * wind
    b['arm-1'].rotation.z -= 0.32 * open + 0.24 * back + 0.43 * drag
    b.arm1.rotation.z += 0.43 * open
    b.hand1.rotation.z -= 0.25 * open

    const reach = free * pulse(t, -1.9, -0.74, 0.34, 1.21)
    if (reach > 0) {
      const cross = grove ? 0.62 : 0.191
      // The wrist follows the load through the contact plane, then
      // travels out of it before the leading heel comes off the floor.
      aimHand(
        b,
        1,
        reach,
        0.14 + 0.14 * back - 0.249 * snap - cross * 0.38 * drag,
        0.025 + 0.327 * back - (grove ? 0.19 : 0.52) * snap,
        0.358 - 0.085 * back + (grove ? 0.257 : 0.034) * snap,
        0.34 - 0.71 * back + (grove ? 1.41 : 1.681) * snap + (grove ? 0.16 : 0.016) * drag,
        -0.014 + cross * (1 - snap) - cross * 0.79 * drag - (grove ? 1.029 : 0) * snap,
        -0.26 + 0.32 * snap + 0.13 * drag,
      )
      aimHand(
        b,
        -1,
        reach,
        -0.28 - 0.13 * wind,
        0.17 * back - 0.244 * push,
        0.35 - 0.24 * wind,
        -1.1 - 0.72 * back,
        -0.36,
        0.41 * drag,
      )
    }
    const spread = free * (0.49 * back - 0.2 * drag + 0.31 * load - 0.536 * open)
    lag = damp(lag, spread, grove ? 7.2 : 5.48, dt)
    const hinge = 0.34 * spread + 0.66 * lag * free
    b.fin1.rotation.z += hinge + 0.18 * turn
    b['fin-1'].rotation.z -= hinge - 0.18 * turn
    b.fin1.rotation.y -= 0.94 * hinge + 0.28 * torque
    b['fin-1'].rotation.y += 0.94 * hinge - 0.28 * torque
    return stance
  }
}
