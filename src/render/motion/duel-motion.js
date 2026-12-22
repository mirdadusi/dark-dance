import { MathUtils } from 'three'
import { aimHand } from './choreography.js'

const { smoothstep } = MathUtils
const pulse = (t, peak, end) => smoothstep(t, 0, peak) * (1 - smoothstep(t, peak, end))

// Animation-only accents over the regular spell. The simulation owns
// success and duration. No input prediction or second spell timer here.
export function duelMotion(b) {
  let now = 0,
    guard = -Infinity,
    block = -Infinity,
    reply = -Infinity
  let side = 0,
    forward = 1
  function cue(type, bearing) {
    if (type === 'ward') guard = now
    if (type === 'parry') {
      block = now
      side = Math.sin(bearing)
      forward = Math.cos(bearing)
    }
    if (type === 'riposte') reply = now
  }
  function sample(time, params, speed, fall) {
    now = time
    if (params.dead || params.frozen) {
      guard = block = reply = -Infinity
      return
    }
    const catchAge = now - block,
      throwAge = now - reply
    if (now - guard >= 0.56 && catchAge >= 0.33 && throwAge >= 0.32) return
    const free = 1 - fall
    const planted = free * (1 - speed) * (1 - (params.jump || 0))
    // Let the palm come back across the chest after the radial release.
    // A catch leads with the hand. The ribs yield a beat later and the
    // knees absorb the weight. A quick reply blends out that same pose.
    const release = block >= guard ? smoothstep(catchAge, 0, 0.085) : 0
    const ready = pulse(now - guard - 0.19, 0.14, 0.37) * (1 - release)
    const recover = reply >= block ? 1 - smoothstep(throwAge, 0, 0.09) : 1
    const palm = pulse(catchAge, 0.074, 0.28) * recover
    const absorb = pulse(catchAge, 0.11, 0.33) * recover
    const rebound = pulse(catchAge - 0.12, 0.098, 0.21) * recover
    const thrust = pulse(throwAge, 0.123, 0.245)
    const check = pulse(throwAge - 0.124, 0.076, 0.196)
    const push = (absorb - 0.21 * rebound) * planted
    b.hips.position.x -= 0.097 * side * push
    b.hips.position.y -= (0.054 * absorb + 0.027 * thrust) * planted
    b.hips.position.z += 0.077 * thrust * planted - 0.13 * forward * push
    const pitch = (-0.12 * absorb * forward + 0.094 * thrust - 0.071 * check) * free
    const roll = (0.138 * side * absorb + 0.065 * (thrust - check)) * free
    b.spine.rotation.x += pitch
    b.spine.rotation.z += roll
    b.head.rotation.x -= 0.72 * pitch
    b.head.rotation.z -= 0.79 * roll
    b.lids.scale.y *= 1 - 0.36 * absorb
    const protect = free * Math.min(1, palm + 0.62 * ready)
    if (protect > 0) {
      aimHand(b, -1, protect, 0.13 + 0.21 * side * palm, 0.07, 0.53 - 0.16 * absorb, -1.87, 0.36, 0.32)
      b.forefinger.rotation.z -= 0.15 * protect
      b.thumb.rotation.z += 0.16 * protect
    }
  }
  return { cue, sample }
}
