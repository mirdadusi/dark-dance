import { setRelativeRotation } from './joint-rotation.js'
import { bootClearance } from './river-motion.js'
import { MathUtils, Vector3, Quaternion, Euler } from 'three'

const { sin, cos, atan2, abs, PI } = Math
const tau = PI * 2
const { damp, lerp, clamp } = MathUtils

// A pair of damped rotational springs transfers motion from the shoulders
// through the mantle into the hem. Substeps keep the same response during
// a slow frame as at 60 fps. All angles here are in radians.
function spring(rest, frequency, friction) {
  let value = rest,
    velocity = 0
  return (desired, dt) => {
    const n = Math.ceil(Math.min(dt, 0.1) * 90)
    const h = Math.min(dt, 0.1) / Math.max(1, n)
    for (let i = 0; i < n; i++) {
      velocity += ((desired - value) * frequency * frequency - friction * velocity) * h
      value += velocity * h
    }
    return value
  }
}

export function drapery(b, phase) {
  const lift = spring(0.13, 14, 16),
    drag = spring(0, 8.5, 9),
    twist = spring(0, 11, 13)
  const corners = [spring(0, 13, 9), spring(0, 12, 8.5)]
  let yaw
  return (heading, time, dt, run, attack, step, fall) => {
    const turn = heading - (yaw ?? heading)
    yaw = heading
    const rate = atan2(sin(turn), cos(turn)) / Math.max(0.01, dt)
    const gust = 0.41 + 0.29 * sin(time * 1.73 + phase) + 0.21 * sin(time * 2.7 + phase * 0.6)
    const high = lift(0.06 + run * 0.3 + (1 - run) * gust * 0.17 + 0.115 * attack, dt)
    const low = drag(0.07 + 0.24 * run + (high - 0.3) * 0.45 + 0.16 * gust, dt)
    const swing = twist(clamp(-rate * 0.095, -0.7, 0.7), dt)
    const wave = time * (2.7 + gust * 0.05) + phase
    // Keep a fallen cloak on the floor instead of rotating it through the stone.
    b.mantle.rotation.set(
      high * (1 - fall) + 0.036 * sin(wave) + 0.51 * fall,
      -0.08 * sin(wave) + 0.45 * swing,
      0.028 * cos(wave),
    )
    b.hem.rotation.set(
      low * (1 - fall) + 0.096 * step + 0.076 * sin(wave - 1.6) - 0.43 * fall,
      0.14 * sin(wave - 0.8) + 0.55 * swing,
      0.062 * cos(wave - 0.8),
    )
    for (const sign of [-1, 1]) {
      const t = wave - sign * 1.2
      const trail = corners[sign > 0 ? 1 : 0](
        0.25 * (low - high) + 0.36 * swing + 0.104 * step * sign + 0.18 * attack,
        dt,
      )
      b['train' + sign].rotation.set(
        (0.18 * sin(t * 1.35) + trail + 0.108 * run) * (1 - fall),
        sign * (0.129 * cos(1.184 * t) - trail) * (1 - fall),
        0.107 * sin(t * 1.24 - 0.71) + trail * 0.67,
      )
      b['tail' + sign].rotation.set(
        -0.09 - 0.28 * run + 0.14 * sin(t) + 0.15 * step * sign,
        0.21 * cos(t) + 0.34 * swing,
        sign * (0.068 + 0.071 * run) + 0.139 * gust * sin(t + 1.6),
      )
    }
    return swing
  }
}

// Plan both ankle targets in actor space, independent of hip twist and
// recoil. Solve the knee against the actual lengths of the two bones. No
// matrix world updates or scene raycasts are needed in the animation loop.
const socket = new Vector3(),
  axis = new Vector3(),
  bend = new Vector3(),
  thigh = new Vector3(),
  shin = new Vector3(),
  rest = new Vector3()
const upper = new Quaternion(),
  lower = new Quaternion(),
  desired = new Quaternion(),
  angles = new Euler()

