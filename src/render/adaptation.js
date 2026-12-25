// A paced display may stay at 30 Hz even with spare GPU capacity.
// Require the cadence and the average to agree before adding work.
export function steadyThirty(fps, aligned, frames) {
  return fps >= 29.5 && fps <= 30.5 && aligned >= 0.94 * frames
}

// Each controller probes one higher tier at a time. If either of the
// first two windows rejects the new cost, retry that step more slowly.
// Retain at most one failed step, and let a successful probe clear it.
export function recoveryGate() {
  let streak, previous, trial, failed, factor
  function interrupt() {
    streak = trial = 0
  }
  function reset() {
    interrupt()
    failed = undefined
    factor = 1
  }
  function drop(from) {
    if (trial > 0) {
      factor = from === failed ? Math.min(factor * 2, 4) : 2
      failed = from
    }
    interrupt()
  }
  function ready(current, target, windows) {
    if (trial > 0 && --trial === 0 && current === failed) {
      failed = undefined
      factor = 1
    }
    if (previous !== windows) streak = 0
    previous = windows
    if (!windows || ++streak < windows * (target === failed ? factor : 1)) return false
    streak = 0
    trial = 2
    return true
  }
  reset()
  return { reset, interrupt, drop, ready }
}
