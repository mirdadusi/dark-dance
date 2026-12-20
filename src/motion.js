import { MathUtils } from 'three'

const { sin, cos, atan2, acos, hypot, PI } = Math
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

// A planted foot moves backwards at approximately ground speed. During
// recovery the heel lifts behind the body, swings through and uncurls just
// before contact. Solve the thigh and shin angles from the desired ankle
// instead of letting the ankle swing through the ground with each step.
export function footfall(b, side, stride, speed, fall, distance, crouch, across = 0, ahead = 1) {
  const phase = (((stride / tau + (side < 0 ? 0.5 : 0)) % 1) + 1) % 1
  const support = lerp(0.485, 0.285, speed)
  const lift = Math.max(0, (phase - support) / (1 - support))
  const swing = sin(PI * lift)
  const forward =
    phase < support ? (0.5 - phase / support) * 0.79 : -0.395 * cos(PI * lift) - 0.107 * sin(tau * lift)
  const rise = swing ** 1.3 * (0.29 + 0.131 * cos(PI * lift))
  // Side steps travel across the body and backwards steps reverse the
  // planted phase. Keep some daylight between the feet at full stride.
  const strafe = forward * distance * speed * across
  const x = side * Math.max(-0.086, side * strafe * 0.79) + side * 0.047 * Math.abs(across)
  const z = lerp(side * -0.084, forward * distance * ahead, speed)
  const y = Math.max(0.31, b.hips.position.y - 0.134 - rise * speed)
  const lateral = atan2(x, y)
  const bend = acos(Math.min(0.999, hypot(x, y, z) / 0.906))
  const thigh = -atan2(z, y) - bend + 0.051
  const shin = 2 * bend - 0.102
  const foot = 1.31 * swing * (1 - lift) * speed - thigh - shin - 0.024
  b['leg' + side].rotation.set(
    lerp(thigh, -0.08, fall),
    side * (0.11 + 0.074 * crouch) * (1 - speed),
    side * (0.09 + 0.089 * crouch - 0.053 * speed) + lateral * (1 - fall),
    'ZXY',
  )
  b['knee' + side].rotation.x = lerp(shin, 0.13, fall)
  b['foot' + side].rotation.set(lerp(foot, 0.25, fall), 0, -lateral * (1 - fall))
}

// Second-order recoil lets the chest take a blow first, then the head
// follows. Damping keeps rapid hits from snapping or accumulating.
export function reaction() {
  const shoulders = spring(0, 32, 31)
  const neck = spring(0, 24, 21)
  return (hit, dt) => {
    const stagger = shoulders(hit, dt)
    return { stagger, flinch: neck(stagger, dt) }
  }
}

export function locomotion(phase, scale, boss) {
  let stride = phase,
    pace = 0,
    across = 0,
    ahead = 1
  return (moving, velocity, dt, bearing = 0) => {
    across = damp(across, moving ? sin(bearing) : 0, 17, dt)
    ahead = damp(ahead, moving ? cos(bearing) : 1, 17, dt)
    // Smooth displacement so a network snapshot never stops a step half way.
    pace = damp(pace, moving ? clamp(velocity ?? 5.8, 0, 6.6) : 0, 14, dt)
    const relative = pace / scale
    const speed = clamp(relative / (boss ? 1.45 : 3.5), 0, 1)
    const frequency = clamp(0.72 + relative * 0.24, 0.65, 2.2)
    const distance = clamp(relative / (frequency * 2.78), 0.54, 1)
    stride += dt * tau * frequency * speed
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
