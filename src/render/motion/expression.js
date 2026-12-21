import { MathUtils } from 'three'

const { clamp, damp, lerp, smoothstep } = MathUtils
const { sin, cos } = Math

// An unvoiced conversation has no phoneme timings. Group the syllables
// into short phrases with closed consonants and breathing room between
// them. Times are seconds into the phrase. Aperture is a fraction of the
// existing jaw hinge range, shared by every human, elf and dwarf rig.
const syllables = [
  // Start, peak, release, aperture
  [0.07, 0.14, 0.23, 0.32],
  [0.22, 0.33, 0.46, 0.79],
  [0.42, 0.51, 0.58, 0.26],
  [0.63, 0.71, 0.84, 0.41],
  [0.8, 0.89, 1.03, 0.23],
  [1.32, 1.41, 1.47, 0.29],
  [1.48, 1.61, 1.72, 0.59],
  [1.7, 1.78, 1.88, 0.36],
  [1.92, 2.01, 2.16, 0.46],
  [2.28, 2.36, 2.45, 0.24],
  [2.44, 2.54, 2.64, 0.38],
  [2.62, 2.77, 2.94, 0.66],
  [3.42, 3.49, 3.57, 0.26],
  [3.58, 3.7, 3.82, 0.49],
  [3.81, 3.87, 3.97, 0.27],
  [4.02, 4.14, 4.29, 0.35],
]
function pulse(t, start, peak, end) {
  return smoothstep(t, start, peak) * (1 - smoothstep(t, peak, end))
}
function articulation(t) {
  let open = 0
  for (const [start, peak, end, aperture] of syllables) {
    if (t <= start) break
    if (t < end) open += aperture * pulse(t, start, peak, end)
  }
  return open
}

// Saccades are brief. Hold the new fixation before checking the other
// side, easing back to centre at the end of the sequence.
function glance(t) {
  return (
    smoothstep(t, 0.4, 0.48) -
    0.76 * smoothstep(t, 0.82, 0.88) -
    1.24 * smoothstep(t, 2.12, 2.22) +
    1.47 * smoothstep(t, 2.68, 2.75) -
    0.47 * smoothstep(t, 3.23, 3.3)
  )
}

export function expression(phase) {
  let active = false,
    speech = 0,
    phrase = 0,
    jaw = 0,
    gesture = 0
  let attention = 0,
    focus = 0,
    look = 0,
    velocity = 0
  const tempo = 1 + 0.075 * sin(phase)

  return (time, dt, talking, gaze = 0, alert = false) => {
    // The eyes acquire a target before the neck turns. Exact critically
    // damped motion keeps the turn consistent in the 30 Hz portrait.
    const target = clamp(gaze, -0.71, 0.71)
    focus = damp(focus, target, 32, dt)
    const delta = look - target
    const travel = velocity + 13 * delta
    const decay = Math.exp(-13 * dt)
    velocity = (velocity - 13 * travel * dt) * decay
    look = target + (delta + travel * dt) * decay

    const t = time + phase
    speech = damp(speech, talking ? 1 : 0, 12, dt)
    // If cut off, let the last nod and eyebrow lift relax in place.
    if (talking) phrase = active ? phrase + dt : dt
    active = talking
    const voice = (tempo * phrase + 0.048 * sin(phrase * 1.18)) % 4.87
    // Release from the current mouth shape if interrupted mid-word.
    jaw = talking && phrase >= 0.07 ? speech * articulation(voice) : jaw * Math.exp(-24 * dt)

    // The brow anticipates the stressed vowel. The chin follows, and
    // the free hand completes the gesture after the syllable has passed.
    const accent = pulse(voice, 0, 0.21, 0.59) + pulse(voice, 2.35, 2.65, 3.1)
    const dip = pulse(voice, 0.22, 0.44, 0.83) + pulse(voice, 2.63, 2.87, 3.24)
    const rest = pulse(voice, 0.99, 1.16, 1.46) + pulse(voice, 3.01, 3.28, 3.51)
    const beat = pulse(voice, 0.08, 0.48, 1.06) + pulse(voice, 2.21, 2.85, 3.63)
    gesture = damp(gesture, speech * beat, 8, dt)
    const nod = speech * (0.062 * dip - 0.034 * accent + 0.015 * sin(3.2 * t))

    // The closing stroke is faster than the reopening stroke. Keep the
    // lids relaxed between blinks and narrow them slightly on a pause.
    const cycle = (t + 0.19 * sin(0.86 * t) + 0.12 * sin(1.64 * t)) % 9.73
    const since = cycle - (cycle < 3.2 ? 1.86 : cycle < 6.42 ? 4.51 : 8.19)
    const close = smoothstep(since, -0.072, 0) * (1 - smoothstep(since, 0.027, 0.18))
    const relaxed = 0.071 + 0.031 * cos(2.07 * t) + speech * (0.116 * rest - 0.033 * accent)
    const blink = lerp(relaxed, 1, close)
    const brow = 0.00081 * sin(1.69 * t) - 0.0018 * close + speech * (0.0048 * accent - 0.0026 * rest)
    const check = glance((t + 0.1 * sin(1.21 * t)) % 4.4)
    const shift = clamp(
      (focus - look) * 0.011 + 0.00195 * check * (1 - 0.41 * speech) + 0.0014 * speech * rest,
      -0.0031,
      0.0031,
    )
    // A held fixation is quiet, apart from tiny drifts between
    // saccades. Alertness and speech raise the lids independently of
    // the blink clock, so a new target cannot interrupt a blink.
    attention = damp(attention, alert || talking ? 1 : 0, 9.5, dt)
    const drop = (0.00026 * sin(1.13 * t) - 0.00064 * Math.abs(check)) * (1 - close)
    const lidRest = 0.121 + 0.019 * cos(1.02 * t) - 0.068 * attention
    return { blink, speech, jaw, nod, brow, shift, drop, rest: lidRest, gesture, look }
  }
}