export function footfall(b, root, scale) {
  const feet = [-1, 1].map((side) => {
    const leg = b['leg' + side],
      knee = b['knee' + side],
      foot = b['foot' + side]
    return {
      side,
      leg,
      knee,
      foot,
      a: knee.position.length(),
      c: foot.position.length(),
      goal: new Vector3(),
      level: 0,
      pitch: 0,
    }
  })
  const hips = b.hips
  return (stride, speed, fall, distance, crouch, across, ahead, lunge, ground, dt, stance, depth) => {
    // A sidestep needs room on each side of the pelvis. Clamping a
    // moving ankle at the centreline drags its boot over the ground.
    // Shorten distance and support time together to keep foot velocity
    // equal and opposite to travel even on a diagonal.
    const lateral = abs(0.79 * distance * speed * across * scale.y / scale.x)
    const fraction = lateral > 0.46 ? 0.46 / lateral : 1
    const support = lerp(0.485, 0.285, speed) * fraction
    const span = Math.max(0.224 - 0.058 * speed, 0.104 + 0.5 * lateral * fraction)
    const facing = root.rotation.y
    const cs = cos(facing),
      sn = sin(facing)
    const upright = 1 - fall
    const original = hips.position.y
    let ceiling = original
    for (const f of feet) {
      const { side, goal, leg, a, c } = f
      const phase = (((stride / tau + (side < 0 ? 0.5 : 0)) % 1) + 1) % 1
      const lift = Math.max(0, (phase - support) / (1 - support))
      const swing = sin(PI * lift)
      const forward =
        phase < support ? (0.5 - phase / support) * 0.79 : -0.395 * cos(PI * lift) - 0.107 * sin(tau * lift)
      const rise = swing ** 1.3 * (0.29 + 0.131 * cos(PI * lift)) + bootClearance(depth,lift)
      const travel = forward * distance * speed * fraction * scale.y
      const spread = side < 0 ? (stance?.spread ?? 0) : 0
      const x = side * (span + spread) + travel * across / scale.x
      // Let the forward foot step into the lunge and keep the rear heel
      // under the body. A braced foot stays still under an incoming hit.
      const step = stance ? (side < 0 ? stance.advance : 0) : (side < 0 ? 1.59 : -0.22) * lunge
      // Roll the rear boot around the ball of the foot. Moving the ankle
      // along the same arc as its pitch keeps the toe on the terrain.
      const heel = side > 0 ? (stance?.heel ?? 0) : 0
      const roll = heel ? 0.19 * (1 - cos(heel)) : 0
      const z = side * -0.084 * (1 - speed) + travel * ahead / scale.z + step + roll
      let level = 0
      if (ground && upright > 0.9) {
        const y = ground(
          root.position.x + cs * x * scale.x + sn * z * scale.z,
          root.position.z - sn * x * scale.x + cs * z * scale.z,
        )
        level = clamp((Math.max(-0.73, y) - root.position.y) / scale.y, -0.184, 0.19)
      }
      f.level = damp(f.level, level, 31, dt)
      f.pitch = 1.31 * swing * (1 - lift) * speed
      const liftBoot = stance && side < 0
      if (liftBoot) f.pitch += stance.pitch
      if (heel) f.pitch += heel
      const height = liftBoot ? stance.lift : heel ? 0.19 * sin(heel) : 0
      goal.set(x, 0.134 + f.level + rise * speed + height, z)
      socket.copy(leg.position).applyQuaternion(hips.quaternion)
      const dx = x - socket.x - hips.position.x,
        dz = z - socket.z - hips.position.z
      const reach = a + c - 0.002
      const vertical = Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz))
      ceiling = Math.min(ceiling, goal.y - socket.y + vertical)
    }
    // During the airborne part of a run the trailing heel can leave the
    // floor. At rest sink just enough to avoid stretching either knee.
    hips.position.y -= Math.min(0.18, original - ceiling) * upright * (1 - speed * 0.69)
    for (const f of feet) {
      const { leg, knee, foot, goal, a, c, side } = f
      socket.copy(leg.position).applyQuaternion(hips.quaternion).add(hips.position)
      axis.copy(goal).sub(socket)
      // Blend to an extended leg as a dead actor rotates onto the ground.
      axis.y = Math.min(-0.31, axis.y)
      const d = clamp(axis.length(), abs(a - c) + 0.001, a + c - 0.0004)
      axis.normalize()
      const along = (a * a + d * d - c * c) / (2 * d)
      bend.set(side * (0.19 + 0.28 * crouch), 0, 1)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      thigh
        .copy(axis)
        .multiplyScalar(along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)))
      shin.copy(axis).multiplyScalar(d).sub(thigh)
      upper.setFromUnitVectors(rest.copy(knee.position).normalize(), thigh.normalize())
      lower.setFromUnitVectors(rest.copy(foot.position).normalize(), shin.normalize())
      setRelativeRotation(leg, hips.quaternion, upper)
      setRelativeRotation(knee, upper, lower)
      desired.setFromEuler(angles.set(f.pitch, side * (0.131 + 0.067 * crouch) * (1 - speed), 0))
      setRelativeRotation(foot, lower, desired)
      if (fall > 0.0001) {
        leg.quaternion.slerp(desired.setFromEuler(angles.set(-0.08, side * 0.11, side * 0.09)), fall)
        knee.quaternion.slerp(desired.setFromEuler(angles.set(0.13, 0, 0)), fall)
        foot.quaternion.slerp(desired.setFromEuler(angles.set(0.25, 0, 0)), fall)
      }
    }
  }
}

