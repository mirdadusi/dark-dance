import { MathUtils } from 'three'

const { damp, smoothstep } = MathUtils
const sides = [-1, 1]

function pulse(t, start, peak, release, end) {
  return smoothstep(t, start, peak) * (1 - smoothstep(t, release, end))
}

// Read the authoritative countdown, including on a late join. The first
// boot plants before contact. The elbow, cuff and fan settle separately.
// Only changing bearing between stations needs history on the client.
export function lunarMotion(b, azra) {
  const stance = { advance: 0, lift: 0, pitch: 0 }
  let bearing = 0,
    fan = 0,
    broken = 0,
    active = false
  return (dt, fight, fall, speed) => {
    if (!fight || fight.phase === 'idle') {
      active = false
      return null
    }
    const { phase, remaining } = fight
    const east = phase === 'moon' || phase === 'east' || phase === 'shutterEast'
    const west = phase === 'sun' || phase === 'west' || phase === 'shutterWest'
    const shutter = phase === 'shutterWest' || phase === 'shutterEast'
    const direction = east ? 1 : west ? -1 : 0
    const target = direction * ((shutter ? 1 : 0.73) + 0.035 * Math.sin(remaining * 3.6))
    const weak = phase === 'strike' ? smoothstep(remaining, 0, 0.56) : 0
    bearing = active ? damp(bearing, target, azra ? 11 : 7, dt) : target
    fan = active ? damp(fan, bearing, azra ? 7 : 5, dt) : target
    broken = active ? damp(broken, weak, 10, dt) : weak
    active = true

    // Seconds relative to the wave. Keep the two halves continuous at t=0.
    const t = phase === 'warning' ? -remaining : phase === 'rest' ? 3 - remaining : -2
    const live = 1 - fall
    const aim = bearing * live,
      guard = Math.abs(aim)
    const bow = broken * live
    const load = pulse(t, -2, -0.5, -0.46, -0.12) * live
    const drive = pulse(t, -0.37, -0.06, 0.07, 0.82) * live
    const cut = pulse(t, -0.26, 0, 0.12, 0.97) * live
    const snap = pulse(t, -0.165, 0.061, 0.18, 1.05) * live
    const trail = pulse(t, -0.12, 0.17, 0.27, 1.39) * live
    const step = pulse(t, -0.69, -0.165, 0.45, 1.31)
    const planted = step * (1 - speed) * live
    const lift = Math.sin(Math.PI * step) * (1 - speed) * live
    stance.advance = (azra ? 0.218 : 0.256) * planted
    stance.lift = 0.094 * lift
    stance.pitch = 0.76 * (step - 0.45) * lift

    b.hips.position.x += 0.057 * lift - 0.047 * planted + 0.041 * aim
    b.hips.position.y -= 0.082 * load + 0.12 * drive + 0.034 * lift + 0.135 * bow
    b.hips.position.z += 0.132 * drive - 0.064 * load + 0.041 * planted
    b.hips.rotation.y += 0.164 * aim - 0.23 * load + 0.26 * drive
    b.spine.rotation.x += 0.47 * drive - 0.26 * load + 0.33 * bow
    b.spine.rotation.y += 0.17 * aim - 0.24 * load + 0.24 * cut
    b.spine.rotation.z += 0.075 * aim - 0.084 * lift + 0.11 * bow
    b.head.rotation.x += -0.216 * guard - 0.11 * load - 0.27 * drive + 0.134 * bow
    b.head.rotation.y += -0.21 * aim + 0.37 * load - 0.39 * cut
    if (azra) {
      b.lids.scale.y *= 1 - 0.18 * guard - 0.29 * cut
      b.brow.position.y -= 0.004 * (load + cut)
      b.jaw.rotation.x += 0.19 * snap + 0.072 * bow
    }
    for (const s of sides) {
      const lead = Math.max(0, aim * s)
      const reach = s === -1 ? 1 : azra ? 0.69 : 0.48
      const spread = live * (0.25 * Math.abs(fan) + 0.59 * Math.max(0, s * fan)) + 0.81 * load - 0.51 * trail
      const arm = b['arm' + s].rotation
      arm.z += s * ((azra ? 0.77 : 1.16) * lead + 0.39 * load + 0.13 * cut - 0.31 * bow)
      arm.x -= 0.44 * lead + 0.84 * load + 0.72 * reach * cut
      arm.y += s * (0.24 * guard + 0.14 * load - 0.52 * reach * cut)
      b['elbow' + s].rotation.x += 0.44 * reach * cut - 0.39 * load - 0.32 * (guard - lead)
      b['hand' + s].rotation.x += 0.43 * load - 0.58 * reach * snap
      b['hand' + s].rotation.z -= s * (0.38 * lead + 0.166 * bow)
      b['fin' + s].rotation.z -= s * ((azra ? 0.49 : 0.92) * spread + 0.33 * bow)
      b['fin' + s].rotation.y -= s * (0.49 * spread - 0.47 * bow)
    }
    return stance
  }
}
