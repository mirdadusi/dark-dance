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
  return (stride, speed, fall, distance, crouch, across, ahead, lunge, ground, dt, stance) => {
    const support = lerp(0.485, 0.285, speed)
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
      const rise = swing ** 1.3 * (0.29 + 0.131 * cos(PI * lift))
      const strafe = (forward * distance * speed * across * scale.y) / scale.x
      const span = 0.224 + 0.047 * Math.abs(across) - 0.058 * speed
      const x = side * Math.max(0.11, span + side * strafe * 0.79)
      // Let the forward foot step into the lunge and keep the rear heel
      // under the body. A braced foot stays still under an incoming hit.
      const step = stance ? (side < 0 ? stance.advance : 0) : (side < 0 ? 1.59 : -0.22) * lunge
      const z = lerp(side * -0.084, (forward * distance * ahead * scale.y) / scale.z, speed) + step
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
      goal.set(x, 0.134 + f.level + rise * speed + (liftBoot ? stance.lift : 0), z)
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
      leg.quaternion.copy(hips.quaternion).invert().multiply(upper)
      knee.quaternion.copy(upper).invert().multiply(lower)
      desired.setFromEuler(angles.set(f.pitch, side * (0.131 + 0.067 * crouch) * (1 - speed), 0))
      foot.quaternion.copy(lower).invert().multiply(desired)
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
  const pose = { step: 0, cross: 0, wind: 0, swing: 0, reach: 0, draw: 0, loose: 0, shaft: 1 }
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

export function locomotion(phase, scale, boss) {
  let stride = phase,
    pace = 0,
    across = 0,
    ahead = 1
  return (moving, velocity, dt, bearing = 0, height = scale) => {
    across = damp(across, moving ? sin(bearing) : 0, 17, dt)
    ahead = damp(ahead, moving ? cos(bearing) : 1, 17, dt)
    // Smooth displacement so a network snapshot never stops a step half way.
    pace = damp(pace, moving ? clamp(velocity ?? 5.8, 0, 6.6) : 0, 14, dt)
    // A remote mage can change lineage between snapshots. Reuse the
    // phase, but shorten the support interval for their new leg length.
    const relative = pace / height
    const speed = clamp(relative / (boss ? 1.45 : 3.5), 0, 1)
    const frequency = clamp(0.72 + relative * 0.24, 0.65, 2.2) * clamp(relative / 0.85, 0, 1)
    // During stance the foot must travel back by exactly the distance
    // the body advances. Matching the cadence to that interval removes
    // the slow walk's forward slide without overstriding at a sprint.
    const support = lerp(0.485, 0.285, speed)
    const length = (relative * support) / Math.max(0.001, frequency)
    const distance = clamp(length / Math.max(0.001, 0.79 * speed), 0, 1.94)
    stride += dt * tau * frequency
    return { stride, distance, speed, across, ahead }
  }
}

// A blink consists of a fast closing stroke and a softer recovery. Speech
// uses short clusters with breath rests. The chin leads the gesture while
// attention settles first at the eyes, then at the neck and shoulders.
export function expression(phase) {
  let speech = 0,
    focus = 0,
    phrase = 0,
    gesture = 0
  const follow = spring(0, 12, 16)
  return (time, dt, talking, gaze = 0) => {
    const t = time + phase
    const cycle = t + sin(0.83 * t) * 0.35
    const blinkAt = (p) => Math.max(0, 1 - Math.abs(p) / 0.118) ** 1.4
    const blink = Math.max(blinkAt((cycle % 4.17) - 2.27), blinkAt((cycle % 9.27) - 6.82))
    // Start the first phrase on a fresh breath, independent of how long
    // the character has been walking or how late the conversation began.
    phrase = talking ? phrase + dt : 0
    const voice = phrase + 0.036 * sin(phase)
    const syllable =
      0.5 + 0.31 * sin(24.4 * voice) + 0.21 * sin(15.7 * voice + 0.3) + 0.12 * sin(36.8 * voice - 0.24)
    const breath = clamp(0.65 + 0.88 * cos(2 * phrase - 0.31 * sin(phrase * 3.1)), 0, 1)
    speech = damp(speech, talking ? 1 : 0, 12, dt)
    focus = damp(focus, clamp(gaze, -0.71, 0.71), 18, dt)
    const look = follow(focus, dt)
    const jaw = speech * breath * clamp(syllable, 0, 1)
    const nod = speech * (0.049 * sin(t * 4.3) + 0.036 * sin(t * 2.7 + 0.23))
    const brow = speech * (0.004 * cos(t * 4.26) + 0.002 * breath)
    const shift = clamp(6 * sin(1.82 * t) + 0.36, -1, 1) * 0.0011 + clamp(focus - look, -0.2, 0.2) * 0.012
    gesture = damp(gesture, speech * clamp(0.2 + 0.81 * cos(t * 2.5 + 0.61 * sin(t * 1.3)), 0, 1), 6.5, dt)
    return { blink, speech, jaw, nod, brow, shift, gesture, look }
  }
}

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
    mage = kind === 'mage',
    ghost = kind === 'wraith'
  const grip = spring(0, boss ? 19 : 31, boss ? 19 : 27)
  const trunk = spring(0, 24, 24)
  const palm = spring(0, 18, 19)
  const tilt = spring(0, 21, 21)
  const down = spring(0, 27, 25)
  const fin = spring(0, 10, 12)
  // Follow the power envelope, including when a second cast replaces
  // a gesture before it has settled. The uneven arc is visual only.
  const wrist = (mage || ghost) && spring(0, 25, 28)
  const fingers = mage && spring(0, 23, 24)
  let lastCast = 0,
    sweep = -1
  const { smoothstep } = MathUtils
  const impulse = (t, start, peak, finish) => smoothstep(t, start, peak) * (1 - smoothstep(t, peak, finish))
  return (time, dt, params, speed, fall, stagger, flinch, wind, swing) => {
    const { cast = 0, spell, phase = 0, intro = 0 } = params
    const t = 1 - clamp(cast, 0, 1)
    const free = 1 - fall
    const bolt = mage && spell === 0,
      fire = mage && spell === 1,
      nova = mage && spell === 2,
      blink = mage && spell === 3,
      tempest = mage && spell === 4
    if (cast > lastCast + 0.18) sweep *= -1
    lastCast = cast
    const force = mage ? (fire ? 1 : bolt ? 0.66 : blink ? 0.64 : 0.84) : ghost ? 0.67 : 1
    const pause = abyss == null ? 0 : phase === 0 ? smoothstep(intro, 1.94, 3.78) : 0
    const roar =
      abyss == null ? 0 : phase === 0 ? impulse(intro, 0.21, 1.3, 2.88) : impulse(intro, 0, 0.62, 1.2)
    const thrust = mage ? impulse(t, 0, 0.115, fire ? 0.38 : 0.31) : swing
    const settle = mage ? impulse(t, 0.23, fire ? 0.55 : 0.48, 1) : wind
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
    b.spine.rotation.x += (blink ? 0.52 : tempest ? -0.22 : 0.191) * push + 0.46 * pause - 0.33 * roar
    b.spine.rotation.y -= (slash ? 0.71 : 0.317) * intent + 0.17 * pause
    b.spine.rotation.z += 0.11 * push - 0.1 * load
    b.head.rotation.x += 0.093 * load + 0.274 * pause - 0.221 * roar - 0.13 * push
    b.head.rotation.y += (slash ? 0.63 : 0.252) * follow - 0.1 * pause
    b.head.rotation.z -= 0.122 * push
    // Keep the staff's blade tracking the target, with an outward arc for
    // the reaper. Each shoulder leads its own elbow and the hand lags.
    const arm = b.arm1
    const raised = 0.91 * roar + (tempest ? 0.29 : 0) * follow
    arm.rotation.x += -0.23 * intent - raised + 0.23 * pause + 0.24 * flinch
    arm.rotation.z += (nova ? 0.62 : 0.191) * intent + 0.28 * roar + 0.085 * load
    arm.rotation.y += (slash ? 0.68 : 0.27) * intent
    b.elbow1.rotation.x += 0.233 * follow - 0.213 * plant - 0.097 * raised
    b.hand1.rotation.z += (slash ? 0.68 : 0.23) * (intent - follow) - 0.28 * roar
    b.hand1.rotation.x += 0.36 * (intent - follow) + 0.27 * raised
    b['arm-1'].rotation.x -= (fire ? 0.56 : 0.19) * push + 0.77 * roar - 0.228 * pause
    b['arm-1'].rotation.z -= (nova ? 0.61 : 0.206) * intent + 0.845 * roar
    b['elbow-1'].rotation.x += (fire ? 0.72 : 0.32) * intent + 0.21 * load
    b['hand-1'].rotation.z -= 0.412 * follow + 0.36 * roar
    b['digits-1'].rotation.z += (mage ? 0.36 : 0.18) * (intent - follow) - 0.43 * roar
    if (mage) {
      // Let the fingertips lead the cast. The wrist rolls over a beat
      // later and the elbow yields during recovery. Wider casts open
      // the palm outwards, while the bolt drives straight through.
      const snap = (intent - follow) * free
      b['arm-1'].rotation.y += (nova ? -0.53 : 0.29) * push
      b['elbow-1'].rotation.z -= 0.27 * snap
      b['hand-1'].rotation.x += 0.61 * snap - 0.29 * follow
      b['hand-1'].rotation.y += (nova || tempest ? 0.64 : -0.36) * follow
      b['digits-1'].rotation.x = -0.51 * snap + 0.21 * follow
      b['digits-1'].rotation.z -= 0.39 * push
      // Turn the empty hand through a different arc on each stroke.
      // Rotation starts at the shoulder and runs through the wrist to
      // the fingers. The staff remains aligned with the actual shot.
      const orbit = impulse(t, 0.012, 0.34, 0.87) * free
      const angle = nova ? -0.91 : blink ? 0.58 : tempest ? -0.75 : sweep * (fire ? 0.87 : 0.69)
      const sweepArm = orbit * angle
      const turn = wrist(sweepArm, dt)
      const loose = fingers(turn, dt)
      b['arm-1'].rotation.z -= sweepArm * 0.26
      b['arm-1'].rotation.y += sweepArm * 0.36
      b['elbow-1'].rotation.y -= turn * 0.16
      b['hand-1'].rotation.y += turn * 0.57
      b['hand-1'].rotation.z -= 0.68 * (turn - loose)
      b['digits-1'].rotation.x += 0.46 * loose
      b['digits-1'].rotation.z += 0.24 * (turn - loose)
      b.spine.rotation.z -= 0.083 * sweepArm
      b.head.rotation.z += 0.064 * sweepArm
      // A sharp exhale at release, narrowed eyelids under load.
      b.jaw.rotation.x += 0.073 * plant + 0.102 * stagger
      b.lids.scale.y *= 1 - clamp(0.19 * plant + 0.34 * flinch, 0, 0.5)
      b.brow.position.y -= 0.0025 * plant
    } else if (ghost) {
      // Each strike starts at a different shoulder. Fold the wing on
      // the reaching side and extend the opposite one to check the roll.
      const cross = wrist(sweep * (swing - 0.18 * wind) * free, dt)
      b.spine.rotation.y += 0.58 * cross + 0.49 * swing
      b.head.rotation.y -= 0.49 * cross + 0.47 * swing
      b.spine.rotation.z += 0.16 * cross
      b.hips.position.x -= 0.107 * cross
      const sway = fin(0.47 * push - 0.48 * stagger, dt)
      for (const s of [-1, 1]) {
        const wind = sin(time * 2.6 + s * 1.5)
        b['arm' + s].rotation.x += 0.31 * cross * s
        b['elbow' + s].rotation.x -= 0.39 * cross * s
        b['hand' + s].rotation.z += 0.24 * cross
        b['digits' + s].rotation.z -= 0.27 * cross
        b['fin' + s].rotation.set(
          sway - 0.18 * speed + 0.066 * wind,
          s * (0.06 + 0.29 * speed - 0.27 * sway + 0.083 * wind) + 0.3 * cross,
          s * (0.135 * wind + 0.42 * sway - 0.39 * fall),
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
  const stance = { advance: 0, lift: 0, pitch: 0 }
  return (cast, spell, pose, speed, fall) => {
    const t = 1 - clamp(cast, 0, 1)
    const free = (1 - speed) * (1 - fall)
    const step = knight ? pose.step : smoothstep(t, 0, 0.29) * (1 - smoothstep(t, 0.63, 1))
    const span = knight ? 0.189 : stepLength[spell] ?? 0.115
    const lift = sin(step * PI) * free
    stance.advance = step * span * free
    stance.lift = lift * (knight ? 0.081 : 0.058)
    stance.pitch = lift * (step - 0.51) * 0.68
    if (step > 0) {
      // Counterbalance the drawing arm, then drive the heel down as the
      // fingers roll open. Heavy blades drag the off-side shoulder back.
      const plant = step * free
      const recoil = knight ? pose.cross : smoothstep(t, 0.096, 0.27) * (1 - smoothstep(t, 0.31, 0.74))
      b.hips.position.x += lift * 0.044 - plant * 0.038
      b.hips.position.y -= lift * 0.028 + plant * 0.013
      b.hips.rotation.z += 0.076 * lift - 0.048 * plant
      b.spine.rotation.z += 0.029 * plant - 0.054 * lift
      b['arm-1'].rotation.y += knight ? 0.27 * recoil : 0.34 * lift
      if (!knight) {
        const open = spell === 4 || spell === 2
        b.spine.rotation.y += 0.179 * lift - 0.132 * recoil
        b.head.rotation.y -= 0.151 * lift - 0.113 * recoil
        b['arm-1'].rotation.x -= (open ? 0.265 : 0.158) * lift
        b['elbow-1'].rotation.x += 0.45 * recoil
        b['hand-1'].rotation.y -= (open ? 0.56 : 0.35) * recoil
        b['digits-1'].rotation.x -= 0.33 * lift
        b.arm1.rotation.y += 0.172 * recoil - 0.096 * lift
        b.elbow1.rotation.x -= 0.23 * lift
        b.hand1.rotation.z += 0.29 * lift - 0.18 * recoil
        b.hand1.rotation.x += 0.15 * recoil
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
      const along = s > 0 ? thrust : open ? delayed : -0.62 * delayed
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