// Second-order recoil lets the chest take a blow first, then the head
// follows. Damping keeps rapid hits from snapping or accumulating.
export function reaction() {
  const shoulders = spring(0, 32, 31)
  const neck = spring(0, 24, 21)
  const side = spring(0, 29, 29)
  const back = spring(0, 32, 31)
  const head = spring(0, 23, 21)
  return (hit, dt, bearing = 0) => {
    const stagger = shoulders(hit, dt)
    const lateral = side(hit * sin(bearing), dt)
    const recoil = back(hit * cos(bearing), dt)
    return { stagger, flinch: neck(stagger, dt), lateral, recoil, whip: head(lateral, dt) }
  }
}

// A monster telegraphs until the simulation releases the strike. Continue
// through the contact frame rather than reversing as the countdown expires.
// The elapsed seconds after release are independent of the wind-up duration.
export function attackTrack(kind, chopping) {
  const { smoothstep } = MathUtils
  const heavy = kind === 'warden'
  const bow = kind === 'archer'
  let elapsed = 1,
    direction = 1
  const pose = {
    step: 0,
    cross: 0,
    wind: 0,
    swing: 0,
    reach: 0,
    draw: 0,
    loose: 0,
    shaft: 1,
    direction,
    coil: 0,
    drive: 0,
  }
  return (remaining, dt, cancelled) => {
    const armed = remaining > 0 && !cancelled
    const t = 1 - clamp(remaining, 0, 1)
    if (armed && elapsed >= 0) direction *= -1
    elapsed = cancelled ? 1 : armed ? -1 : elapsed < 0 ? 0 : Math.min(1, elapsed + dt)
    const raise = armed ? smoothstep(t, 0, bow ? 0.53 : 0.39) : 1
    const strike = armed ? smoothstep(t, bow ? 0.17 : 0.64, bow ? 0.84 : 1) : 1
    const recover = 1 - smoothstep(elapsed, 0.045, heavy ? 0.46 : 0.32)
    pose.step = cancelled ? 0 : smoothstep(t, 0.44, 0.899) * (1 - smoothstep(elapsed, 0.079, 0.341))
    pose.cross = direction * smoothstep(elapsed, 0.035, 0.129) * (1 - smoothstep(elapsed, 0.138, 0.385))
    // Shift onto the rear foot, then drive through contact. The recoil
    // starts on the actual release snapshot. Cancellation skips it.
    pose.direction = direction
    pose.coil = armed ? smoothstep(t, 0.06, 0.54) * (1 - smoothstep(t, 0.54, 0.96)) : 0
    pose.drive = smoothstep(t, 0.57, 0.995) * (1 - smoothstep(elapsed, 0.032, heavy ? 0.36 : 0.26))
    pose.reach = raise * recover
    pose.wind = chopping ? raise * (1 - strike) : 0
    pose.swing = chopping ? strike * recover : 0
    if (bow) {
      // Fingers slip off the nock before the drawing hand returns. The
      // bow stays raised as the string returns and the spent shaft leaves.
      pose.draw = strike * (1 - smoothstep(elapsed, 0, 0.046))
      pose.loose = smoothstep(elapsed, 0, 0.046) * (1 - smoothstep(elapsed, 0.102, 0.31))
      pose.shaft = 1 - smoothstep(elapsed, 0, 0.046) + smoothstep(elapsed, 0.245, 0.39)
    }
    return pose
  }
}

