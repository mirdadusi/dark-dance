import { MathUtils } from 'three'

const { smoothstep, clamp } = MathUtils

// The simulation is authoritative. Interruptions change only the rig, never
// the spell clock or position sent to the server. Keep one lazy snapshot
// per interrupted actor. No tracks, poses or keyframes are copied at idle.
export function poseBlend(b) {
  let snapshot
  let duration = 0, elapsed = 0
  function begin(seconds) {
    snapshot ??= Object.values(b).map((joint) => ({
      joint,
      rotation: joint.quaternion.clone(),
      position: joint.position.clone(),
    }))
    for (const { joint, rotation, position } of snapshot) {
      rotation.copy(joint.quaternion)
      position.copy(joint.position)
    }
    elapsed = 0
    duration = seconds
  }
  function finish(dt) {
    if (elapsed >= duration) return
    elapsed += dt
    const weight = 1 - smoothstep(elapsed, 0, duration)
    for (const { joint, rotation, position } of snapshot) {
      joint.quaternion.slerp(rotation, weight)
      joint.position.lerp(position, weight)
    }
  }
  return { begin, finish }
}

export function poseTransition(b, mage, heavy, ghost) {
  const { begin, finish: blend } = poseBlend(b)
  let down = 0,
    fall = 0,
    side = 0
  let frozen = false,
    dying = false,
    lastSpell,
    lastPower = 0
  function advance(params, dt) {
    const { cast = 0, spell, dead = false, hitAngle = 0 } = params
    if (!dead && params.frozen) {
      frozen = true
      return null
    }
    if (dead !== dying) {
      begin(dead ? 0.23 : 0.21)
      if (dead) side = Math.sin(hitAngle)
      dying = dead
    } else if (frozen) begin(0.165)
    else if (mage && cast > 0 && lastPower > 0.07 && (lastSpell !== spell || cast > lastPower + 0.18))
      begin(0.126)
    // Ease into a cast even when an incoming snapshot starts at full
    // strength. A queued spell inherits the existing wrist trajectory.
    else if (mage && !dead && cast > 0 && lastPower <= 0) begin(cast > 0.94 ? 0.045 : 0.096)
    frozen = false
    lastPower = cast
    lastSpell = spell
    if (dying) {
      down = Math.min(1, down + dt / (heavy ? 0.67 : 0.56))
      // Knees give way first. Gravity accelerates the chest towards
      // contact, with one small rebound before the armor settles.
      fall =
        clamp(0.19 * down + 1.33 * down * down, 0, 1) - 0.047 * Math.sin(Math.PI * smoothstep(down, 0.8, 1))
    } else {
      down = 0
      fall = fall < 0.0001 ? 0 : fall * Math.exp(-dt * 12)
    }
    return fall
  }
  function finish(dt) {
    if (fall > 0) {
      const buckle = 4 * fall * (1 - fall)
      b.hips.position.y -= 0.113 * buckle
      b.hips.position.x -= 0.207 * side * fall
      b.hips.rotation.y += side * 0.44 * fall
      b.spine.rotation.x += 0.43 * buckle
      b.spine.rotation.z += 0.28 * side * buckle
      b.head.rotation.x += 0.27 * buckle
      b.head.rotation.y -= 0.38 * side * fall
      if (!ghost) {
        b.knee1.rotation.x += 0.57 * buckle
        b['knee-1'].rotation.x += 0.41 * buckle
      }
      for (const s of [-1, 1]) {
        b['arm' + s].rotation.z += s * 0.27 * fall
        b['elbow' + s].rotation.x += 0.29 * fall
      }
    }
    blend(dt)
  }
  return { advance, finish }
}

// Turn through the short arc across north. Feet, chest and head turn in
// sequence instead of snapping the whole character on an off-axis cast.
export function turnTowards(current, heading, dt) {
  const difference = heading - current
  const radians = Math.atan2(Math.sin(difference), Math.cos(difference))
  return current + clamp(radians * (1 - Math.exp(-dt * 22)), -dt * 16, dt * 16)
}
