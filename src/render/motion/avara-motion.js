import { aimPolearm } from './choreography.js'
import { MathUtils, Quaternion, Vector3 } from 'three'

const { damp, smoothstep } = MathUtils
const sides = [-1, 1]

function stroke(t, a, peak, end, release) {
  return smoothstep(t, a, peak) * (1 - smoothstep(t, end, release))
}

// The cage and the sails have different loads. Both fights use the
// authoritative countdown, so a late arrival sees the active cue at once.
// Only transitions between player-triggered stations need easing history.
export function avaraMotion(b, gaol) {
  const stance = { advance: 0, lift: 0, pitch: 0 }
  let active = false,
    pull = 0,
    sheet = 0,
    broken = 0
  return (dt, fight, speed, fall) => {
    if (!fight || fight.phase === 'idle') {
      active = false
      return null
    }
    const { phase, remaining } = fight
    const right = gaol ? phase === 'brake' : phase === 'starboard' || phase === 'starboardAgain'
    const left = gaol ? phase === 'lower' : phase === 'port' || phase === 'portAgain'
    const again = phase === 'starboardAgain' || phase === 'portAgain'
    const side = right ? 1 : left ? -1 : 0
    const target = side * ((again ? 1.13 : 0.87) + 0.063 * Math.sin(2.74 * remaining))
    const slack = phase === 'strike' ? smoothstep(remaining, 0, 0.72) : 0
    pull = active ? damp(pull, target, 8, dt) : target
    sheet = active ? damp(sheet, pull, 5, dt) : target
    broken = active ? damp(broken, slack, 9.4, dt) : slack
    active = true
    const free = 1 - fall
    const haul = free * pull
    const brace = Math.abs(haul)
    const open = broken * free
    const chain = gaol ? Math.max(0, -haul) : 0
    const brake = gaol ? Math.max(0, haul) : 0

    // Cross the damaging instant at t=0. The boot is already planted
    // when the blade passes the waist. The wing tips settle last.
    const t = phase === 'warning' ? -remaining : phase === 'rest' ? 3 - remaining : -2
    const coil = stroke(t, -2, -0.56, -0.47, -0.098) * free
    const drive = stroke(t, -0.43, -0.097, 0.12, 0.86) * free
    const cut = stroke(t, -0.357, -0.013, 0.17, 0.95) * free
    const snap = stroke(t, -0.23, 0.057, 0.218, 1.068) * free
    const trail = stroke(t, -0.16, 0.19, 0.28, 1.36) * free
    const lead = stroke(t, -0.78, -0.173, 0.424, 1.47)
    const plant = lead * (1 - speed) * free
    const lift = Math.sin(Math.PI * lead) * (1 - speed) * free
    stance.advance = (gaol ? 0.26 : 0.217) * plant
    stance.lift = 0.102 * lift
    stance.pitch = 0.77 * lift * (lead - 0.48)

    // Varro leans back against the hanging cage and then arrests its
    // descent at the wrist. Vesper trims from the hips like a sailor,
    // counterbalancing the loaded arm with the opposite sail.
    const lean = gaol ? 0.128 * brake - 0.198 * chain : -0.084 * brace
    const pivot = gaol ? 0.119 * haul : 0.21 * haul
    const heave = gaol ? 0.51 : 0.334
    b.hips.position.x += 0.047 * lift - 0.028 * plant + (gaol ? 0.055 : 0.089) * haul
    b.hips.position.y -= 0.046 * brace + 0.093 * brake + 0.158 * open + 0.059 * coil + 0.106 * drive
    b.hips.position.z += 0.117 * drive - 0.061 * coil + 0.045 * plant - 0.039 * brace
    b.hips.rotation.y += pivot - 0.225 * coil + 0.218 * drive
    b.spine.rotation.x += lean + 0.39 * open - 0.252 * coil + heave * drive
    b.spine.rotation.y += 0.74 * pivot + (gaol ? 0.21 : 0.377) * (cut - coil)
    b.spine.rotation.z += (gaol ? 0.09 : -0.17) * haul - 0.127 * open - 0.073 * lift
    b.head.rotation.x += 0.163 * open - 0.24 * chain + 0.061 * brake - 0.56 * heave * drive - 0.091 * coil
    b.head.rotation.y -= 0.48 * pivot + (gaol ? 0.354 : 0.487) * (cut - coil)
    b.jaw.rotation.x += 0.25 * coil + 0.101 * brake + 0.12 * snap + 0.28 * open
    for (const s of sides) {
      const loaded = Math.max(0, s * haul)
      const reach = s === 1 ? 1 : 0.54
      const arm = b['arm' + s].rotation
      const elbow = b['elbow' + s].rotation
      const hand = b['hand' + s].rotation
      arm.x -= (gaol ? 1.21 * chain + 0.42 * brake : 0.667 * loaded) + 0.94 * coil + reach * cut
      arm.z += s * ((gaol ? 0.52 : 1.185) * loaded + 0.35 * coil + 0.21 * cut + 0.24 * open)
      arm.y += s * (0.25 * brace + 0.267 * coil - 0.31 * cut)
      elbow.x -= 0.42 * (brace - loaded) + 0.25 * coil + 0.42 * brake - 0.28 * cut
      hand.z -= s * (0.17 * loaded + 0.42 * open + 0.19 * trail)
      if (s < 0)
        b['digits-1'].rotation.z += 0.61 * brake + 0.39 * loaded + 0.38 * coil + 0.18 * open - 0.16 * cut
      hand.x += reach * (0.68 * chain + 0.72 * brake + 0.56 * open + 0.25 * coil + 1.87 * snap)
      const sail = free * (gaol ? 0.14 * sheet * s : 0.54 * sheet * s)
      b['fin' + s].rotation.z += s * (sail + 0.56 * coil - 0.27 * trail - 0.52 * open)
      b['fin' + s].rotation.y += s * (0.61 * open + 0.266 * trail - 0.437 * coil - 0.71 * sail)
    }
    const weight = stroke(t, -1.77, -0.54, 0.31, 1.08) * free
    if (weight > 0) {
      const wind = stroke(t, -1.74, -0.59, -0.49, -0.19)
      const thrust = stroke(t, -0.39, -0.017, 0.15, 0.79)
      const wrist = stroke(t, -0.305, 0.002, 0.15, 0.866)
      const follow = stroke(t, 0, 0.18, 0.28, 0.811)
      aimPolearm(b, weight, wind, thrust, wrist, follow, gaol ? 0.087 : 0.472)
    }
    return stance
  }
}

// A hinge on each horn lets gravity counter the roll of the skull.
// Work in rig space, where the model's yaw never changes the down vector.
// The longer chain follows more slowly than the two small bells.
export function pendantMotion(b, gaol) {
  const down = new Vector3(0, -1, 0)
  const target = new Vector3()
  const swing = new Quaternion()
  return (dt, fall) => {
    swing.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.head.quaternion).invert()
    target
      .copy(down)
      .applyQuaternion(swing)
      .lerp(down, 0.18 + 0.8 * fall)
      .normalize()
    swing.setFromUnitVectors(down, target)
    const w = 1 - Math.exp(-(gaol ? 7.6 : 10.1) * dt)
    for (const s of sides) b['pendant' + s].quaternion.slerp(swing, w)
  }
}