const cadence = (speed) => clamp(0.72 + speed * 0.24, 0.65, 2.2) * clamp(speed / 0.85, 0, 1)

// One reusable clock per rig. Each gait supplies cycles per second for
// body-relative speed and a response rate in inverse seconds.
export function strideClock(phase, cycles, response) {
  const state = { stride: phase, pace: 0 }
  return (target, dt, height = 1) => {
    let { stride, pace } = state
    // Integrate the cadence halfway through each small interval. Using
    // end-of-frame speed for the full step makes a slow display skip
    // ahead on acceleration and lag behind on braking.
    if (Math.abs(pace - target) < 0.0001) {
      pace = target
      stride += dt * tau * cycles(pace / height)
    } else {
      const n = clamp(Math.ceil(dt * 120), 1, 12)
      const h = dt / n, decay = Math.exp(-0.5 * response * h)
      for (let i = 0; i < n; i++) {
        const mid = target + (pace - target) * decay
        stride += h * tau * cycles(mid / height)
        pace = target + (mid - target) * decay
      }
    }
    state.pace = pace
    state.stride = stride
    return state
  }
}

export function locomotion(phase, scale, boss) {
  const advance = strideClock(phase, cadence, 14)
  let across = 0, ahead = 1
  return (moving, velocity, dt, bearing = 0, height = scale) => {
    across = damp(across, moving ? sin(bearing) : 0, 17, dt)
    ahead = damp(ahead, moving ? cos(bearing) : 1, 17, dt)
    const target = moving ? clamp(velocity ?? 5.8, 0, 6.6) : 0
    const { stride, pace } = advance(target, dt, height)
    // A remote mage can change lineage between snapshots. Reuse the
    // phase, but shorten the support interval for their new leg length.
    const relative = pace / height
    const speed = clamp(relative / (boss ? 1.45 : 3.5), 0, 1)
    const frequency = cadence(relative)
    // During stance the foot must travel back by exactly the distance
    // the body advances. Matching the cadence to that interval removes
    // the slow walk's forward slide without overstriding at a sprint.
    const support = lerp(0.485, 0.285, speed)
    const length = (relative * support) / Math.max(0.001, frequency)
    const distance = clamp(length / Math.max(0.001, 0.79 * speed), 0, 1.94)
    return { stride, distance, speed, across, ahead }
  }
}

export { expression } from './expression.js'

// The hand trails a committed stroke. Compare driver and spring to get
// a signed load as the arm accelerates, then the opposite on release.
export function followThrough(heavy) {
  const grip = spring(0, heavy ? 14 : 22, heavy ? 18 : 26)
  return (drive, dt) => clamp(drive - grip(drive, dt), -0.76, 0.76)
}

// Heel contact compresses the pelvis before the trunk catches up.
// Counter-rotation through the shoulders and neck stabilizes the eyes.
export function weightShift() {
  const fall = spring(0, 37, 29)
  const roll = spring(0, 21, 24)
  const ease = spring(0, 15, 19)
  return (stride, speed, step, attack, down, dt) => {
    const stance = speed * (1 - down)
    const impact = fall(Math.max(0, cos(2 * stride - 0.37)) ** 3 * 0.021 * stance, dt)
    const bank = roll(0.071 * sin(stride + 0.27) * stance * (1 - 0.63 * attack), dt)
    const pitch = ease(0.068 * step + 0.13 * attack, dt) - 0.13 * attack
    return { impact, bank, pitch: pitch * (1 - down) }
  }
}

