import { Euler, MathUtils, Quaternion, Vector3 } from 'three'

const { clamp, lerp, smoothstep } = MathUtils

// Shoulder-relative reach in metres, then pitch, yaw and roll in radians
// in the actor's facing frame. The first hand guides the spell. The second
// carries the staff. On a radial spell the hands sweep out past the ribs.
const marks = [
  // Bolt
  [
    [0.15, -0.07, 0.62, -1.61, 0.09, -0.11],
    [0.21, -0.11, 0.5, 1.22, -0.31, 0.064],
  ],
  // Fireball
  [
    [0.14, 0.01, 0.642, -1.46, 0.21, -0.26],
    [0.23, -0.035, 0.565, 1.365, -0.37, 0.064],
  ],
  // Frost nova
  [
    [-0.46, -0.175, 0.39, -1.29, -0.81, -0.35],
    [0.399, -0.27, 0.37, 1.08, 0.54, -0.57],
  ],
  // Blink
  [
    [0.37, -0.11, 0.4, -1.76, 0.92, -0.41],
    [0.32, -0.35, 0.09, -0.43, -0.23, -0.36],
  ],
  // Tempest
  [
    [-0.27, 0.36, 0.43, -2.13, -0.35, 0.22],
    [0.14, 0.53, 0.24, -0.17, 0.02, -0.11],
  ],
]
const gather = [
  [0.18, -0.23, 0.37, -1.88, 0.85, 0.21],
  [0.15, -0.295, 0.23, -0.12, -0.17, -0.33],
]

// Staff drift (right, up, forward, roll) after release. The lighter
// guiding hand clears the staff first, then the shaft describes a longer
// arc. Keep the release marks above fixed for aiming and spell trails.
const recovery = [
  [0.041, 0.026, -0.049, 0.085], // Arc Bolt pulls back for a repeat
  [0.083, -0.062, 0.039, 0.194], // Fireball carries the throw forward
  [0.069, -0.083, -0.109, -0.175], // Frost sweeps away from the ribs
  [0.074, 0.042, -0.064, 0.12], // Blink tucks the shaft behind the hip
  [0.09, -0.041, 0.103, 0.148], // Tempest draws an overhead arc
]

// Shared scratch space. Solve in torso space so no world matrices or
// per-frame allocations are needed for nearby or remote actors.
const axis = new Vector3(),
  pole = new Vector3(),
  upper = new Vector3(),
  lower = new Vector3(),
  rest = new Vector3()
const torso = new Quaternion(),
  u = new Quaternion(),
  l = new Quaternion(),
  handPose = new Quaternion(),
  wrist = new Quaternion()
const orientation = new Euler(0, 0, 0, 'YXZ')

function reach(b, side, weight, x, y, z, pitch, yaw, roll) {
  const arm = b['arm' + side],
    elbow = b['elbow' + side],
    hand = b['hand' + side]
  const a = elbow.position.length(),
    c = hand.position.length()
  axis.set(x, y, z).applyQuaternion(torso)
  // Leave the elbow slightly bent at maximum reach. The pole holds it
  // outside the ribcage while the wrist crosses the centre of the chest.
  const length = clamp(axis.length(), Math.abs(a - c) + 0.005, a + c - 0.008)
  axis.normalize()
  pole.set(side > 0 ? 1.09 : -0.59, -1, -0.82).applyQuaternion(torso)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  const along = (a * a + length * length - c * c) / (2 * length)
  upper
    .copy(axis)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(a * a - along * along))
  lower.copy(axis).multiplyScalar(length).sub(upper)
  u.setFromUnitVectors(rest.copy(elbow.position).normalize(), upper.normalize())
  // Resolve the forearm in its parent's rotated frame. Independent
  // shortest paths to a raised wrist can flip the elbow through 180°.
  lower.applyQuaternion(l.copy(u).invert())
  l.setFromUnitVectors(rest.copy(hand.position).normalize(), lower.normalize())

  // Blend the weapon's absolute heading separately. Blending all three
  // local rotations independently sends long staff tips through the face.
  wrist.setFromEuler(orientation.set(pitch, yaw, roll)).premultiply(torso)
  handPose.copy(hand.quaternion).premultiply(elbow.quaternion).premultiply(arm.quaternion).slerp(wrist, weight)
  arm.quaternion.slerp(u, weight)
  elbow.quaternion.slerp(l, weight)
  hand.quaternion.copy(handPose.premultiply(u.copy(arm.quaternion).multiply(elbow.quaternion).invert()))
}

