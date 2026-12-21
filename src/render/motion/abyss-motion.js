import { MathUtils } from 'three'

const { damp } = MathUtils

// The reaper cuts across the body. The trident travels through the
// centre line. Their reach differs but the damaging instant belongs to
// attackTrack, which also supplies the footfall and release clocks.
export function abyssMotion(b, floor) {
  const rank = floor % 3
  const heavy = rank === 2
  const hook = rank === 1
  const reach = [0.252, 0.216, 0.272][rank]
  const stance = { advance: 0, lift: 0, pitch: 0 }
  let follow = 0,
    membrane = 0
  return (pose, dt, speed, fall) => {
    const free = 1 - fall
    const support = free * (1 - speed)
    const { step, coil, drive, direction, cross } = pose
    const plant = step * support
    const lift = Math.sin(step * Math.PI) * support
    const recoil = cross * direction * free
    stance.advance = reach * plant
    stance.lift = (heavy ? 0.098 : 0.083) * lift
    stance.pitch = 0.82 * lift * (step - 0.48)

    // Support heel takes the weight while the other boot clears the
    // floor. Settle over the planted knee before the wrist turns over.
    const sink = 0.068 * plant + 0.021 * lift
    b.hips.position.y -= sink
    b.hips.position.z += plant * 0.058 - 0.029 * support * coil
    b.hips.position.x += 0.049 * lift - 0.024 * plant
    b.hips.rotation.z += 0.056 * lift - 0.039 * plant
    b.spine.rotation.z += 0.026 * plant - 0.043 * lift
    const pivot = free * (hook ? 0.34 : 0.19) * (coil - drive) + 0.108 * recoil
    const bow = free * ((heavy ? 0.273 : 0.172) * drive - 0.114 * coil) - 0.073 * recoil
    b.spine.rotation.x += bow
    b.spine.rotation.y += pivot
    b.head.rotation.x -= 0.74 * bow + 0.116 * free * (drive + 0.53 * coil)
    b.head.rotation.y -= 0.86 * pivot
    b.jaw.rotation.x += free * (0.223 * coil + 0.105 * drive) + 0.096 * recoil

    // A wing is a long lever. The driving shoulder loads the membrane
    // before contact, with the opposite side following through later.
    follow = damp(follow, drive - 0.56 * coil, heavy ? 11 : 16, dt)
    membrane = damp(membrane, follow, heavy ? 6 : 9, dt)
    const roll = free * (follow - membrane)
    const trail = free * membrane
    b.arm1.rotation.z += free * (hook ? 0.19 : 0.077) * coil + 0.092 * recoil
    b.arm1.rotation.y += free * (hook ? 0.26 : 0.107) * drive - 0.082 * recoil
    b.elbow1.rotation.x += free * (0.086 * drive - 0.14 * coil)
    b.hand1.rotation.z += (hook ? 0.47 : 0.21) * roll
    b.hand1.rotation.x += 0.13 * trail + 0.14 * recoil
    b['arm-1'].rotation.z -= free * (0.168 * coil + 0.21 * drive)
    b['hand-1'].rotation.z -= 0.22 * trail
    b.fin1.rotation.y += 0.27 * trail + 0.35 * roll
    b['fin-1'].rotation.y -= 0.42 * trail - 0.09 * roll
    b.fin1.rotation.z -= 0.24 * roll
    b['fin-1'].rotation.z += 0.29 * trail
    return stance
  }
}