// The queen fans out her fins during the wind-up. The king pulls his
// wings in on impact. The bony leading edge follows a damped hinge.
export function pinions(b, cave) {
  const fold = spring(0.25, 11, 13),
    heave = spring(0, 14, 12)
  return (t, dt, wind, swing, attack, breath, stagger, fall) => {
    const v = cave === 0 ? 0.12 : 0.29
    const flex = fold(v - 0.26 * wind + 0.56 * swing + 0.34 * stagger + 0.52 * fall, dt)
    const rise = heave(0.18 * wind - 0.36 * swing - 0.32 * stagger - 0.56 * fall, dt)
    for (const s of [-1, 1]) {
      const wing = b['fin' + s]
      wing.rotation.set(
        0.081 * breath - 0.242 * stagger,
        s * (flex + 0.047 * sin(t * 1.564 + 0.37 * s)),
        s * (rise + 0.067 * breath),
      )
    }
    b.jaw.rotation.x = (0.111 + 0.083 * breath + 0.161 * attack + 0.327 * wind + 0.166 * stagger) * (1 - fall)
    b.head.rotation.x -= rise * 0.62
    b.head.rotation.y += 0.045 * sin(t * 1.435)
  }
}

// Stopping carries the torso and hips past the planted ankle. Spring back
// toward the supporting side as the rear foot catches the body.
export function footPlant() {
  const stride = spring(0, 16, 16),
    balance = spring(0, 13, 16)
  return (b, speed, dt, stagger, fall, gait, action) => {
    const drive = clamp(speed - stride(speed, dt), -0.72, 0.7)
    const side = balance(0.035 * gait + 0.05 * stagger, dt)
    const check = (1 - fall) * (1 - 0.66 * action)
    b.hips.position.z -= drive * 0.06 * check
    b.hips.position.y -= Math.abs(drive) * 0.062 * check
    b.spine.rotation.x += drive * 0.16 * check
    b.head.rotation.x -= drive * 0.113 * check
    b.hips.position.x += side * check
    b.spine.rotation.z += side * 0.46 * check
  }
}

// High casts use a different stance in each tradition. The shoulder lift,
// wrist roll and counter-rotation are added to the existing staff motion.
const castingForms = {
  fire: [-0.62, 0.29, 0.16, -0.19, -0.18],
  ice: [0.34, 0.66, -0.16, -0.58, 0.23],
  death: [-0.47, -0.15, -0.26, 0.17, -0.37],
  storm: [-0.75, 0.45, 0.39, 0.2, 0.29],
  blood: [0.49, -0.51, 0.34, -0.33, 0.16],
  time: [-0.21, 0.26, -0.36, -0.37, -0.31],
}
export function schoolPose(b, school, power, load) {
  const [rise, reach, twist, roll, lean] = castingForms[school]
  const stroke = power - 0.33 * load
  b['arm-1'].rotation.x += rise * stroke
  b['arm-1'].rotation.z -= reach * stroke
  b['elbow-1'].rotation.x += roll * stroke
  b['hand-1'].rotation.z += roll * stroke
  b['arm1'].rotation.z += 0.39 * reach * power
  b['hand1'].rotation.z -= lean * power
  b.spine.rotation.y += twist * power
  b.spine.rotation.x += lean * 0.41 * power
  b.head.rotation.y -= 0.53 * twist * power
  b.head.rotation.x -= lean * 0.33 * power
}