// Use the same shoulder-space solve for the trident. A line through the
// shoulder and wrist alone cannot determine where its long blade lands.
// The wrist turns after the elbow extends, aiming along the actor's +Z.
export function aimPolearm(b, weight, draw, thrust, wristTurn, follow, sweep) {
  torso.copy(b.hips.quaternion).multiply(b.spine.quaternion).invert()
  reach(
    b,
    1,
    weight,
    0.178 + 0.086 * draw - 0.322 * thrust - 0.098 * follow,
    0.024 + 0.356 * draw - 0.18 * thrust - 0.095 * follow,
    0.376 - 0.081 * draw + 0.223 * thrust,
    0.43 - 0.85 * draw + 1.409 * wristTurn + 0.12 * follow,
    -0.162 + 0.14 * draw + sweep * (1 - wristTurn) - 0.237 * follow,
    -0.314 + 0.32 * thrust + 0.131 * follow,
  )
}

// A target in facing space leaves the hand free to steady an implement
// while the torso twists underneath it. Reuse the two-segment arm solver.
export function aimHand(b, side, weight, x, y, z, pitch, yaw, roll) {
  torso.copy(b.hips.quaternion).multiply(b.spine.quaternion).invert()
  reach(b, side, weight, x, y, z, pitch, yaw, roll)
}

