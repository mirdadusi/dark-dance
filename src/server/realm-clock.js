// Fixed steps preserve the collision and cooldown rules used by solo play.
// Short stalls repay elapsed simulation time, with one network flush at most.
// A suspended process cannot consume an unlimited number of catch-up steps.
export const STEP_MS = 50
const MAX_STEPS = 4
// Yield to I/O every four ticks, preserving up to one second of debt.
// Treat longer pauses as suspension, not a reason to run unbounded physics.
const BACKLOG_LIMIT = 1000 / STEP_MS
export function realmClock(start) {
  let deadline = start + STEP_MS
  return (now) => {
    const due = Math.max(0, Math.floor((now - deadline) / STEP_MS) + 1)
    const steps = Math.min(due, MAX_STEPS)
    deadline = due > BACKLOG_LIMIT ? now + STEP_MS : deadline + steps * STEP_MS
    return { steps, deadline }
  }
}

// A delayed callback can owe several physics ticks. While the event loop
// is still behind, spend a turn catching up instead of immediately starting
// another expensive broadcast. Do not lose one-shot effects between flushes.
export function deliveryDue(room, steps, behind, lateness = 0) {
  room.pendingSteps = (room.pendingSteps || 0) + steps
  const interval = lateness >= 2 * STEP_MS ? 8 : behind ? 4 : 2
  if (room.pendingSteps < interval) return false
  room.pendingSteps = 0
  return true
}