// Combat clips use the remaining fraction sent by the simulation. The
// shoulder, hip and wrist have independent recovery times, so rapid recasts
// continue from the previous stance. No blend changes hit timing or aim.
export function combatMotion(b, kind, abyss) {
  const boss = kind === 'warden',
    ghost = kind === 'wraith'
  const grip = spring(0, boss ? 19 : 31, boss ? 19 : 27)
  const trunk = spring(0, 24, 24)
  const palm = spring(0, 18, 19)
  const tilt = spring(0, 21, 21)
  const down = spring(0, 27, 25)
  const fin = spring(0, 10, 12)
  // Follow the power envelope, including when a second cast replaces
  // a gesture before it has settled. The uneven arc is visual only.
  const wrist = ghost && spring(0, 25, 28)
  const { smoothstep } = MathUtils
  const impulse = (t, start, peak, finish) => smoothstep(t, start, peak) * (1 - smoothstep(t, peak, finish))
  return (time, dt, params, speed, fall, stagger, flinch, pose) => {
    const { phase = 0, intro = 0 } = params
    const { direction, coil, drive, swing: thrust, wind: settle } = pose
    const free = 1 - fall
    const force = ghost ? 0.67 : 1
    const pause = abyss == null ? 0 : phase === 0 ? smoothstep(intro, 1.94, 3.78) : 0
    const roar =
      abyss == null ? 0 : phase === 0 ? impulse(intro, 0.21, 1.3, 2.88) : impulse(intro, 0, 0.62, 1.2)
    const intent = grip((thrust - 0.66 * settle) * force, dt) * free
    const follow = palm((thrust - 0.25 * settle) * force, dt) * free
    const push = trunk((0.88 * thrust - 0.52 * settle) * force, dt) * free
    const plant = down((0.69 * thrust + 0.31 * settle) * force, dt) * free
    const load = tilt((0.58 * settle - 0.71 * thrust + 0.87 * stagger) * force, dt) * free
    const brace = (1 - speed) * plant
    const slash = abyss != null && abyss % 3 === 1
    b.hips.position.y -= 0.083 * plant + 0.32 * pause + 0.024 * roar
    b.hips.position.z += 0.074 * push - 0.117 * pause
    b.hips.position.x -= 0.042 * push + 0.033 * brace
    b.hips.rotation.y += 0.144 * push - 0.17 * load + 0.137 * pause
    b.spine.rotation.x += 0.191 * push + 0.46 * pause - 0.33 * roar
    b.spine.rotation.y -= (slash ? 0.71 : 0.317) * intent + 0.17 * pause
    b.spine.rotation.z += 0.11 * push - 0.1 * load
    b.head.rotation.x += 0.093 * load + 0.274 * pause - 0.221 * roar - 0.13 * push
    b.head.rotation.y += (slash ? 0.63 : 0.252) * follow - 0.1 * pause
    b.head.rotation.z -= 0.122 * push
    // Keep the staff's blade tracking the target, with an outward arc for
    // the reaper. Each shoulder leads its own elbow and the hand lags.
    const arm = b.arm1
    const raised = 0.91 * roar
    arm.rotation.x += -0.23 * intent - raised + 0.23 * pause + 0.24 * flinch
    arm.rotation.z += 0.191 * intent + 0.28 * roar + 0.085 * load
    arm.rotation.y += (slash ? 0.68 : 0.27) * intent
    b.elbow1.rotation.x += 0.233 * follow - 0.213 * plant - 0.097 * raised
    b.hand1.rotation.z += (slash ? 0.68 : 0.23) * (intent - follow) - 0.28 * roar
    b.hand1.rotation.x += 0.36 * (intent - follow) + 0.27 * raised
    b['arm-1'].rotation.x -= 0.19 * push + 0.77 * roar - 0.228 * pause
    b['arm-1'].rotation.z -= 0.206 * intent + 0.845 * roar
    b['elbow-1'].rotation.x += 0.32 * intent + 0.21 * load
    b['hand-1'].rotation.z -= 0.412 * follow + 0.36 * roar
    b['digits-1'].rotation.z += 0.18 * (intent - follow) - 0.43 * roar
    if (ghost) {
      // Each strike starts at a different shoulder. Fold the wing on
      // the reaching side and extend the opposite one to check the roll.
      const cross = wrist(-direction * (thrust - 0.18 * settle) * free, dt)
      b.spine.rotation.y += 0.58 * cross + 0.49 * thrust
      b.head.rotation.y -= 0.49 * cross + 0.47 * thrust
      b.spine.rotation.z += 0.16 * cross
      b.hips.position.x -= 0.107 * cross
      // Fold back from the target before the diving stroke. The eyes
      // stay on the target as the wings carry the reaching claw down.
      b.hips.position.z += 0.17 * drive - 0.183 * coil
      b.hips.position.y -= 0.148 * coil + 0.081 * drive
      b.spine.rotation.x += 0.13 * drive - 0.14 * coil
      b.head.rotation.x += 0.12 * coil - 0.34 * drive
      const sway = fin(0.47 * push - 0.48 * stagger, dt)
      for (const s of [-1, 1]) {
        const beat = sin(time * 2.6 + s * 1.5)
        b['arm' + s].rotation.x += 0.31 * cross * s + 0.31 * coil
        b['arm' + s].rotation.z += 0.44 * coil * s
        b['elbow' + s].rotation.x -= 0.39 * cross * s
        b['hand' + s].rotation.z += 0.24 * cross
        b['digits' + s].rotation.z -= 0.27 * cross
        b['fin' + s].rotation.set(
          sway - 0.18 * speed + 0.066 * beat + 0.57 * coil - 0.36 * drive,
          s * (0.06 + 0.29 * speed - 0.27 * sway + 0.083 * beat + 0.56 * coil - 0.33 * drive) + 0.3 * cross,
          s * (0.135 * beat + 0.42 * sway - 0.39 * fall),
        )
      }
    } else if (abyss != null) {
      const open = fin(
        0.21 + 0.125 * phase + 0.54 * roar - 0.56 * pause - 0.48 * thrust + 0.12 * settle - 0.33 * stagger,
        dt,
      )
      b.jaw.rotation.x =
        (0.055 + 0.065 * sin(time * 3.1) + 0.52 * roar + 0.29 * plant + 0.17 * stagger) * free
      for (const s of [-1, 1]) {
        const beat = sin(time * (1.71 + phase * 0.47) + 0.25 * s)
        b['fin' + s].rotation.set(
          -0.05 - 0.21 * open + 0.054 * beat,
          s * (0.63 - 0.77 * open + 0.065 * beat),
          s * (0.31 * open - 0.066 + 0.045 * beat - 0.66 * fall),
        )
      }
    }
    if (kind === 'knight' || (boss && settle)) {
      // Cock the blade on the side opposite its planned follow-through.
      // Keep the edge on the same centreline at contact on either cut.
      const diagonal = direction * coil * (boss ? 0.53 : 1)
      const planted = coil * (1 - speed)
      b.hips.position.x += 0.079 * planted
      b.hips.position.y -= 0.073 * planted
      b.hips.position.z -= 0.043 * planted
      b.spine.rotation.z -= 0.148 * diagonal
      b.head.rotation.z += 0.127 * diagonal
      b.arm1.rotation.z += 0.24 * diagonal
      b.elbow1.rotation.y += 0.315 * diagonal
      b.hand1.rotateZ(-0.52 * diagonal)
      b['arm-1'].rotation.x -= 0.38 * coil
      b['elbow-1'].rotation.x -= 0.33 * coil
      b['hand-1'].rotation.x += 0.61 * coil
    }
    // Both feet remain in contact through upper-body recoil. Slide the
    // lead ankle out into a wider lunge and let the rear knee take weight.
    return ghost ? 0 : 0.16 * brace + 0.123 * pause + 0.108 * roar
  }
}