// The server owns the spell clock. Each pose can be sampled directly even
// if network snapshots skip part of a cast. The hips start the throw, the
// shoulders unwind second, and the staff head trails the hands.
export function castingMotion(b) {
  let previous = 0,
    side = -1
  let t, load, drive, turn, extend, snap, trail, weight, power
  function prepare(cast, spell) {
    if (cast > previous + 0.18) side *= -1
    previous = cast
    t = 1 - clamp(cast, 0, 1)
    const high = spell === 4
    load = smoothstep(t, 0, 0.128) * (1 - smoothstep(t, 0.128, 0.32))
    drive = smoothstep(t, 0.105, 0.31) * (1 - smoothstep(t, 0.34, 0.85))
    turn = smoothstep(t, 0.13, 0.355) * (1 - smoothstep(t, 0.41, 0.92))
    extend = smoothstep(t, high ? 0.08 : 0.14, high ? 0.33 : 0.397)
    snap = smoothstep(t, 0.18, 0.437)
    trail = smoothstep(t, 0.417, 0.63)
    weight = smoothstep(t, 0, 0.19) * (1 - smoothstep(t, 0.54, 1))
    power = smoothstep(t, 0, 0.223) * (1 - smoothstep(t, 0.45, 1))
    return power
  }

  function apply(params, speed, fall, stagger, flinch) {
    const { spell } = params
    const high = spell === 4,
      blink = spell === 3,
      spread = spell === 2 || high
    const free = 1 - fall
    const shift = (1 - 0.76 * speed) * free
    const twist = (params.darkElf ? 0.35 : params.dwarf ? 0.185 : 0.27) * (load - drive) * free
    const throwWeight = spell === 1 ? 1 : spread ? 0.57 : 0.77
    const pitch = (high ? -0.083 : 0.13) * turn - 0.097 * load
    const yaw = 0.29 * load + (spread ? 0.165 : 0.55) * turn
    b.hips.position.z += (0.137 * throwWeight * drive - 0.091 * load) * shift
    b.hips.position.y -= (0.063 * load + (params.dwarf ? 0.061 : 0.026) * drive) * shift
    b.hips.position.x += (0.043 * load - 0.027 * drive) * shift
    b.hips.rotation.y += twist
    b.spine.rotation.x += pitch * free
    b.spine.rotation.y += yaw * free
    b.head.rotation.x -= pitch * free
    b.head.rotation.y -= twist + yaw * free - 0.12 * power * free
    b.jaw.rotation.x += (0.098 * turn + 0.102 * stagger) * free
    b.lids.scale.y *= 1 - clamp(0.19 * load + 0.34 * flinch, 0, 0.5)
    b.brow.position.y -= 0.003 * drive
    // A Codex replay must preserve the same arc when comparing playback speeds.
    const direction = params.study ? 1 : side
    const sweep = spread || blink ? 0 : direction * weight
    b['digits-1'].rotation.x = 0.28 * sweep * free
    if (weight === 0 || !free) return

    // After the release the breastbone checks the throw before the weight
    // returns over the back foot. A smaller opposite roll stabilises the
    // face. Solve both hands from this corrected torso to preserve aim.
    const recoil = smoothstep(t, 0.39, 0.54) * (1 - smoothstep(t, 0.54, 0.74))
    const rebound = smoothstep(t, 0.54, 0.74) * (1 - smoothstep(t, 0.74, 0.97))
    const check = (recoil - 0.42 * rebound) * free * throwWeight
    const bank = spread ? 0 : direction * (0.058 * load - 0.076 * turn + 0.043 * recoil) * free
    b.hips.position.z -= (params.dwarf ? 0.025 : 0.042) * check * shift
    b.hips.position.y -= 0.021 * recoil * shift
    b.spine.rotation.x -= (high ? 0.034 : 0.086) * check
    b.spine.rotation.z += bank
    b.head.rotation.z -= 0.79 * bank
    b.head.rotation.x += 0.043 * check
    b.brow.position.y += 0.0016 * check
    // Brace just before the flash. Exhale into the check while the
    // shoulders recover, then bring the eyes back to the mark.
    const brace = smoothstep(t, 0.26, 0.397) * (1 - smoothstep(t, 0.397, 0.58)) * free
    b.lids.scale.y *= 1 - 0.24 * brace
    b.brow.position.y -= 0.002 * brace
    b.jaw.rotation.x += 0.063 * recoil * free
    b.head.rotation.y -= 0.056 * direction * (brace - 0.45 * rebound * free)

    // Take a breath before the cast. Open the sternum as the staff
    // rises, then compress on exhalation. A shorter stance absorbs
    // more of the recovery at the knees than at the shoulder girdle.
    const inhale = smoothstep(t, 0.016, 0.158) * (1 - smoothstep(t, 0.158, 0.344))
    const exhale = smoothstep(t, 0.44, 0.61) * (1 - smoothstep(t, 0.61, 0.91))
    const chest = (0.079 * inhale - 0.047 * exhale) * (params.dwarf ? 0.68 : 1) * free
    b.spine.rotation.x -= chest
    b.head.rotation.x += 0.78 * chest
    b.hips.position.y -= (params.dwarf ? 0.036 : 0.018) * exhale * shift
    b.hips.rotation.y += 0.049 * (inhale - exhale) * shift
    b.head.rotation.y -= 0.046 * (inhale - exhale) * shift
    b.jaw.rotation.x += 0.042 * exhale * free

    // The staff has farther to travel than the open hand. Unwind the
    // torso, then roll the loaded wrist back over the weapon's axis.
    // These arcs begin after contact, keeping the projectile origin fixed.
    const recoilArc = smoothstep(t, 0.45, 0.615) * (1 - smoothstep(t, 0.615, 0.86))
    const rollBack = smoothstep(t, 0.61, 0.78) * (1 - smoothstep(t, 0.78, 1))
    const settle = (recoilArc - 0.64 * rollBack) * throwWeight
    b.spine.rotation.y -= 0.093 * settle * free
    b.head.rotation.y += 0.067 * settle * free
    b.hips.position.x -= 0.017 * settle * shift
    b.hips.rotation.z += 0.037 * settle * shift
    b.spine.rotation.z -= 0.027 * settle * shift

    torso.copy(b.hips.quaternion).multiply(b.spine.quaternion).invert()
    // The open palm turns up first to collect the spell. Guide it out
    // of the staff's path in an arc, then unwind the fingers separately
    // from the weighted wrist. Leave the authored release marks intact.
    const cradle = smoothstep(t, 0.008, 0.118) * (1 - smoothstep(t, 0.118, 0.33))
    const guide = smoothstep(t, 0.15, 0.267) * (1 - smoothstep(t, 0.267, 0.385))
    const relax = smoothstep(t, 0.451, 0.635) * (1 - smoothstep(t, 0.635, 0.88))
    const targets = marks[spell] ?? marks[0]
    const drift = recovery[spell] ?? recovery[0]
    const clear = smoothstep(t, 0.4, 0.544) * (1 - smoothstep(t, 0.544, 0.806))
    const coast = smoothstep(t, 0.43, 0.618) * (1 - smoothstep(t, 0.618, 0.891))
    const lag = smoothstep(t, 0.49, 0.675) * (1 - smoothstep(t, 0.675, 0.96))
    for (let i = 0; i < 2; i++) {
      const start = gather[i],
        end = targets[i]
      const path = i === 0 ? extend : high ? extend : smoothstep(t, 0.154, 0.425)
      const ease = i === 0 ? extend : snap
      const follow = trail * (high ? 0.55 : 1)
      const arc = 4 * path * (1 - path)
      reach(
        b,
        i ? 1 : -1,
        weight * free,
        lerp(start[0], end[0], path) +
          (i ? 0.103 : -0.096) * arc -
          (i ? 0.063 : 0.11 * direction) * follow +
          (i ? 0.068 * cradle + drift[0] * coast : 0.094 * cradle - 0.058 * guide - 0.061 * clear),
        lerp(start[1], end[1], path) +
          (high ? 0 : 0.109 * arc) -
          0.128 * follow -
          (i ? 0.044 : 0.021) * settle +
          (i ? 0.036 * cradle + drift[1] * coast : 0.087 * guide - 0.053 * relax - 0.067 * clear),
        lerp(start[2], end[2], path) - 0.063 * follow + (i ? drift[2] * coast : 0.043 * guide - 0.078 * relax),
        lerp(start[3], end[3], ease) + (i ? 0.127 : 0.165) * follow + (i ? 0.088 : -0.124) * settle,
        lerp(start[4], end[4], ease) + (i ? -0.132 * follow : 0.36 * sweep),
        lerp(start[5], end[5], ease) +
          (i
            ? 0.133 * follow - 0.117 * settle + drift[3] * lag
            : -0.28 * sweep + 0.146 * settle + 0.57 * cradle - 0.27 * relax),
      )
    }
    b['hand-1'].rotateY(-0.19 * sweep * free)
  }
  return { prepare, apply }
}

// Sit over the rear leg at full draw. The shoulder and chin remain
// anchored until the string slips free. Move the entire bow rig together
// to preserve the nock and both string lengths through the recoil.
export function braceBow(b, { draw, loose, coil }, speed, fall) {
  const free = 1 - fall
  const planted = free * (1 - speed)
  b.hips.position.z += (0.079 * loose - 0.087 * draw) * planted
  b.hips.position.x += (0.049 * draw - 0.035 * loose) * planted
  b.hips.position.y -= (0.049 * coil + 0.025 * loose) * planted
  b.spine.rotation.z += (0.09 * draw - 0.072 * loose) * free
  b.head.rotation.z += (-0.22 * draw + 0.061 * loose) * free
  b.head.rotation.x += (0.074 * draw - 0.048 * loose) * free
}
