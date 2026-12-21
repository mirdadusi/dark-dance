import { MathUtils } from 'three'

const { damp, smoothstep } = MathUtils

// The ward owns the score. Dynamic poses are sampled from the encounter
// clock so an observer joining during the downswing sees the same impact.
// Only the change of register and its secondary motion need local easing.
export function foundryMotion(b, choir) {
  let open = 0,
    turn = 0,
    follow = 0,
    broken = 0,
    active = false
  return (dt, fight, fall) => {
    if (!fight || fight.phase === 'idle') {
      active = false
      return 0
    }

    const { phase, remaining } = fight
    const high = phase === 'high' || phase === 'quench'
    const last = phase === 'echo' || phase === 'steam'
    const cue = high || last || phase === 'low' || phase === 'vent'
    const warning = phase === 'warning'
    const recovery = phase === 'rest'
    const bow = phase === 'strike'
    const lead = cue ? (high ? 1 : -1) : 0
    // Release into the floor at the instant the wave hits. Body weight
    // transfers first, wrists follow, the wing tips lag behind both.
    const impact = warning ? -remaining : recovery ? 3 - remaining : -2
    const squat = smoothstep(impact, -2, -0.37) * (1 - smoothstep(impact, -0.33, 0))
    const falloff = smoothstep(impact, -0.23, -0.015) * (1 - smoothstep(impact, 0.14, 0.94))
    const cut = smoothstep(impact, -0.174, 0.014) * (1 - smoothstep(impact, 0.19, 1.05))
    const flutter = smoothstep(impact, -0.115, 0.115) * (1 - smoothstep(impact, 0.3, 1.29))
    const beat = Math.sin(remaining * (last ? 8.6 : high ? 6.8 : 4.1))
    const hold = cue ? (last ? 0.71 : high ? 0.53 : 0.31) + beat * 0.071 : 0
    const yieldPose = bow ? smoothstep(remaining, 0, 0.54) : 0
    open = active ? damp(open, hold, 9, dt) : hold
    turn = active ? damp(turn, lead, 8, dt) : lead
    follow = active ? damp(follow, open, 6, dt) : open
    broken = active ? damp(broken, yieldPose, 12, dt) : yieldPose
    active = true
    const free = 1 - fall
    const stance = (open + 0.91 * squat) * free
    const sweep = (0.72 * cut - 0.31 * squat) * free
    const loose = (follow + 0.68 * squat - 0.47 * flutter) * free
    const angle = turn * free
    const stagger = broken * free

    b.hips.position.y -= 0.074 * stance + 0.102 * stagger + 0.136 * falloff * free
    b.hips.position.z += 0.137 * falloff * free - 0.057 * stance
    b.hips.rotation.y += 0.14 * angle
    b.spine.rotation.x += 0.54 * falloff * free - 0.16 * stance + 0.28 * stagger
    b.spine.rotation.y += 0.16 * angle
    b.head.rotation.x += -0.22 * stance + 0.17 * stagger - 0.26 * cut * free
    b.head.rotation.y -= 0.21 * angle
    b.head.rotation.z += 0.17 * angle
    for (const s of [-1, 1]) {
      const arm = b['arm' + s]
      arm.rotation.z += s * ((choir ? 0.36 : 0.76) * stance - 0.18 * stagger) + 0.26 * angle
      arm.rotation.x += (s === 1 ? 1 : 0.65) * (sweep - 0.58 * stance)
      b['elbow' + s].rotation.x += 0.33 * sweep - 0.43 * loose
      b['hand' + s].rotation.x += 0.59 * stance + 0.42 * sweep
      b['hand' + s].rotation.z += s * (0.25 * (stance - loose) - 0.16 * stagger)
      if (!choir) {
        b['fin' + s].rotation.z += s * (0.38 * loose - 0.36 * stagger)
        b['fin' + s].rotation.y -= s * (0.81 * loose - 0.42 * stagger)
      }
    }
    const voice = Math.max(0, 0.87 * open + 0.47 * squat + 0.84 * cut)
    if (!choir) b.jaw.rotation.x += 0.39 * voice * free
    return voice
  }
}