// A lunge consists of a physical step, a planted interval, and a return.
// The pelvis transfers its weight from the supporting hip to the lead boot.
// Keep the two ankle targets independent of the upper body's recoil springs.
const stepLength = [0.105, 0.19, 0.118, 0.073, 0.148]
export function combatFootwork(b, knight) {
  const { smoothstep } = MathUtils
  const stance = { advance: 0, lift: 0, pitch: 0, spread: 0, heel: 0 }
  return (cast, spell, pose, speed, fall) => {
    const t = 1 - clamp(cast, 0, 1)
    const free = (1 - speed) * (1 - fall)
    const step = knight ? pose.step : smoothstep(t, 0, 0.29) * (1 - smoothstep(t, 0.63, 1))
    const span = knight ? 0.189 : stepLength[spell] ?? 0.115
    const lift = sin(step * PI) * free
    stance.advance = step * span * free
    stance.lift = lift * (knight ? 0.081 : 0.058)
    stance.pitch = lift * (step - 0.51) * 0.68
    stance.spread = stance.heel = 0
    if (step > 0) {
      // Counterbalance the drawing arm, then drive the heel down as the
      // fingers roll open. Heavy blades drag the off-side shoulder back.
      const plant = step * free
      b.hips.position.x += lift * 0.044 - plant * 0.038
      b.hips.position.y -= lift * 0.028 + plant * 0.013
      b.hips.rotation.z += 0.076 * lift - 0.048 * plant
      b.spine.rotation.z += 0.029 * plant - 0.054 * lift
      if (knight) b['arm-1'].rotation.y += 0.27 * pose.cross
      else if (spell === 2 || spell === 4) {
        // Frost braces low and wide. Tempest rises into the raised
        // staff. In both gestures the lead foot moves only in flight.
        const frost = spell === 2
        stance.spread = (frost ? 0.156 : 0.074) * plant
        const brace = smoothstep(t, 0.16, 0.39) * (1 - smoothstep(t, 0.47, 0.8)) * free
        b.hips.position.x -= (frost ? 0.062 : 0.03) * brace
        b.hips.position.y += (frost ? -0.047 : 0.059) * brace
        b.hips.rotation.z -= 0.045 * brace
        b.spine.rotation.z += 0.041 * brace
        if (!frost) stance.heel = brace * 0.167
      } else {
        // Push through the back foot before the staff arrives, settle
        // the heel while the lead foot is still planted.
        const blink = spell === 3
        const drive = smoothstep(t, 0.105, blink ? 0.25 : 0.37) * (1 - smoothstep(t, 0.4, 0.66))
        stance.heel = (blink ? 0.335 : spell === 1 ? 0.212 : 0.125) * drive * free
        b.hips.position.z += 0.12 * stance.heel
        b.hips.rotation.y -= 0.26 * stance.heel
        b.spine.rotation.y += 0.21 * stance.heel
      }
    }
    return stance
  }
}

// A clavicle slides up and forward as the arm rises. The two sides reach
// their maxima at different times on a throw. On a radial spell they lift
// together. Preserve an arm's original socket when returning to idle.
export function shoulderGirdle(b, mage, heavy) {
  const pulse = spring(0, heavy ? 17 : 29, heavy ? 19 : 31)
  const release = spring(0, heavy ? 14 : 22, heavy ? 16 : 21)
  const sockets = [-1, 1].map((s) => ({
    s,
    arm: b['arm' + s],
    rest: b['arm' + s].position.clone(),
  }))
  return (dt, attack, wind, swing, spell, step, hit, fall) => {
    const thrust = pulse(mage ? attack : swing - 0.75 * wind, dt)
    const delayed = release(thrust, dt)
    const open = mage && (spell === 2 || spell === 4)
    const free = 1 - fall
    for (const { s, arm, rest } of sockets) {
      const along =
        s > 0 ? (mage && !open ? 1.33 : 1) * thrust : open ? delayed : (mage ? 0.29 : -0.62) * delayed
      const lift = clamp((-arm.rotation.x - 0.39) / 1.44, 0, 1)
      // The socket follows the arc of a shoulder blade over the ribs.
      // Let the scapula follow the upper arm, then recoil on contact.
      const rise = lift * 0.039 + 0.016 * along - 0.023 * hit
      arm.position.set(
        rest.x - s * 0.015 * lift * free,
        rest.y + free * (rise + 0.008 * step * s),
        rest.z + free * (0.051 * along + 0.026 * lift - 0.022 * hit),
      )
    }
    const roll = free * (thrust - delayed) * (open ? 0.072 : 0.148)
    b.spine.rotation.z += roll
    b.head.rotation.z -= 0.78 * roll
    if (mage) {
      // A staff's weight rotates the gripping hand before the forearm
      // unwinds. The free hand stays raised a little longer on release.
      b.hand1.rotation.z -= 0.21 * (thrust - delayed) * free
      b.elbow1.rotation.y += 0.13 * delayed * free
      b['arm-1'].rotation.x -= 0.113 * delayed * free
      b['hand-1'].rotation.x += 0.24 * (thrust - delayed) * free
      b['digits-1'].rotation.y = 0.14 * (delayed - thrust) * free
    }
  }
}
